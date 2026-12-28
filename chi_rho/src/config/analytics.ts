import { sendGAEvent } from '@next/third-parties/google';

// Google Analytics 4 Measurement ID (looks like G-XXXXXXXXXX).
// Find it in Google Analytics under Admin > Data streams > your web stream.
// The ID is public (it shows in every page's source), so the site's own ID is the default.
// NEXT_PUBLIC_GA_MEASUREMENT_ID in Vercel overrides it; set it to an empty value to turn tracking off.
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? 'G-7M6CE6MTJK';

// Counts one sent apply (discovery call) form as a lead in GA4.
// Only the service picked is sent, never the person's name, email or answers.
export function trackApplySent(service: string) {
  if (!GA_MEASUREMENT_ID || typeof window === 'undefined') return;
  sendGAEvent('event', 'generate_lead', { form_name: 'apply', service: service || 'unknown' });
}
