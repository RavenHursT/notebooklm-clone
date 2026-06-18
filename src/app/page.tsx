import Link from "next/link";
import { BookOpen, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DbNotConnectedCard } from "@/components/db-not-connected-card";

import { hasSupabaseEnv } from "@/lib/supabase/env";

const HomePage = () => {
  const isVercel = process.env.VERCEL === "1";
  const supabaseConfigured = hasSupabaseEnv();

  return (
    <main
      className="
        flex
        flex-1
        flex-col
        items-center
        justify-center
        px-6
        py-16
      "
    >
      <div
        className="
          flex
          w-full
          max-w-lg
          flex-col
          gap-8
        "
      >
        <div
          className="
            flex
            flex-col
            items-center
            gap-4
            text-center
          "
        >
          <div
            className="
              flex
              size-14
              items-center
              justify-center
              rounded-2xl
              bg-primary
              text-primary-foreground
            "
          >
            <BookOpen className="size-7" />
          </div>
          <div
            className="
              flex
              flex-wrap
              items-center
              justify-center
              gap-2
            "
          >
            <h1 className="text-3xl font-semibold tracking-tight">
              NotebookLM Clone
            </h1>
            {isVercel ? (
              <span
                className="
                  inline-flex
                  items-center
                  rounded-full
                  border
                  border-emerald-500/30
                  bg-emerald-500/10
                  px-2.5
                  py-0.5
                  text-xs
                  font-medium
                  text-emerald-700
                  dark:text-emerald-400
                "
              >
                Connected to Vercel
              </span>
            ) : null}
          </div>
          <p className="text-muted-foreground max-w-md text-balance">
            Upload documents, ask grounded questions, and generate summaries,
            mind maps, quizzes, and more from your sources.
          </p>
        </div>

        {supabaseConfigured ? (
          <Card>
            <CardHeader>
              <CardTitle
                className="
                  flex
                  items-center
                  gap-2
                "
              >
                <Sparkles className="size-4" />
                Ready to use
              </CardTitle>
              <CardDescription>
                Upload sources, chat with grounded answers, and generate studio
                artifacts from your notebooks.
              </CardDescription>
            </CardHeader>
            <CardContent
              className="
                flex
                flex-col
                gap-3
              "
            >
              <Link href="/notebooks" className={buttonVariants()}>
                Open notebooks
              </Link>
              <div
                className="
                  flex
                  gap-2
                "
              >
                <Link
                  href="/login"
                  className={buttonVariants({ variant: "outline", className: "flex-1" })}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className={buttonVariants({ variant: "outline", className: "flex-1" })}
                >
                  Sign up
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <DbNotConnectedCard />
        )}
      </div>
    </main>
  );
};

export default HomePage;
