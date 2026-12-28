// Stands in for `cloudflare:workers` when the site is built for Vercel (see next.config.ts).
// There is no database there: every /api call goes to the Cloudflare Worker, which has it.
export const env = { LARO_DISABLE_HOST_AUTH: '1' };
