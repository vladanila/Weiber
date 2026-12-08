import { ArrowLeft } from "lucide-react";
import { StudioLink } from "@/components/StudioLink";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-20 text-center">
      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
        404 · Route not registered
      </span>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--text-primary)]">
        Workbench not found
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        This route isn&apos;t in the Weiber catalog yet.
      </p>
      <StudioLink
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
      >
        <ArrowLeft className="size-3.5" />
        Back to Studio Cover
      </StudioLink>
    </div>
  );
}
