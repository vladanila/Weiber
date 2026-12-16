"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { StudioLink } from "@/components/StudioLink";
import { matchesTool, ToolFilter, ToolGrid } from "@/components/StudioCards";
import { CATEGORIES, TOOLS, getToolsByCategory } from "@/data/catalog";

export function AllToolsDirectory() {
  const [filter, setFilter] = useState("");
  const groups = CATEGORIES.map((category) => ({
    category,
    tools: getToolsByCategory(category.id).filter((tool) => matchesTool(tool, filter)),
  })).filter(({ tools }) => tools.length);
  const count = groups.reduce((sum, group) => sum + group.tools.length, 0);

  return (
    <>
      <header className="wb-list-head">
        <div>
          <p className="wb-label" role="status">{count} {count === 1 ? "tool" : "tools"}</p>
          <h1 className="wb-title">All tools.</h1>
        </div>
        <ToolFilter label={`Search all ${TOOLS.length} tools`} value={filter} onChange={setFilter} />
      </header>
      {count ? (
        <nav aria-label="Jump to category" className="wb-filters wb-jump">
          {groups.map(({ category, tools }) => (
            <a key={category.id} href={`#${category.id}`}>{category.name} <small>{tools.length}</small></a>
          ))}
        </nav>
      ) : (
        <p>No tools found. <button className="wb-textlink" type="button" onClick={() => setFilter("")}>Clear search</button></p>
      )}
      {groups.map(({ category, tools }) => (
        <section key={category.id} className="wb-group" id={category.id}>
          <h2>
            <StudioLink href={`/categories/${category.id}/`}>{category.name} <ArrowUpRight /></StudioLink>
          </h2>
          <ToolGrid tools={tools} />
        </section>
      ))}
    </>
  );
}
