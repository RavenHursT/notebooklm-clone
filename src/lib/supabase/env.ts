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

const normalizeSiteUrl = (value: string) => value.replace(/\/$/, "");

type RequestHeaders = {
  get(name: string): string | null;
};

export const getSiteUrlFromHeaders = (headersList: RequestHeaders) => {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configuredSiteUrl) {
    return normalizeSiteUrl(configuredSiteUrl);
  }

  const forwardedHost = headersList.get("x-forwarded-host");
  const host =
    forwardedHost?.split(",")[0]?.trim() ?? headersList.get("host")?.trim();

  if (host) {
    const forwardedProto = headersList
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    const protocol =
      forwardedProto ??
      (host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");

    return normalizeSiteUrl(`${protocol}://${host}`);
  }

  const origin = headersList.get("origin")?.trim();

  if (origin) {
    return normalizeSiteUrl(origin);
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();

  if (vercelUrl) {
    return normalizeSiteUrl(`https://${vercelUrl}`);
  }

  return "http://localhost:3000";
};

export const getSiteUrl = (requestOrigin?: string | null) => {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configuredSiteUrl) {
    return normalizeSiteUrl(configuredSiteUrl);
  }

  if (requestOrigin?.trim()) {
    return normalizeSiteUrl(requestOrigin.trim());
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();

  if (vercelUrl) {
    return normalizeSiteUrl(`https://${vercelUrl}`);
  }

  return "http://localhost:3000";
};
