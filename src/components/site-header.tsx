import Link from "next/link"

import { ModeToggle } from "@/components/mode-toggle"

export const SiteHeader = () => (
  <header className="border-b">
    <div
      className="
        mx-auto
        flex
        max-w-5xl
        items-center
        justify-between
        px-6
        py-3
      "
    >
      <Link
        href="/"
        className="
          text-muted-foreground
          text-sm
          font-medium
          hover:text-foreground
        "
      >
        NotebookLM Clone
      </Link>
      <ModeToggle />
    </div>
  </header>
)
