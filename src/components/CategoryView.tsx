"use client";

import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/AppContext";
import { searchTools } from "@/lib/toolSearch";
import { CategoryPrint } from "./CategoryPrint";
import { DensitySwitch, ViewSwitch } from "./Appearance";
import { ToolFilter, ToolGrid } from "@/components/StudioCards";
import { StudioLink } from "@/components/StudioLink";
import { CATEGORIES, type CategoryMeta, type ToolEntry } from "@/data/catalog";

interface CategoryViewProps {
  category: CategoryMeta;
  tools: ToolEntry[];
}

export function CategoryView({ category, tools }: CategoryViewProps) {
  const [sort, setSort] = useState("recommended");
  const [query, setQuery] = useState("");
  const [input, setInput] = useState("all");
  const inputs = Array.from(new Set(tools.flatMap((tool) => tool.accepts)));
  const { prefs } = useApp();
  const pool = tools.filter((tool) => input === "all" || tool.accepts.some((kind) => kind === input));
  const results = query.trim() ? searchTools(query, pool, prefs) : pool;
  if (!query.trim() && sort === "recommended") results.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const featured = sort === "recommended" && !query.trim() && input === "all"
    ? results.filter((tool) => tool.featured) : [];
  const remaining = results.filter((tool) => !featured.includes(tool));
  if (sort === "az") remaining.sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <StudioLink className="wb-textlink" href="/tools/"><ArrowLeft size={16} /> All tools</StudioLink>
      <header className="wb-list-head">
        <div className="wb-category-heading">
          <CategoryPrint id={category.id} />
          <div>
            <h1 className="wb-title">{category.name}.</h1>
            <p>{category.description}</p>
          </div>
        </div>
        <ToolFilter label={`Search ${category.name}`} value={query} onChange={setQuery} />
      </header>
      <div className="wb-sort">
        <span role="status">{results.length} {results.length === 1 ? "tool" : "tools"}</span>
        <ViewSwitch /><DensitySwitch />
        {inputs.length > 1 && (
          <select aria-label="Input type" value={input} onChange={(e) => setInput(e.target.value)}>
            <option value="all">All inputs</option>
            {inputs.map((kind) => (
              <option key={kind} value={kind}>
                {kind.toUpperCase()} ({tools.filter((tool) => tool.accepts.includes(kind)).length})
              </option>
            ))}
          </select>
        )}
        <select aria-label="Sort tools" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recommended">{query.trim() ? "Best matches" : "Recommended"}</option>
          <option value="az">A to Z</option>
        </select>
      </div>
      {featured.length > 0 && (
        <section className="wb-group">
          <h2>Featured</h2>
          <ToolGrid tools={featured} />
        </section>
      )}
      {remaining.length > 0 && (
        <section className="wb-group">
          <h2>{featured.length ? "More tools" : "Tools"}</h2>
          <ToolGrid tools={remaining} />
        </section>
      )}
      {!results.length && (
        <div className="wb-no-results">
          <strong>No matching tools</strong>
          <p>Try a different name or file type.</p>
          <button className="wb-textlink" type="button" onClick={() => {
            setInput("all");
            setQuery("");
          }}>Clear filters</button>
        </div>
      )}
      <nav className="wb-filters wb-jump" aria-label="Switch category">
        {CATEGORIES.filter((cat) => cat.id !== category.id).map((cat) => (
          <StudioLink key={cat.id} href={`/categories/${cat.id}/`}>{cat.name}</StudioLink>
        ))}
      </nav>
    </>
  );
}
