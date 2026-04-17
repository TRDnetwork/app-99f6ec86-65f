INSERT INTO app_9a66_profiles (user_id, email, full_name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'alice@example.com', 'Alice Johnson'),
  ('00000000-0000-0000-0000-000000000002', 'bob@example.com', 'Bob Smith')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO app_9a66_subscriptions (
  user_id, stripe_customer_id, stripe_subscription_id, stripe_price_id,
  plan_type, status, current_period_start, current_period_end
) VALUES
  ('00000000-0000-0000-0000-000000000001', 'cus_alice123', 'sub_alice_pro', 'price_pro_monthly', 'pro', 'active', NOW(), NOW() + INTERVAL '1 month'),
  ('00000000-0000-0000-0000-000000000002', 'cus_bob123', 'sub_bob_free', 'price_free', 'free', 'active', NOW(), NOW() + INTERVAL '1 month')
ON CONFLICT (user_id) DO NOTHING;