export function ToolChunkFallback() {
  return (
    <div role="status" className="studio-card flex min-h-[360px] items-center justify-center rounded-3xl p-8 text-sm text-[var(--text-muted)]">
      <div className="flex items-center gap-2.5">
        <span className="size-2 animate-pulse rounded-full bg-[var(--accent)]" />
        <span>Opening tool…</span>
      </div>
    </div>
  );
}
