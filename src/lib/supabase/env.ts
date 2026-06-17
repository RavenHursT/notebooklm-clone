const assertRequiredEnv = (value: string | undefined, name: string) =>
  value && value.length > 0
    ? value
    : (() => {
        throw new Error(`Missing required environment variable: ${name}`);
      })();

export const getSupabaseEnv = () => ({
  url: assertRequiredEnv(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    "NEXT_PUBLIC_SUPABASE_URL",
  ),
  publishableKey: assertRequiredEnv(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ),
});

export const hasSupabaseEnv = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

export const getSiteUrl = (requestOrigin?: string | null) =>
  requestOrigin ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");
