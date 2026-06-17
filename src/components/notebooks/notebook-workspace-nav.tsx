"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  getNotebookChatPath,
  getNotebookSourcesPath,
  getNotebookStudioPath,
} from "@/lib/notebooks/paths";
import { cn } from "@/lib/utils";

type NotebookWorkspaceNavProps = {
  notebookId: string;
};

type NavItem = {
  label: string;
  href: string;
  disabled?: boolean;
};

export const NotebookWorkspaceNav = ({ notebookId }: NotebookWorkspaceNavProps) => {
  const pathname = usePathname();
  const items: NavItem[] = [
    { label: "Sources", href: getNotebookSourcesPath(notebookId) },
    { label: "Chat", href: getNotebookChatPath(notebookId) },
    { label: "Studio", href: getNotebookStudioPath(notebookId), disabled: true },
  ];

  return (
    <nav
      aria-label="Notebook sections"
      className="
        border-border
        flex
        w-full
        gap-6
        border-b
      "
    >
      {items.map(({ label, href, disabled }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return disabled ? (
          <span
            key={href}
            className="
              text-muted-foreground
              relative
              inline-flex
              cursor-not-allowed
              items-center
              px-1
              py-3
              text-sm
              font-medium
              opacity-50
            "
          >
            {label}
          </span>
        ) : (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              `
                relative
                inline-flex
                items-center
                px-1
                py-3
                text-sm
                font-medium
                transition-colors
              `,
              isActive
                ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
};
