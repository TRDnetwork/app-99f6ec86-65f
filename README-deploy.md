# SubHub Deployment Guide

## Prerequisites
- Supabase project with Edge Functions enabled
- Stripe account with test/live keys
- Resend account for transactional emails (optional)
- Node.js 18+ and pnpm installed locally

## Environment Variables
Set these in your Supabase project (Settings → Config → Environment Variables):
```
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY
STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
SITE_URL
RESEND_API_KEY (optional)
```

## Deploy with Supabase CLI
1. Install Supabase CLI: `npm install -g supabase`
2. Login: `supabase login`
3. Link project: `supabase link --project-ref your-project-ref`
4. Deploy functions: `supabase functions deploy`
5. Push schema: `supabase db push`

## Deploy to Vercel (Frontend)
1. Push code to GitHub repository
2. Create new Vercel project and import repository
3. Add environment variables in Vercel dashboard
4. Set build command: `echo "Frontend is static"`
5. Set output directory: `.` 
6. Deploy

## Stripe Webhook Configuration
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://<your-project>.functions.supabase.co/stripe-webhook`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy signing secret to `STRIPE_WEBHOOK_SECRET`

## Migrations
The database schema is managed via Supabase. After deployment:
1. Run seed: `supabase db run --file db/seed.sql`
2. Enable Row Level Security policies (already included in schema.sql)
3. Verify functions are deployed and accessible

## Testing the Deployment
1. Sign up for a new account
2. Select Pro plan and complete Stripe checkout with test card (4242 4242 4242 4242)
3. Verify:
   - Subscription appears in app_9a66_subscriptions table
   - Welcome email is triggered
   - Dashboard shows active Pro plan
4. Test downgrading to Free plan

## Troubleshooting
- **401 errors**: Verify SUPABASE_ANON_KEY and authentication flow
- **Checkout fails**: Check STRIPE_SECRET_KEY and publishable key
- **Webhook not receiving events**: Verify STRIPE_WEBHOOK_SECRET and endpoint URL
- **Email not sending**: Check RESEND_API_KEY and email template paths