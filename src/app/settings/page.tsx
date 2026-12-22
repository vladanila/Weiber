"use client";

import { HoldButton, wipeTheme } from "@/components/MotionControls";

import { Check, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useApp } from "@/components/AppContext";
import { Appearance } from "@/components/Appearance";
import { DesktopSettings } from "@/components/Desktop";
import { RecoverySettings } from "@/components/DraftRecovery";
import { OfflineSettings } from "@/components/OfflineSettings";
import { StudioLink } from "@/components/StudioLink";
import { formatBytes } from "@/data/catalog";
import {
  estimateStorageBytes,
  readPrefs,
  writePrefs,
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
    label: "Light",
    desc: "A bright white background",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Dark",
    desc: "A dark charcoal background",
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
    notify,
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
    <div className="wb-preferences">
      <nav aria-label="Settings sections">
        <strong>Settings</strong>
        <a href="#appearance">Appearance</a>
        <a href="#personalise">Colours &amp; layout</a>
        <a href="#history">History &amp; files</a>
        <a href="#recovery-options">Recovery</a>
        <a href="#offline-options">Offline</a>
        <a href="#desktop-options">Desktop</a>
        <a href="#storage">Storage</a>
      </nav>
      <div className="min-w-0 space-y-7">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
          Browser Preferences
        </p>
        <h1 className="wb-title wb-tool-heading">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Your preferences are saved in this browser.
        </p>
      </div>

      <section id="appearance" className="studio-card space-y-4 rounded-3xl p-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            Appearance
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Choose a theme or follow your device settings.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
          {THEME_OPTIONS.map((opt, index) => {
            const Icon = opt.icon;
            const selected = prefs.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={event => { if (!selected) wipeTheme(event.currentTarget, () => setTheme(opt.id)); }}
                onKeyDown={(event) => {
                  const count = THEME_OPTIONS.length;
                  const keys: Record<string, number> = {
                    ArrowLeft: (index + count - 1) % count, ArrowUp: (index + count - 1) % count,
                    ArrowRight: (index + 1) % count, ArrowDown: (index + 1) % count,
                    Home: 0, End: count - 1,
                  };
                  const next = keys[event.key];
                  if (typeof next !== "number") return;
                  event.preventDefault();
                  const choices = event.currentTarget.parentElement?.querySelectorAll("button");
                  choices?.[next]?.focus();
                  setTheme(THEME_OPTIONS[next].id);
                }}
                className={`wb-theme-choice flex flex-col items-start rounded-2xl border p-4 text-left transition ${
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
                {selected && <span aria-hidden="true" className="wb-theme-check"><Check size={14} strokeWidth={3} /></span>}
              </button>
            );
          })}
        </div>
        <Appearance />
        <label className="wb-motion-setting">
          <span>
            <strong id="motion-title">Reduce motion</strong>
            <span id="motion-detail">Turn off interface animations in this browser. Weiber also follows your device’s reduced motion setting.</span>
          </span>
          <input type="checkbox" aria-labelledby="motion-title" aria-describedby="motion-detail"
            checked={!!prefs.reduceMotion} onChange={(event) => {
            if (!writePrefs({ ...readPrefs(), reduceMotion: event.target.checked })) {
              notify("Could not save the motion preference in this browser", "warn");
            }
          }} />
        </label>
      </section>

      <section id="history" className="studio-card divide-y divide-[var(--border-subtle)] rounded-3xl">
        <div className="flex items-center justify-between gap-4 p-6">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Remember recently opened tools &amp; files
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Turning this off clears recent tools, drafts, file metadata and saved copies. With history on, find your recent items on{" "}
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
              With history on, keep up to 15 files of 25 MiB each on this device. Off by default. Turning copies off leaves existing copies in the vault. Use Clear history, drafts &amp; vault below to remove them.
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

      <div id="recovery-options"><RecoverySettings /></div>
      <div id="offline-options"><OfflineSettings pins={prefs.favorites} /></div>
      <div id="desktop-options"><DesktopSettings /></div>

      <section id="storage" className="studio-card space-y-4 rounded-3xl p-6">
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
              ({formatBytes(storedPrefsBytes)} preferences and drafts · {formatBytes(vaultBytes)} IndexedDB vault).
            </p>
          </div>
          <div className="wb-storage" aria-hidden="true">
            <div style={{ width: 100 * storedPrefsBytes / Math.max(1, storedPrefsBytes + vaultBytes) + "%" }}/>
            <div style={{ width: 100 * vaultBytes / Math.max(1, storedPrefsBytes + vaultBytes) + "%" }}/>
          </div>
          <p className="wb-legend">Preferences &amp; drafts <span>File vault</span></p>
          <StudioLink
            href="/privacy/"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Privacy &amp; capabilities →
          </StudioLink>
        </div>

        <p className="text-xs text-[var(--text-muted)]">Hold for one second and release, or tap to review before deleting.</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <HoldButton
            onDelete={clearRecents}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Clear history, drafts &amp; vault
          </HoldButton>
          <HoldButton
            onDelete={eraseAllData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-4 py-2 text-xs font-semibold text-[var(--rose)] hover:bg-[var(--rose)]/20"
          >
            <Trash2 className="size-3.5" />
            Reset all local data
          </HoldButton>
        </div>
      </section>
      </div>
    </div>
  );
}
