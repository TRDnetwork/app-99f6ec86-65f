/**
 * Generates the password reset email HTML for SubHub
 * @param {Object} params
 * @param {string} params.name - Recipient's full name
 * @param {string} params.resetLink - Password reset link
 * @returns {string} HTML string
 */
export function buildResetPasswordEmail({ name, resetLink }) {
  const appName = 'SubHub';
  const supportEmail = 'support@subhub.com';
  const siteUrl = Deno.env.get('SITE_URL') || 'https://subhub.com';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your ${appName} Password</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f9fafb; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);">
        <!-- Header -->
        <tr>
          <td style="padding: 40px 30px; text-align: center; background-color: #0f172a; color: #ffffff;">
            <h1 style="margin: 0; font-size: 28px; font-weight: 700;">${appName}</h1>
            <p style="margin: 8px 0 0; color: #94a3b8; font-size: 16px;">Secure password reset</p>
          </td>
        </tr>
        
        <!-- Body -->
        <tr>
          <td style="padding: 40px 30px; color: #1e293b;">
            <h2 style="margin: 0 0 20px; font-size: 24px; font-weight: 600; color: #0f172a;">Password Reset Request</h2>
            <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6;">
              Hi ${name},
            </p>
            <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6;">
              We received a request to reset your password. Click the button below to choose a new one.
            </p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${resetLink}" 
                 style="display: inline-block; padding: 12px 24px; background-color: #38bdf8; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                Reset Password
              </a>
            </div>
            <p style="margin: 20px 0 0; font-size: 16px; line-height: 1.6; color: #64748b;">
              This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
            </p>
          </td>
        </tr>
        
        <!-- Footer -->
        <tr>
          <td style="padding: 30px; text-align: center; background-color: #f8fafc; color: #64748b; font-size: 14px; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0 0 16px;">
              Need help? Contact our support team at <a href="mailto:${supportEmail}" style="color: #38bdf8; text-decoration: none;">${supportEmail}</a>
            </p>
            <p style="margin: 0;">
              © ${new Date().getFullYear()} ${appName}. All rights reserved.<br>
              <a href="${siteUrl}/privacy" style="color: #64748b; text-decoration: underline; margin: 0 8px;">Privacy Policy</a>
              <a href="${siteUrl}/terms" style="color: #64748b; text-decoration: underline; margin: 0 8px;">Terms of Service</a>
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}