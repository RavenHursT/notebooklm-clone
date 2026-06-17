import Link from "next/link";

import { AuthForm } from "@/components/auth/auth-form";

const SignUpPage = () => (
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
      <AuthForm mode="signup" />
    </div>
  </main>
);

export default SignUpPage;
