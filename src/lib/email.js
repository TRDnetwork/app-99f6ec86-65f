import { Resend } from 'resend';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

/**
 * Sends a transactional email using Resend
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.from - Sender email (optional)
 * @param {string} options.subject - Email subject
 * @param {string} options.html - HTML content
 * @returns {Promise<Object>} Send result
 */
export async function sendEmail({ to, from = 'onboarding@resend.dev', subject, html }) {
  try {
    const result = await resend.emails.send({
      from,
      to,
      subject,
      html,
    });
    console.log('Email sent successfully:', result);
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to send email:', error);
    return { success: false, error: error.message };
  }
}