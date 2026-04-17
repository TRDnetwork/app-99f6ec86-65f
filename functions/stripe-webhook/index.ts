import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.41.0";
import { stripe } from "https://esm.sh/stripe@14.1.0?no-check";

// SECURITY FIX: Validate environment variables are present
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const stripeWebhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

if (!supabaseUrl || !supabaseServiceRoleKey || !stripeSecretKey || !stripeWebhookSecret) {
  console.error("Missing required environment variables");
  Deno.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
const stripeClient = stripe(stripeSecretKey);

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const sig = req.headers.get("stripe-signature");
  
  // SECURITY FIX: Validate webhook secret exists
  if (!stripeWebhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set");
    return new Response("Internal Server Error", { status: 500 });
  }

  let event;
  try {
    const body = await req.text();
    event = stripeClient.webhooks.constructEvent(body, sig!, stripeWebhookSecret);
  } catch (err: any) {
    // SECURITY FIX: Generic error message to avoid information disclosure
    return new Response("Webhook signature verification failed", {
      status: 400,
    });
  }

  // SECURITY FIX: Add null check for customer
  if (!event.data?.object?.customer) {
    console.log("No customer found in event", event.type);
    return new Response("Success", { status: 200 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("app_9a66_profiles")
    .select("id, user_id, email, full_name")
    .eq("stripe_customer_id", event.data.object.customer as string)
    .single();

  if (profileError) {
    // SECURITY FIX: Avoid exposing error details
    console.error("Profile query failed for customer:", event.data.object.customer);
  }

  switch (event.type) {
    case "checkout.session.completed":
      const session = event.data.object;
      const customerId = session.customer as string;
      const subscriptionId = session.subscription as string;
      const priceId = session.display_items?.[0]?.price?.id;

      if (!priceId) {
        console.error("No price ID found in checkout session");
        break;
      }

      let planType = "free";
      if (priceId === "price_pro_monthly") planType = "pro";
      if (priceId === "price_enterprise") planType = "enterprise";

      // SECURITY FIX: Validate user_id exists before upsert
      if (!profile?.user_id) {
        console.error("No user_id found for customer:", customerId);
        break;
      }

      const { error: insertError } = await supabase.from("app_9a66_subscriptions").upsert(
        {
          user_id: profile.user_id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          stripe_price_id: priceId,
          plan_type: planType,
          status: session.status,
          current_period_start: new Date(session.created * 1000).toISOString(),
          current_period_end: new Date(session.created * 1000 + 2592000000).toISOString(),
        },
        { onConflict: "user_id" }
      );

      if (insertError) {
        // SECURITY FIX: Avoid exposing error details
        console.error("Error upserting subscription");
      }

      // SECURITY FIX: Validate email before sending
      if (profile?.email) {
        try {
          await fetch(`${supabaseUrl}/functions/v1/send-welcome-email`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              email: profile.email, 
              full_name: profile.full_name || "" 
            }),
          });
        } catch (error) {
          console.error("Failed to trigger welcome email:", error);
        }
      }

      break;

    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      const sub = event.data.object;
      if (!sub.id) {
        console.error("No subscription ID found in event");
        break;
      }
      
      await supabase
        .from("app_9a66_subscriptions")
        .update({
          status: sub.status,
          current_period_start: sub.current_period_start ? new Date(sub.current_period_start * 1000).toISOString() : null,
          current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
        })
        .eq("stripe_subscription_id", sub.id);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  return new Response("Success", { status: 200 });
});
```

```typescript