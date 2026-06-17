"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getSiteUrlFromHeaders } from "@/lib/supabase/env";
import {
  signInInputSchema,
  signUpInputSchema,
} from "@/lib/schemas";

export type AuthActionState = {
  error?: string;
};

export const signIn = async (
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> => {
  const parsed = signInInputSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email, password } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  const nextPath = formData.get("next");
  redirect(typeof nextPath === "string" && nextPath.startsWith("/") ? nextPath : "/notebooks");
};

export const signUp = async (
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> => {
  const parsed = signUpInputSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email, password } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect("/notebooks");
};

export const signInWithGoogle = async (formData: FormData) => {
  const supabase = await createClient();
  const headersList = await headers();
  const origin = getSiteUrlFromHeaders(headersList);
  const nextPath = formData.get("next");
  const callbackUrl = new URL("/auth/callback", origin);

  if (typeof nextPath === "string" && nextPath.startsWith("/")) {
    callbackUrl.searchParams.set("next", nextPath);
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect(data.url);
};

export const signOut = async () => {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
};
