import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// For production apps with ISR/on-demand revalidation, swap in the R2-backed
// incremental cache override (see @opennextjs/cloudflare/overrides/incremental-cache).
// This status-page template has no cached routes, so the default is fine as-is.
export default defineCloudflareConfig();
