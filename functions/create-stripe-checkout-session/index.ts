import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.41.0";
import { stripe } from "https://esm.sh/stripe@14.1.0?no-check";

// SECURITY FIX: Validate environment variables are present
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const siteUrl = Deno.env.get("SITE_URL");

if (!supabaseUrl || !supabaseServiceRoleKey || !stripeSecretKey || !siteUrl) {
  console.error("Missing required environment variables");
  Deno.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
const stripeClient = stripe(stripeSecretKey);

// SECURITY FIX: Add rate limiting variables
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10;
const requestCounts = new Map();

serve(async (req) => {
  // SECURITY FIX: Implement rate limiting
  const clientIp = req.headers.get("X-Forwarded-For") || "unknown";
  const now = Date.now();
  const requestInfo = requestCounts.get(clientIp) || { count: 0, windowStart: now };
  
  // Reset counter if outside the window
  if (now - requestInfo.windowStart > RATE_LIMIT_WINDOW) {
    requestInfo.count = 0;
    requestInfo.windowStart = now;
  }
  
  // Check if rate limit exceeded
  if (requestInfo.count >= MAX_REQUESTS_PER_WINDOW) {
    return new Response("Rate limit exceeded", { status: 429 });
  }
  
  // Increment counter
  requestInfo.count++;
  requestCounts.set(clientIp, requestInfo);

  const authHeader = req.headers.get("Authorization");
  
  // SECURITY FIX: Validate auth header exists
  if (!authHeader) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader);

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  // SECURITY FIX: Validate request body
  let plan = "free";
  try {
    const requestBody = await req.json();
    plan = requestBody.plan;
  } catch (error) {
    return new Response("Invalid request body", { status: 400 });
  }

  // SECURITY FIX: Validate plan type
  const validPlans = ["free", "pro", "enterprise"];
  if (!validPlans.includes(plan)) {
    return new Response("Invalid plan type", { status: 400 });
  }

  let priceId = "price_free";
  if (plan === "pro") priceId = "price_pro_monthly";
  if (plan === "enterprise") priceId = "price_enterprise";

  // Get or create Stripe customer
  let customerId = "";
  const { data: existingSub, error: subError } = await supabase
    .from("app_9a66_subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .single();

  if (subError || !existingSub?.stripe_customer_id) {
    try {
      const customer = await stripeClient.customers.create({
        email: user.email!,
        metadata: { user_id: user.id },
      });
      customerId = customer.id;
    } catch (error) {
      console.error("Failed to create Stripe customer:", error);
      return new Response("Failed to create customer", { status: 500 });
    }
  } else {
    customerId = existingSub.stripe_customer_id;
  }

  try {
    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ["card"],
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${siteUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/pricing`,
      metadata: { user_id: user.id, plan },
    });

    return new Response(JSON.stringify({ sessionId: session.id }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Failed to create checkout session:", error);
    return new Response("Failed to create checkout session", { status: 500 });
  }
});
```

```typescript