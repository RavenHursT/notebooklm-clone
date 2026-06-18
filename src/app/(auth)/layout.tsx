import { DbNotConnectedCard } from "@/components/db-not-connected-card";
import { hasSupabaseEnv } from "@/lib/supabase/env";

type AuthLayoutProps = {
  children: React.ReactNode;
};

const AuthLayout = ({ children }: AuthLayoutProps) => {
  if (!hasSupabaseEnv()) {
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
        <div className="w-full max-w-md">
          <DbNotConnectedCard />
        </div>
      </main>
    );
  }

  return children;
};

export default AuthLayout;
