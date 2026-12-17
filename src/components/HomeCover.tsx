"use client";

import { ArrowRight, ArrowUpRight, Clock, Star } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { ToolIcon } from "./CategoryIcon";
import { homeShelf, shortcuts } from "@/lib/toolSearch";
import { readPrefs, writePrefs } from "@/lib/storage";
import { ContinueDrafts } from "./DraftRecovery";
import { CategoryPrint } from "./CategoryPrint";
import { useApp } from "@/components/AppContext";
import { StudioLink } from "@/components/StudioLink";
import { UniversalSpotlightDrop } from "@/components/UniversalSpotlightDrop";
import {
  CATEGORIES, TOOLS, getCategoryById, getToolsByCategory,
} from "@/data/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
const heroPrint = base + "/prints/triptych.webp";
const covers = [
  { id: "pdf", position: "50%" },
  { id: "images", position: "0%" },
  { id: "media", position: "100%" },
] as const;
const shelves = [
  ["personal", "For you"], ["pinned", "Pinned"], ["recent", "Recent"], ["popular", "Popular"],
] as const;
const groups = ["All", ...new Set(CATEGORIES.map((cat) => cat.group))];

function QuickAccess() {
  const { prefs, toggleFavorite, notify } = useApp();
  const shelf = prefs.homeShelf ?? "personal";
  const tools = homeShelf(prefs, shelf);
  const last = prefs.rememberRecents ? prefs.recentTools[0]?.slug : undefined;
  return (
    <section aria-labelledby="quick-heading" className="wb-section wb-wrap wb-popular">
      <p className="wb-label">Quick access</p>
      <h2 id="quick-heading">Your tools.</h2>
      <div className="wb-filters wb-shelves" role="group" aria-label="Homepage shortcuts">
        {shelves.map(([id, label]) => (
          <button key={id} aria-pressed={id === shelf} onClick={() => {
            if (!writePrefs({ ...readPrefs(), homeShelf: id })) notify("Could not save this layout in your browser", "warn");
          }}>{label}</button>
        ))}
      </div>
      {tools.length ? (
        <div className="wb-shelf" key={shelf}>
          {tools.map((tool) => {
            const { slug } = tool;
            const pinned = prefs.favorites.includes(slug);
            const label = shelf === "personal" && slug === last ? "Last opened"
              : shelf === "personal" && pinned ? "Pinned" : getCategoryById(tool.categoryId)?.name;
            return (
              <div className="wb-pick" key={slug}>
                <StudioLink href={`/tools/${slug}/`} aria-label={`Open ${tool.name}`}>
                  <CategoryPrint id={tool.categoryId} slug={slug} />
                  <span className="wb-caption">
                    <small>{label}</small>
                    <strong>{tool.name}</strong>
                    <ArrowUpRight size={22} />
                  </span>
                </StudioLink>
                <button type="button" aria-pressed={pinned} className="wb-pin" aria-label={`Pin ${tool.name}`} title={pinned ? "Unpin tool" : "Pin tool"}
                  onClick={() => toggleFavorite(slug)}>
                  <Star fill={pinned ? "currentColor" : "none"} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="wb-empty-shelf" role="status">
          {shelf === "pinned" ? (
            <><Star aria-hidden="true" /><strong>No pins yet</strong><p>Choose the star beside a tool to keep it here.</p></>
          ) : prefs.rememberRecents ? (
            <><Clock aria-hidden="true" /><strong>No recent tools</strong><p>Tools you open will appear here.</p></>
          ) : (
            <><Clock aria-hidden="true" /><strong>Recent history is off</strong>
              <StudioLink href="/settings/" className="wb-textlink">Open settings <ArrowRight size={17} /></StudioLink></>
          )}
        </div>
      )}
      <div className="wb-shelf-links">
        <StudioLink href="/tools/" className="wb-textlink">
          View all {TOOLS.length} tools <ArrowRight size={18} />
        </StudioLink>
        <StudioLink href="/recent/#pinned" className="wb-textlink">Manage pins <ArrowUpRight size={17} /></StudioLink>
        <StudioLink href="/settings/#personalise" className="wb-textlink">Personalise <ArrowUpRight size={17} /></StudioLink>
      </div>
    </section>
  );
}

function Categories() {
  const [group, setGroup] = useState("All");
  return (
    <section aria-labelledby="categories-heading" className="wb-section wb-wrap wb-directory" id="categories">
      <h2 id="categories-heading">Explore by category.</h2>
      <div className="wb-filters" aria-label="Filter categories" role="group">
        {groups.map((name) => (
          <button type="button" key={name} aria-pressed={group === name} onClick={() => setGroup(name)}>{name}</button>
        ))}
      </div>
      <div className="wb-category-list" key={group}>
        {CATEGORIES.filter((cat) => group === "All" || cat.group === group).map((cat) => (
          <StudioLink href={`/categories/${cat.id}/`} key={cat.id}>
            <CategoryPrint id={cat.id} />
            <span>{cat.name}</span>
            <small>{getToolsByCategory(cat.id).length} tools</small>
            <ArrowUpRight size={21} />
          </StudioLink>
        ))}
      </div>
    </section>
  );
}

function watchClock(refresh: () => void) {
  const timer = window.setInterval(refresh, 60000);
  return () => window.clearInterval(timer);
}

function ReturnLinks() {
  const hour = useSyncExternalStore(watchClock, () => new Date().getHours(), () => -1);
  const { prefs } = useApp();
  const recent = shortcuts(prefs).recent.slice(0, 3);
  if (!recent.length || prefs.minimalHome) return null;
  return (
    <nav aria-label="Recently opened tools" className="wb-return">
      <span>{hour < 0 ? "Welcome back" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"} · Recently opened</span>
      {recent.map(tool => (
        <StudioLink key={tool.slug} href={"/tools/" + tool.slug + "/"} title={"Reopen " + tool.name}>
          <ToolIcon slug={tool.slug} categoryId={tool.categoryId} />
          <span>{tool.name}</span>
        </StudioLink>
      ))}
    </nav>
  );
}

export function HomeCover() {
  const { prefs } = useApp();
  const [first, setFirst] = useState(0);
  const wall = useRef<HTMLElement>(null);
  const rotate = prefs.rotateArt && !prefs.reduceMotion && !prefs.minimalHome;
  useEffect(() => {
    if (!rotate) return;
    const timer = window.setInterval(() => {
      if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          wall.current?.matches(":hover,:focus-within") || document.querySelector("dialog[open]")) return;
      setFirst(i => (i + 1) % covers.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [rotate]);
  const featured = rotate ? [...covers.slice(first), ...covers.slice(0, first)] : covers;
  preload(heroPrint, { as: "image", fetchPriority: "high" });
  return (
    <>
      <section className="wb-hero">
        <div className="wb-wrap wb-intro">
          <div className="wb-lead">
            <h1>Everyday tools.<br /><span>Zero uploads.</span></h1>
            <p>
              {TOOLS.length} tools for <span className="wb-images">images</span>, <span className="wb-pdf">PDFs</span>,{" "}
              <span className="wb-media">audio</span> and more. <br />Everything runs in your browser.
            </p>
            <div className="wb-actions">
              <StudioLink href="/tools/" className="wb-button wb-primary">Browse tools <ArrowRight /></StudioLink>
              <UniversalSpotlightDrop />
            </div>
            <ReturnLinks />
          </div>
          <nav ref={wall} className="wb-wall" aria-label="Featured categories">
            {featured.map(({ id, position }) => (
              <StudioLink key={id} data-cover={id} href={`/categories/${id}/`} aria-label={getCategoryById(id)?.name}
                title={getCategoryById(id)?.name}
                onPointerMove={event => {
                  if (event.pointerType !== "mouse" || prefs.reduceMotion) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  event.currentTarget.style.setProperty("--turn", (event.clientX - rect.left) / rect.width * 8 - 4 + "deg");
                  event.currentTarget.style.setProperty("--tilt", 4 - (event.clientY - rect.top) / rect.height * 8 + "deg");
                }}>
                <span className="wb-art" style={{
                  backgroundImage: `url("${heroPrint}")`,
                  backgroundPosition: position,
                }} />
                <span className="wb-art-link">{getCategoryById(id)?.name}<ArrowUpRight size={16} /></span>
              </StudioLink>
            ))}
          </nav>
        </div>
      </section>

      <ContinueDrafts />
      <QuickAccess />
      <Categories />

      <section aria-labelledby="privacy-heading" className="wb-black">
        <div className="wb-wrap wb-privacy">
          <div>
            <p className="wb-label">Privacy at Weiber</p>
            <h2 id="privacy-heading">Your files stay<br />on your device.</h2>
            <div className="wb-principles">
              <div><h3>Local processing</h3><p>Your browser does the work, from input to export.</p></div>
              <div><h3>No account</h3><p>Open any tool and start using it right away.</p></div>
              <div><h3>Offline access</h3><p>Revisit cached tools even when you’re offline.</p></div>
            </div>
            <StudioLink className="wb-textlink" href="/privacy/">Read our privacy policy <ArrowUpRight size={17} /></StudioLink>
          </div>
          <StudioLink href="/privacy/" className="wb-policy" aria-label="Read the privacy policy">
            <span className="wb-art" style={{ backgroundImage: `url("${base}/prints/privacy.webp")` }} />
          </StudioLink>
        </div>
      </section>
    </>
  );
}
