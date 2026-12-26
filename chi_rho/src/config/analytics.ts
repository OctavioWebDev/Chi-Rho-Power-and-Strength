import { sendGAEvent } from '@next/third-parties/google';

// Google Analytics 4 Measurement ID (looks like G-XXXXXXXXXX).
// Find it in Google Analytics under Admin > Data streams > your web stream.
// Set it in Vercel as NEXT_PUBLIC_GA_MEASUREMENT_ID. With no ID set, nothing is loaded or sent.
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

// Counts one sent apply (discovery call) form as a lead in GA4.
// Only the service picked is sent, never the person's name, email or answers.
export function trackApplySent(service: string) {
  if (!GA_MEASUREMENT_ID || typeof window === 'undefined') return;
  sendGAEvent('event', 'generate_lead', { form_name: 'apply', service: service || 'unknown' });
}
