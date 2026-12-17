export function ToolChunkFallback() {
  return (
    <div role="status" className="studio-card min-h-[360px] overflow-hidden rounded-3xl text-sm text-[var(--text-muted)]">
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-5 py-3" aria-hidden="true">
        <span className="h-9 w-24 rounded-xl bg-[var(--bg-elevated)]" />
        <span className="h-9 w-16 rounded-xl bg-[var(--bg-elevated)]" />
        <span className="ml-auto h-9 w-24 rounded-xl bg-[var(--accent-soft)]" />
      </div>
      <div className="flex min-h-[290px] items-center justify-center gap-2.5">
        <span className="size-2 motion-safe:animate-pulse rounded-full bg-[var(--accent)]" />
        <span>Opening tool…</span>
      </div>
    </div>
  );
}
