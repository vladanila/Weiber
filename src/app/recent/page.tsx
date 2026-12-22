"use client";

import { HoldButton } from "@/components/MotionControls";

import { DraftList } from "@/components/DraftRecovery";
import { useRouter } from "next/navigation";
import { PinnedTools } from "@/components/PinnedTools";
import { ArrowRight, Clock, FileText, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { formatBytes, getCategoryById, getToolBySlug } from "@/data/catalog";
import {
  listRecentFiles,
  loadRecentFileCopy,
  subscribeVault,
  type RecentFileMeta,
} from "@/lib/vault";

export default function RecentPage() {
  const router = useRouter();
  const { prefs, clearRecents, stageFileInput, notify } =
    useApp();
  const [recentFiles, setRecentFiles] = useState<RecentFileMeta[]>([]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void listRecentFiles().then((rows) => {
        if (active) setRecentFiles(rows);
      });
    };
    refresh();
    const unsub = subscribeVault(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const recentEntries = prefs.recentTools
    .map((item) => {
      const tool = getToolBySlug(item.slug);
      return tool ? { tool, visitedAt: item.visitedAt } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const handleReopenFile = async (record: RecentFileMeta) => {
    const file = await loadRecentFileCopy(record.id);
    if (!file) {
      notify("No cached copy found (enable in Settings)", "warn");
      return;
    }
    const targetSlug = record.toolSlug ?? "zip-studio";
    stageFileInput(file, targetSlug);
    notify(`Loaded ${file.name} from local vault`, "success");
    router.push(`/tools/${targetSlug}/`);
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
            Local Activity
          </p>
          <h1 className="wb-title wb-tool-heading">
            Recent &amp; pinned
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {prefs.rememberRecents ? "Your recent activity stays in this browser." : "Recent history is off. Your pins are still available."}
          </p>
        </div>

        <HoldButton
          disabled={recentEntries.length === 0 && recentFiles.length === 0 && !prefs.recovery}
          onDelete={clearRecents}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="size-3.5" />
          Clear history, drafts &amp; vault
        </HoldButton>
      </div>

      <DraftList />

      <PinnedTools />

      {/* Recent Local Files (IndexedDB) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-[var(--sky)]" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
              Recent Local Files ({recentFiles.length})
            </h2>
          </div>
          <StudioLink
            href="/settings/"
            className="text-xs font-medium text-[var(--accent)] hover:underline"
          >
            {prefs.keepLocalCopies
              ? "Local file copies: ON (max 25 MB)"
              : "Metadata only · enable copies in Settings →"}
          </StudioLink>
        </div>

        {recentFiles.length === 0 ? (
          <div className="studio-card rounded-2xl p-6 text-xs text-[var(--text-muted)]">
            Open a file on the homepage or in a tool to see it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {recentFiles.map((file) => (
              <div
                key={file.id}
                className="studio-card flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                    {file.name}
                  </p>
                  <p className="mt-1 text-xs wrap-anywhere text-[var(--text-muted)]">
                    {formatBytes(file.size)} · {file.type} ·{" "}
                    {new Date(file.openedAt).toLocaleTimeString()}
                  </p>
                </div>
                {file.hasCopy ? (
                  <button
                    type="button"
                    onClick={() => void handleReopenFile(file)}
                    className="shrink-0 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    Reopen
                  </button>
                ) : (
                  <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
                    metadata only
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recently Visited Tools */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-[var(--accent)]" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Recently Opened Tools ({recentEntries.length})
          </h2>
        </div>

        {recentEntries.length === 0 ? (
          <div className="studio-card rounded-2xl p-8 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Nothing opened yet
            </p>
            <p className="mt-1 text-xs wrap-anywhere text-[var(--text-muted)]">
              Visit any tool workbench and it will appear here automatically.
            </p>
            <StudioLink
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
            >
              Back home
              <ArrowRight className="size-3.5" />
            </StudioLink>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {recentEntries.map(({ tool, visitedAt }) => {
              const cat = getCategoryById(tool.categoryId);
              return (
                <StudioLink
                  key={tool.slug}
                  href={`/tools/${tool.slug}/`}
                  className="studio-card group flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-[var(--border-strong)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                      style={{ color: cat?.accentVar ?? "var(--accent)" }}
                    >
                      <CategoryIcon categoryId={tool.categoryId} className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {tool.name}
                      </p>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        Opened {new Date(visitedAt).toLocaleTimeString()} ·{" "}
                        {tool.engineTarget}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]" />
                </StudioLink>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
