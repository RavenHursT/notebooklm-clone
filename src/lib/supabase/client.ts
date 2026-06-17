import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/lib/supabase/database.types";

import { getSupabaseEnv } from "./env";

export const createClient = () => {
  const { url, publishableKey } = getSupabaseEnv();

  return createBrowserClient<Database>(url, publishableKey, {
    db: { schema: "nlm" },
  });
};
