import Link from "next/link";

import { AuthForm } from "@/components/auth/auth-form";

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

const LoginPage = async ({ searchParams }: LoginPageProps) => {
  const { next, error } = await searchParams;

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
          max-w-md
          flex-col
          gap-6
        "
      >
        <div className="text-center">
          <Link
            href="/"
            className="
              text-muted-foreground
              text-sm
              hover:text-foreground
            "
          >
            NotebookLM Clone
          </Link>
        </div>
        <AuthForm mode="login" nextPath={next} errorMessage={error} />
      </div>
    </main>
  );
};

export default LoginPage;
