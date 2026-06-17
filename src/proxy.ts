import { type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/middleware";

export const proxy = (request: NextRequest) => updateSession(request);

export const config = {
  matcher: ["/notebooks/:path*", "/login", "/signup", "/auth/callback"],
};
