"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { StudioLink } from "./StudioLink";
import styles from "./Recovery.module.css";

type InstallEvent = Event & { prompt: () => Promise<unknown> };
let prompt: InstallEvent | null = null;
const changed = "weiber:install-changed";

function watchConnection(refresh: () => void) {
  window.addEventListener("offline", refresh);
  window.addEventListener("online", refresh);
  return () => {
    window.removeEventListener("offline", refresh);
    window.removeEventListener("online", refresh);
  };
}
export function useOnline() {
  return useSyncExternalStore(watchConnection, () => navigator.onLine, () => true);
}

export function DesktopStatus() {
  const online = useOnline();
  useEffect(() => {
    function capture(event: Event) {
      event.preventDefault();
      prompt = event as InstallEvent;
      window.dispatchEvent(new Event(changed));
    }
    function installed() {
      prompt = null;
      window.dispatchEvent(new Event(changed));
    }
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  return online ? null : (
    <StudioLink href="/settings/#offline" className={styles.offline}>
      <WifiOff size={16} /> Offline · View saved tools
    </StudioLink>
  );
}

function watchInstall(refresh: () => void) {
  const standalone = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(changed, refresh);
  standalone.addEventListener("change", refresh);
  return () => {
    window.removeEventListener(changed, refresh);
    standalone.removeEventListener("change", refresh);
  };
}
function installState() {
  return window.matchMedia("(display-mode: standalone)").matches ? "standalone" : prompt ? "available" : "browser";
}

export function DesktopSettings() {
  const mode = useSyncExternalStore(watchInstall, installState, () => "browser");
  const [message, setMessage] = useState("");
  async function install() {
    if (!prompt) return;
    const event = prompt;
    prompt = null;
    window.dispatchEvent(new Event(changed));
    try { await event.prompt(); } catch { setMessage("Try the install option in your browser menu."); }
  }
  return (
    <section className={styles.panel}>
      <h2>Weiber on your desktop</h2>
      {mode === "standalone" ? <p>Running in a standalone window.</p> :
        <p>Open Weiber in its own window. If your browser offers installation, use its app menu or Add to Home Screen.</p>}
      {mode === "available" && <div className={styles.actions}><button onClick={install}>Install Weiber</button></div>}
      {message && <p role="status">{message}</p>}
      <p>Press Ctrl/⌘ + K to find a tool, then Ctrl/⌘ + Enter to open it in a separate tab. Press F outside input fields to toggle focus mode.</p>
    </section>
  );
}
