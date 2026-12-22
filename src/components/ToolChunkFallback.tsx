export function ToolChunkFallback() {
  return (
    <div role="status" className="studio-card wb-skeleton min-h-[360px] overflow-hidden rounded-3xl text-sm text-[var(--text-muted)]">
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-5 py-3" aria-hidden="true">
        <span className="h-9 w-24 rounded-xl bg-[var(--bg-elevated)]" />
        <span className="h-9 w-16 rounded-xl bg-[var(--bg-elevated)]" />
        <span className="ml-auto h-9 w-24 rounded-xl bg-[var(--accent-soft)]" />
      </div>
      <div className="wb-skeleton-body">
        <div>Opening tool…</div>
        <div aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      </div>
    </div>
  );
}
