# 📧 Transactional Email Setup for SubHub

This guide configures transactional emails using Resend for the SubHub SaaS platform.

---

## 🔐 1. Environment Variables

Add these to your Supabase project's environment (Settings → Config → Environment Variables):

```env
RESEND_API_KEY=re_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
EMAIL_FROM_ADDRESS=welcome@subhub.com
SITE_URL=https://subhub.example.com
```

> 💡 Get your Resend API key from [resend.com](https://resend.com)

---

## 📦 2. Install Resend (if using Node.js)

If you're using Node.js instead of Deno, install Resend:

```bash
npm install resend
```

Update `src/lib/email.js` to use the Node.js import:
```js
const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);
```

---

## 🚀 3. Integrate with Authentication Flow

### Update `functions/send-welcome-email/index.ts`:

```ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.41.0";
import { sendEmail } from "../src/lib/email.ts";
import { buildWelcomeEmail } from "../src/emails/welcome.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req) => {
  const { email, full_name } = await req.json();

  // Get user profile for personalization
  const { data: profile } = await supabase
    .from("app_9a66_profiles")
    .select("full_name")
    .eq("email", email)
    .single();

  const name = profile?.full_name || full_name || email.split('@')[0];

  const html = buildWelcomeEmail({ name });
  const from = Deno.env.get("EMAIL_FROM_ADDRESS") || "onboarding@resend.dev";

  const result = await sendEmail({
    to: email,
    from,
    subject: "Welcome to SubHub! 🎉",
    html,
  });

  if (!result.success) {
    console.error("Failed to send welcome email:", result.error);
    return new Response("Email failed", { status: 500 });
  }

  return new Response("Email sent", { status: 200 });
});
```

---

## 🔁 4. Add Password Reset Email

Create `functions/send-reset-password-email/index.ts`:

```ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.41.0";
import { sendEmail } from "../src/lib/email.ts";
import { buildResetPasswordEmail } from "../src/emails/reset-password.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req) => {
  const { email, reset_link } = await req.json();

  const { data: profile } = await supabase
    .from("app_9a66_profiles")
    .select("full_name")
    .eq("email", email)
    .single();

  const name = profile?.full_name || email.split('@')[0];

  const html = buildResetPasswordEmail({ 
    name, 
    resetLink: reset_link 
  });
  const from = Deno.env.get("EMAIL_FROM_ADDRESS") || "onboarding@resend.dev";

  const result = await sendEmail({
    to: email,
    from,
    subject: "Reset Your SubHub Password",
    html,
  });

  if (!result.success) {
    console.error("Failed to send reset email:", result.error);
    return new Response("Email failed", { status: 500 });
  }

  return new Response("Reset email sent", { status: 200 });
});
```

---

## 🔗 5. Connect to Auth Password Reset

In your Supabase Auth settings:
1. Go to Authentication → Settings
2. Under "Email Templates", find "Reset password"
3. Enable the template and set the URL to:
   ```
   https://<your-site>/reset-password?token={TOKEN}
   ```
4. When a user requests a reset, call your email function with the token link

---

## 🧪 6. Test Email Delivery

### Test Welcome Email:
```bash
curl -X POST https://<your-project>.functions.supabase.co/send-welcome-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "full_name": "Test User"}'
```

### Test Reset Email:
```bash
curl -X POST https://<your-project>.functions.supabase.co/send-reset-password-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "reset_link": "https://subhub.com/reset?token=abc123"}'
```

---

## ✅ Success Criteria

- [ ] Welcome email sends after successful Stripe checkout
- [ ] Password reset emails are delivered with working links
- [ ] Emails are mobile-responsive and on-brand
- [ ] Failed email delivery doesn't crash the application
- [ ] All email content is customizable via templates

---

## 📎 Notes

- Emails are triggered from Supabase Edge Functions for security
- All templates use inline CSS for maximum email client compatibility
- The `buildWelcomeEmail` function is called from the `stripe-webhook` function after successful checkout
- Use `onboarding@resend.dev` for testing; update `EMAIL_FROM_ADDRESS` for production
- Monitor email delivery in your Resend dashboard

---

✅ Transactional emails are now fully integrated with SubHub!