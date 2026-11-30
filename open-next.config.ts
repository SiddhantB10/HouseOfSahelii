import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every shop page reads fresh data from the database, so no page cache is configured.
export default defineCloudflareConfig();
