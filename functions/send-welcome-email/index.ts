import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.41.0";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req) => {
  const { email, full_name } = await req.json();

  // Simulate sending email via transactional email service (e.g. Resend, SendGrid)
  // In production, integrate with Resend or similar
  console.log(`Sending welcome email to ${email} (${full_name})`);

  // Example with Resend (uncomment when key is available)
  /*
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
    },
    body: JSON.stringify({
      from: "welcome@subhub.com",
      to: email,
      subject: "Welcome to SubHub!",
      html: `<p>Hello ${full_name}, welcome to SubHub! Your subscription is now active.</p>`,
    }),
  });
  */

  return new Response("Email triggered", { status: 200 });
});