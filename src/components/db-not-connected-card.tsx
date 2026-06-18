import Link from "next/link";
import { Database } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const DbNotConnectedCard = () => (
  <Card>
    <CardHeader>
      <CardTitle
        className="
          flex
          items-center
          gap-2
        "
      >
        <Database className="size-5" />
        Database not connected
      </CardTitle>
      <CardDescription>
        Supabase environment variables are missing. Add them to `.env.local` and
        restart the dev server to use notebooks, chat, and studio.
      </CardDescription>
    </CardHeader>
    <CardContent
      className="
        flex
        flex-col
        gap-3
      "
    >
      <pre
        className="
          bg-muted
          overflow-x-auto
          rounded-lg
          p-3
          text-xs
        "
      >
        {`NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=`}
      </pre>
      <p className="text-muted-foreground text-sm">
        Copy `.env.example` to `.env.local`, fill in values from your Supabase
        project dashboard, then apply migrations under `supabase/migrations/`.
      </p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        Back to home
      </Link>
    </CardContent>
  </Card>
);
