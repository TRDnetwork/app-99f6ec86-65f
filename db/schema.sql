-- Create tables if not exists with UUID primary keys and timestamps
CREATE TABLE IF NOT EXISTS app_9a66_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_9a66_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  stripe_price_id TEXT,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('free', 'pro', 'enterprise')),
  status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'incomplete', 'incomplete_expired', 'past_due', 'unpaid', 'paused')),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB
);

CREATE TABLE IF NOT EXISTS app_9a66_usage_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES app_9a66_subscriptions(id) ON DELETE CASCADE,
  metric TEXT NOT NULL,
  value BIGINT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE app_9a66_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_9a66_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_9a66_usage_records ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
DROP POLICY IF EXISTS "Users can view own profile" ON app_9a66_profiles;
CREATE POLICY "Users can view own profile" ON app_9a66_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON app_9a66_profiles;
CREATE POLICY "Users can insert own profile" ON app_9a66_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON app_9a66_profiles;
CREATE POLICY "Users can update own profile" ON app_9a66_profiles
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own profile" ON app_9a66_profiles;
CREATE POLICY "Users can delete own profile" ON app_9a66_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- Policies for subscriptions
DROP POLICY IF EXISTS "Users can view own subscription" ON app_9a66_subscriptions;
CREATE POLICY "Users can view own subscription" ON app_9a66_subscriptions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own subscription" ON app_9a66_subscriptions;
CREATE POLICY "Users can insert own subscription" ON app_9a66_subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own subscription" ON app_9a66_subscriptions;
CREATE POLICY "Users can update own subscription" ON app_9a66_subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own subscription" ON app_9a66_subscriptions;
CREATE POLICY "Users can delete own subscription" ON app_9a66_subscriptions
  FOR DELETE USING (auth.uid() = user_id);

-- Policies for usage records
DROP POLICY IF EXISTS "Subscription owner can view usage" ON app_9a66_usage_records;
CREATE POLICY "Subscription owner can view usage" ON app_9a66_usage_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM app_9a66_subscriptions
      WHERE app_9a66_subscriptions.id = app_9a66_usage_records.subscription_id
        AND app_9a66_subscriptions.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Subscription owner can insert usage" ON app_9a66_usage_records;
CREATE POLICY "Subscription owner can insert usage" ON app_9a66_usage_records
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM app_9a66_subscriptions
      WHERE app_9a66_subscriptions.id = app_9a66_usage_records.subscription_id
        AND app_9a66_subscriptions.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Subscription owner can update usage" ON app_9a66_usage_records;
CREATE POLICY "Subscription owner can update usage" ON app_9a66_usage_records
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM app_9a66_subscriptions
      WHERE app_9a66_subscriptions.id = app_9a66_usage_records.subscription_id
        AND app_9a66_subscriptions.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Subscription owner can delete usage" ON app_9a66_usage_records;
CREATE POLICY "Subscription owner can delete usage" ON app_9a66_usage_records
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM app_9a66_subscriptions
      WHERE app_9a66_subscriptions.id = app_9a66_usage_records.subscription_id
        AND app_9a66_subscriptions.user_id = auth.uid()
    )
  );

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_app_9a66_profiles_user_id ON app_9a66_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_app_9a66_subscriptions_user_id ON app_9a66_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_app_9a66_subscriptions_stripe_ids ON app_9a66_subscriptions(stripe_subscription_id, stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_app_9a66_usage_records_subscription_id ON app_9a66_usage_records(subscription_id);
CREATE INDEX IF NOT EXISTS idx_app_9a66_usage_records_timestamp ON app_9a66_usage_records(timestamp);

-- Add tables to Supabase Realtime
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_9a66_profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_9a66_profiles;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_9a66_subscriptions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_9a66_subscriptions;
  END IF;
END $$;

-- No need to expose usage records via realtime unless explicitly required

-- Storage bucket for tenant-specific assets (e.g., invoices, receipts)
INSERT INTO storage.buckets (id, name, public)
VALUES ('app_9a66_files', 'app_9a66_files', false)
ON CONFLICT (id) DO NOTHING;

-- RLS Policies for storage
-- All objects must be scoped under /{user_id}/
CREATE OR REPLACE FUNCTION is_authenticated_user_owner()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid()::TEXT = (SELECT split_part(NEW.path_tokens[1], '/', 1)) THEN
    RETURN NEW;
  ELSE
    RETURN NULL;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP POLICY IF EXISTS "Users can upload own files" ON storage.objects;
CREATE POLICY "Users can upload own files" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'app_9a66_files' AND
    auth.uid()::TEXT = (SELECT split_part(path_tokens[1], '/', 1))
  );

DROP POLICY IF EXISTS "Users can read own files" ON storage.objects;
CREATE POLICY "Users can read own files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'app_9a66_files' AND
    auth.uid()::TEXT = (SELECT split_part(path_tokens[1], '/', 1))
  );

DROP POLICY IF EXISTS "Users can update own files" ON storage.objects;
CREATE POLICY "Users can update own files" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'app_9a66_files' AND
    auth.uid()::TEXT = (SELECT split_part(path_tokens[1], '/', 1))
  );

DROP POLICY IF EXISTS "Users can delete own files" ON storage.objects;
CREATE POLICY "Users can delete own files" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'app_9a66_files' AND
    auth.uid()::TEXT = (SELECT split_part(path_tokens[1], '/', 1))
  );