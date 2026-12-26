import { GoogleAnalytics } from '@next/third-parties/google';
import { GA_MEASUREMENT_ID } from '../config/analytics';

// Loads Google Analytics 4 on every page. GA4 counts the first page view and,
// through its enhanced measurement, each page change after that.
export default function Analytics() {
  if (!GA_MEASUREMENT_ID) return null;
  return <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />;
}
