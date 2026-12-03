// How long generated insights stay fresh. The cron and the dashboard both use
// this so they agree on when a refresh is due.
export const INSIGHTS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
