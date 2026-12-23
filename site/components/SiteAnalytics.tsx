"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Vercel Analytics for the whole site. The live previews at /preview/… load inside iframes on every
 * component page, so they're left out; otherwise each component visit would count twice.
 */
export default function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (new URL(event.url).pathname.startsWith("/preview") ? null : event)} />;
}
