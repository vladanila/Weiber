"use client";

import { Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useApp } from "@/components/AppContext";
import { OfflineSettings } from "@/components/OfflineSettings";
import { StudioLink } from "@/components/StudioLink";
import { formatBytes } from "@/data/catalog";
import {
  estimateStorageBytes,
  subscribePrefs,
  type ThemePreference,
} from "@/lib/storage";
import { estimateVaultBytes, subscribeVault } from "@/lib/vault";

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  desc: string;
  icon: typeof Moon;
}> = [
  {
    id: "light",
    label: "Porcelain Light",
    desc: "Warm editorial paper with high-contrast cards (default)",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Obsidian Dark",
    desc: "High-contrast slate ink surfaces for low-light work",
    icon: Moon,
  },
  {
    id: "system",
    label: "System Sync",
    desc: "Automatically tracks your OS appearance",
    icon: Monitor,
  },
];

export default function SettingsPage() {
  const {
    prefs,
    setTheme,
    setRememberRecents,
    setKeepLocalCopies,
    clearRecents,
    eraseAllData,
  } = useApp();

  const storedPrefsBytes = useSyncExternalStore(
    subscribePrefs,
    estimateStorageBytes,
    () => 0
  );
  const [vaultBytes, setVaultBytes] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void estimateVaultBytes().then((bytes) => {
        if (active) setVaultBytes(bytes);
      });
    };
    refresh();
    const unsub = subscribeVault(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
          Browser Preferences
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Stored strictly inside this browser. Nothing is synced to a remote account.
        </p>
      </div>

      {/* Theme Selection */}
      <section className="studio-card space-y-4 rounded-3xl p-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Studio Appearance
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Unified semantic CSS variables ensure full contrast in both themes.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = prefs.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTheme(opt.id)}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                }`}
              >
                <Icon
                  className={`size-5 ${
                    selected
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                />
                <span className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                  {opt.label}
                </span>
                <span className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Local Behavior Toggles */}
      <section className="studio-card divide-y divide-[var(--border-subtle)] rounded-3xl">
        <div className="flex items-center justify-between gap-4 p-6">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Remember recently opened tools &amp; files
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Turning this off clears recent tools, file metadata and saved copies. With history on, find your recent items on{" "}
              <StudioLink
                href="/recent/"
                className="text-[var(--accent)] hover:underline"
              >
                Recent
              </StudioLink>
              .
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Remember recently opened tools and files"
            aria-checked={prefs.rememberRecents}
            onClick={() => setRememberRecents(!prefs.rememberRecents)}
            className={`relative h-7 w-12 shrink-0 rounded-full border transition ${
              prefs.rememberRecents
                ? "border-[var(--accent)] bg-[var(--accent)]"
                : "border-[var(--border-strong)] bg-[var(--bg-elevated)]"
            }`}
          >
            <span
              className={`block size-5 rounded-full bg-[var(--bg-surface)] shadow transition-transform ${
                prefs.rememberRecents ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-6">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Keep local file copies in IndexedDB
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              With history on, keep up to 15 files of 25 MiB each on this device. Off by default. Turning copies off leaves existing copies in the vault. Use Clear recent history &amp; vault below to remove them.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Keep local file copies"
            aria-checked={prefs.keepLocalCopies}
            onClick={() => setKeepLocalCopies(!prefs.keepLocalCopies)}
            className={`relative h-7 w-12 shrink-0 rounded-full border transition ${
              prefs.keepLocalCopies
                ? "border-[var(--accent)] bg-[var(--accent)]"
                : "border-[var(--border-strong)] bg-[var(--bg-elevated)]"
            }`}
          >
            <span
              className={`block size-5 rounded-full bg-[var(--bg-surface)] shadow transition-transform ${
                prefs.keepLocalCopies ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>

      <OfflineSettings pins={prefs.favorites} />

      {/* Local Data Control */}
      <section className="studio-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
              Local Data Footprint
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Currently storing{" "}
              <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                {formatBytes(storedPrefsBytes + vaultBytes)}
              </span>{" "}
              ({formatBytes(storedPrefsBytes)} prefs · {formatBytes(vaultBytes)} IndexedDB vault).
            </p>
          </div>
          <StudioLink
            href="/privacy/"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Privacy &amp; capabilities →
          </StudioLink>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={clearRecents}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Clear recent history &amp; vault
          </button>
          <button
            type="button"
            onClick={eraseAllData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-4 py-2 text-xs font-semibold text-[var(--rose)] hover:bg-[var(--rose)]/20"
          >
            <Trash2 className="size-3.5" />
            Reset all local data
          </button>
        </div>
      </section>
    </div>
  );
}
