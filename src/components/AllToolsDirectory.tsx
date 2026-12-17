"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/AppContext";
import { StudioLink } from "@/components/StudioLink";
import { CategoryPrint } from "./CategoryPrint";
import { DensitySwitch, ViewSwitch } from "./Appearance";
import { ToolFilter, ToolGrid } from "@/components/StudioCards";
import { CATEGORIES, TOOLS, getToolsByCategory } from "@/data/catalog";
import { searchTools } from "@/lib/toolSearch";

export function AllToolsDirectory() {
  const { prefs } = useApp();
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const searching = !!filter.trim();
  const pool = category ? TOOLS.filter((tool) => tool.categoryId === category) : TOOLS;
  const results = searching ? searchTools(filter, pool, prefs) : TOOLS;

  return (
    <>
      <header className="wb-list-head">
        <div>
          <p className="wb-label" role="status">{results.length} {results.length === 1 ? "tool" : "tools"}</p>
          <h1 className="wb-title">All tools.</h1>
        </div>
        <ToolFilter label={`Search all ${TOOLS.length} tools`} value={filter} onChange={(text) => {
          setFilter(text);
          if (!text.trim()) setCategory("");
        }} />
      </header>
      <div className="wb-density-row"><ViewSwitch /><DensitySwitch /></div>
      {searching ? (
        <section className="wb-group">
          <div className="wb-sort">
            <h2 className="mr-auto">Best matches</h2>
            <select aria-label="Filter matches by category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
            <button className="wb-textlink" onClick={() => { setFilter(""); setCategory(""); }}>Clear search</button>
          </div>
          {results.length ? <ToolGrid tools={results} /> : (
            <div className="wb-no-results">
              <strong>No matching tools</strong>
              <p>Try a file type or a task like “merge PDFs”.</p>
              {category && <button className="wb-textlink" onClick={() => setCategory("")}>Search all categories</button>}
            </div>
          )}
        </section>
      ) : (
        <>
          <nav aria-label="Jump to category" className="wb-filters wb-jump">
            {CATEGORIES.map((cat) => (
              <a key={cat.id} href={`#${cat.id}`}>{cat.name} <small>{getToolsByCategory(cat.id).length}</small></a>
            ))}
          </nav>
          {CATEGORIES.map((cat) => (
            <section key={cat.id} className="wb-group" id={cat.id}>
              <h2>
                <StudioLink href={`/categories/${cat.id}/`}>
                  <CategoryPrint id={cat.id} /> {cat.name} <ArrowUpRight />
                </StudioLink>
              </h2>
              <ToolGrid tools={getToolsByCategory(cat.id)} />
            </section>
          ))}
        </>
      )}
    </>
  );
}
