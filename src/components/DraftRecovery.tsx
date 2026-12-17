"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArchiveRestore, Save, Trash2 } from "lucide-react";
import { useApp } from "./AppContext";
import { StudioLink } from "./StudioLink";
import {
  deleteDraft, draftTitle, listDrafts, readDraft, saveDraft, setRecovery, subscribeDrafts, unpack,
} from "@/lib/drafts";
import styles from "./Recovery.module.css";

type DraftProps<T> = {
  scope: string;
  value: T;
  parse: (input: unknown) => T | null;
  apply: (data: T) => void;
  disabled?: boolean;
  settingsOnly?: boolean;
};

export function DraftBar<T>(props: DraftProps<T>) {
  const { prefs } = useApp();
  if (!prefs.recovery || !prefs.rememberRecents) return null;
  return <ActiveDraft {...props} generation={prefs.recovery} key={props.scope + prefs.recovery} />;
}

const messages = {
  disabled: "Draft recovery is off",
  "too-large": "Over 128 KiB. Changes not saved.",
  failed: "Could not save. Check browser storage.",
  conflict: "Draft changed in another tab.",
  saved: "Draft saved on this device",
};

function sameFields(a: unknown, b: unknown) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  return Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([key, value]) => value === (b as Record<string, unknown>)[key]);
}

function ActiveDraft<T>({ scope, generation, value, apply, parse, disabled, settingsOnly }: DraftProps<T> & { generation: string }) {
  const [initial] = useState(() => readDraft(scope));
  const [offer, setOffer] = useState(() => unpack(initial, generation));
  const [status, setStatus] = useState("Autosave on");
  const [saved, setSaved] = useState(!!offer);
  const [confirm, setConfirm] = useState(false);
  const raw = useRef(initial);
  const flush = useRef<(() => void) | null>(null);
  const previous = useRef(value);
  const save = useCallback(() => {
    flush.current = null;
    const parsed = parse(value);
    if (parsed === null) {
      setStatus("Complete the settings to save.");
      return;
    }
    const result = saveDraft(scope, generation, raw.current, parsed);
    setStatus(messages[result.status]);
    if (result.raw) {
      raw.current = result.raw;
      setSaved(true);
    } else if (result.status === "conflict") {
      raw.current = readDraft(scope);
      const latest = unpack(raw.current, generation);
      setOffer(latest);
      setSaved(!!latest);
    }
  }, [generation, parse, scope, value]);

  // The last committed render owns the pending write, including on pagehide
  // or a tool change before the debounce expires.
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = value;
    if (offer || sameFields(old, value)) return;
    flush.current = save;
  }, [offer, save, value]);

  useEffect(() => {
    if (!flush.current) return;
    const id = setTimeout(() => flush.current?.(), 400);
    return () => clearTimeout(id);
  }, [value, offer]);

  useLayoutEffect(() => {
    const commit = () => flush.current?.();
    const hide = () => { if (document.hidden) commit(); };
    window.addEventListener("pagehide", commit);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pagehide", commit);
      document.removeEventListener("visibilitychange", hide);
      commit();
    };
  }, []);

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey ||
          event.key.toLowerCase() !== "s" || document.querySelector('dialog[open],[role="dialog"]')) return;
      event.preventDefault();
      if (!disabled && !offer) save();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [disabled, offer, save]);

  function restore() {
    const latest = readDraft(scope);
    const record = unpack(latest, generation);
    const parsed = record && parse(record.value);
    if (!parsed) {
      setStatus("Cannot restore this draft.");
      return;
    }
    raw.current = latest;
    previous.current = parsed;
    apply(parsed);
    setOffer(null);
    setStatus("Draft restored");
    setConfirm(false);
  }

  function discard() {
    setConfirm(false);
    if (readDraft(scope) !== raw.current) {
      setStatus(messages.conflict);
      raw.current = readDraft(scope);
      const latest = unpack(raw.current, generation);
      setSaved(!!latest);
      setOffer(latest);
      return;
    }
    if (!deleteDraft(scope)) { setStatus("Could not delete draft."); return; }
    raw.current = null;
    flush.current = null;
    setOffer(null);
    setSaved(false);
    setStatus("Draft deleted. Future edits will autosave.");
  }

  return (
    <div className={styles.bar} role="group" aria-label="Draft recovery">
      <div role="status">
        {offer && <strong>Saved {new Date(offer.savedAt).toLocaleString()} · </strong>}
        {offer && status === "Autosave on" ? "Restore or discard before autosaving." : status}
        {settingsOnly && <small>Settings only. Open source files separately.</small>}
      </div>
      {confirm ? <>
        <button onClick={discard}>Delete draft</button>
        <button onClick={() => setConfirm(false)}>Cancel</button>
      </> : <>
        {offer ? <button disabled={disabled} onClick={restore}><ArchiveRestore /> Restore draft</button>
          : <button disabled={disabled} onClick={save}><Save /> Save draft</button>}
        {saved && <button onClick={() => setConfirm(true)}>Discard</button>}
      </>}
    </div>
  );
}

export function RecoverySettings() {
  const { prefs, notify } = useApp();
  const [confirm, setConfirm] = useState(false);
  const enabled = !!prefs.recovery && prefs.rememberRecents;
  function toggle() {
    if (!setRecovery(!enabled)) notify("Could not update local drafts. Check browser storage.", "warn");
    setConfirm(false);
  }
  return (
    <section className={styles.panel} id="recovery">
      <h2>Draft recovery</h2>
      <p>Autosave one draft per supported tool in this browser, up to 128 KiB each. Drafts can include private text, CSV and JSON contents, captions and watermark text. Anyone with access to this browser profile can read them.</p>
      <p>Workflows and media editors save settings only. Source files, results and undo history stay out of drafts. File copies have their own setting.</p>
      {enabled && <p>Disabling recovery or clearing history deletes all drafts. <StudioLink href="/recent/#drafts">View drafts</StudioLink></p>}
      <div className={styles.actions}>
        {confirm ? <>
          <button onClick={toggle}>Turn off and delete drafts</button>
          <button onClick={() => setConfirm(false)}>Cancel</button>
        </> : <button disabled={!prefs.rememberRecents} onClick={() => enabled ? setConfirm(true) : toggle()}>
          {enabled ? "Turn off draft recovery" : "Enable draft recovery"}
        </button>}
        {!prefs.rememberRecents && <p>Enable recent history to use recovery.</p>}
      </div>
    </section>
  );
}

function useDrafts() {
  const { prefs } = useApp();
  const [items, setItems] = useState<ReturnType<typeof listDrafts>>([]);
  useEffect(() => {
    if (!prefs.recovery || !prefs.rememberRecents) return;
    const refresh = () => setItems(listDrafts());
    const unsubscribe = subscribeDrafts(refresh);
    refresh();
    return unsubscribe;
  }, [prefs.recovery, prefs.rememberRecents]);
  return prefs.recovery && prefs.rememberRecents ? items : [];
}

function draftPath(scope: string) {
  return scope === "workflows" ? "/workflows/" : "/tools/" + scope + "/";
}

export function ContinueDrafts() {
  const items = useDrafts();
  if (!items.length) return null;
  return (
    <section className="wb-wrap wb-resume" aria-labelledby="resume-title">
      <div>
        <h2 id="resume-title">Continue where you left off</h2>
        <StudioLink href="/recent/#drafts" className="wb-textlink">All drafts ({items.length})</StudioLink>
      </div>
      <ul>
        {items.slice(0, 3).map(({ scope, savedAt }) => (
          <li key={scope}>
            <StudioLink href={draftPath(scope)}>
              <ArchiveRestore size={19} />
              <span>{draftTitle(scope)}
                <small>Saved {new Date(savedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</small>
              </span>
            </StudioLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DraftList() {
  const { prefs, notify } = useApp();
  const [remove, setRemove] = useState("");
  const items = useDrafts();
  return (
    <section className={styles.panel} id="drafts">
      <h2>Saved drafts</h2>
      {!prefs.recovery || !prefs.rememberRecents
        ? <p>Draft recovery is off. <StudioLink href="/settings/#recovery">Set up recovery</StudioLink></p>
        : !items.length ? <p>No drafts yet. Changes in supported editors will appear here.</p>
        : <>
          <p>Open the editor and choose Restore draft. Clearing history removes all drafts.</p>
          {items.map(({ scope, savedAt }) => (
            <div className={styles.row} key={scope}>
              <StudioLink href={draftPath(scope)}>
                {draftTitle(scope)}<small>{new Date(savedAt).toLocaleString()}</small>
              </StudioLink>
              {remove === scope ? <>
                <button onClick={() => { if (!deleteDraft(scope)) notify("Could not delete draft", "warn"); setRemove(""); }}>Delete draft</button>
                <button onClick={() => setRemove("")}>Cancel</button>
              </> : <button aria-label={`Delete ${draftTitle(scope)} draft`} onClick={() => setRemove(scope)}><Trash2 /></button>}
            </div>
          ))}
        </>}
    </section>
  );
}
