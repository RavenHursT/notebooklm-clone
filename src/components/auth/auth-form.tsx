"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { signIn, signUp, signInWithGoogle, type AuthActionState } from "@/app/(auth)/actions";

type AuthFormProps = {
  mode: "login" | "signup";
  nextPath?: string;
  errorMessage?: string;
};

const initialState: AuthActionState = {};

export const AuthForm = ({ mode, nextPath, errorMessage }: AuthFormProps) => {
  const action = mode === "login" ? signIn : signUp;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const displayError = state.error ?? errorMessage;

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{mode === "login" ? "Log in" : "Create account"}</CardTitle>
        <CardDescription>
          {mode === "login"
            ? "Access your notebooks and sources."
            : "Start building grounded notebooks from your documents."}
        </CardDescription>
      </CardHeader>
      <CardContent
        className="
          flex
          flex-col
          gap-4
        "
      >
        <form action={signInWithGoogle}>
          {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
          <Button
            type="submit"
            variant="outline"
            className="w-full"
          >
            Continue with Google
          </Button>
        </form>
        <div
          className="
            relative
            text-center
          "
        >
          <span
            className="
              bg-card
              text-muted-foreground
              relative
              px-2
              text-xs
            "
          >
            or continue with email
          </span>
          <div
            className="
              border-border
              absolute
              inset-x-0
              top-1/2
              border-t
            "
            aria-hidden
          />
        </div>
        <form
          action={formAction}
          className="
            flex
            flex-col
            gap-4
          "
        >
          {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
          <div
            className="
              flex
              flex-col
              gap-2
            "
          >
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>
          <div
            className="
              flex
              flex-col
              gap-2
            "
          >
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={6}
              required
            />
          </div>
          {displayError ? (
            <p className="text-destructive text-sm">{displayError}</p>
          ) : null}
          <Button type="submit" disabled={isPending}>
            {isPending
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
                ? "Log in"
                : "Sign up"}
          </Button>
        </form>
        <p className="text-muted-foreground text-sm">
          {mode === "login" ? (
            <>
              Need an account?{" "}
              <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
                Sign up
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-primary underline-offset-4 hover:underline">
                Log in
              </Link>
            </>
          )}
        </p>
      </CardContent>
    </Card>
  );
};
