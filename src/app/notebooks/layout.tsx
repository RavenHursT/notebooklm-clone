import { DbNotConnectedCard } from "@/components/db-not-connected-card";
import { hasSupabaseEnv } from "@/lib/supabase/env";

type NotebooksLayoutProps = {
  children: React.ReactNode;
};

const NotebooksLayout = ({ children }: NotebooksLayoutProps) => {
  if (!hasSupabaseEnv()) {
    return (
      <main
        className="
          mx-auto
          flex
          w-full
          max-w-3xl
          flex-1
          flex-col
          gap-8
          px-6
          py-10
        "
      >
        <DbNotConnectedCard />
      </main>
    );
  }

  return children;
};

export default NotebooksLayout;
