"use client";

import { ArrowRight, ArrowUpRight, Star } from "lucide-react";
import { useState } from "react";
import { homeShelf } from "@/lib/toolSearch";
import { readPrefs, writePrefs } from "@/lib/storage";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useApp } from "@/components/AppContext";
import { StudioLink } from "@/components/StudioLink";
import { UniversalSpotlightDrop } from "@/components/UniversalSpotlightDrop";
import {
  CATEGORIES, TOOLS, getCategoryById, getToolsByCategory,
} from "@/data/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
const covers = [
  { id: "pdf", position: "50%" },
  { id: "images", position: "0%" },
  { id: "media", position: "100%" },
] as const;
const shelves = [
  ["personal", "For you"], ["pinned", "Pinned"], ["recent", "Recent"], ["popular", "Popular"],
] as const;
const artwork = { images: 0, pdf: 1, data: 2, media: 3, files: 4, text: 5, design: 0, developer: 2, utilities: 5, security: 4 };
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
        <div className="wb-shelf">
          {tools.map((tool) => {
            const { slug } = tool;
            const pinned = prefs.favorites.includes(slug);
            const index = artwork[tool.categoryId];
            const label = shelf === "personal" && slug === last ? "Last opened"
              : shelf === "personal" && pinned ? "Pinned" : getCategoryById(tool.categoryId)?.name;
            return (
              <div className="wb-pick" key={slug}>
                <StudioLink href={`/tools/${slug}/`} aria-label={tool.name}>
                  <span className="wb-art" style={{
                    backgroundImage: `url("${base}/prints/collection.webp")`,
                    backgroundPosition: `${(index % 3) * 50}% ${index < 3 ? 0 : 100}%`,
                  }} />
                  <span className="wb-caption">
                    <small>{label}</small>
                    <strong>{tool.name}</strong>
                    <ArrowUpRight size={22} />
                  </span>
                </StudioLink>
                <button type="button" aria-pressed={pinned} aria-label={`Pin ${tool.name}`}
                  onClick={() => toggleFavorite(slug)}>
                  <Star fill={pinned ? "currentColor" : "none"} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="wb-empty-shelf" role="status">
          {shelf === "pinned" ? "Select the star beside a tool to pin it here."
            : prefs.rememberRecents ? "Tools you open will appear here."
            : <>Recent tools are off. <StudioLink href="/settings/" className="wb-textlink">Open settings</StudioLink></>}
        </p>
      )}
      <div className="wb-shelf-links">
        <StudioLink href="/tools/" className="wb-textlink">
          View all {TOOLS.length} tools <ArrowRight size={18} />
        </StudioLink>
        <StudioLink href="/recent/" className="wb-textlink">Manage shortcuts <ArrowUpRight size={17} /></StudioLink>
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
      <div className="wb-category-list">
        {CATEGORIES.filter((cat) => group === "All" || cat.group === group).map((cat) => (
          <StudioLink href={`/categories/${cat.id}/`} key={cat.id}>
            <CategoryIcon categoryId={cat.id} className="size-6" />
            {cat.name}
            <small>{getToolsByCategory(cat.id).length} tools</small>
            <ArrowUpRight size={21} />
          </StudioLink>
        ))}
      </div>
    </section>
  );
}

export function HomeCover() {
  return (
    <>
      <section className="wb-hero">
        <div className="wb-wrap wb-intro">
          <div className="wb-lead">
            <h1>Everyday tools.<br /><span>Zero uploads.</span></h1>
            <p>{TOOLS.length} tools for images, PDFs, audio and more. <br />Everything runs in your browser.</p>
            <div className="wb-actions">
              <StudioLink href="/tools/" className="wb-button wb-primary">Browse tools <ArrowRight /></StudioLink>
              <UniversalSpotlightDrop />
            </div>
          </div>
          <nav className="wb-wall" aria-label="Featured categories">
            {covers.map(({ id, position }) => (
              <StudioLink key={id} href={`/categories/${id}/`} aria-label={getCategoryById(id)?.name}
                title={getCategoryById(id)?.name}>
                <span className="wb-art" style={{
                  backgroundImage: `url("${base}/prints/triptych.webp")`,
                  backgroundPosition: position,
                }} />
              </StudioLink>
            ))}
          </nav>
        </div>
      </section>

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
