"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import styles from "./downloads.module.css";

type Props = {
  path: string;
  title: string;
  landscape?: boolean;
  pages: { label: string; image: string }[];
};

export function SheetPreview({ path, title, pages, landscape }: Props) {
  const [index, setIndex] = useState(0);
  const page = pages[index];
  return (
    <figure className={styles.preview}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={path + "/" + page.image} width={landscape ? 1200 : 849} height={landscape ? 848 : 1200}
        alt={pages.length > 1 ? title + " · " + page.label : title + " preview"} />
      {pages.length > 1 && (
        <figcaption>
          <button type="button" disabled={!index} onClick={() => setIndex(index - 1)} aria-label="Previous page">
            <ChevronLeft size={19}/>
          </button>
          <span aria-live="polite" aria-atomic="true">
            <span className="sr-only">{page.label}, page </span>{index + 1} / {pages.length}
          </span>
          <button type="button" disabled={index === pages.length - 1}
            onClick={() => setIndex(index + 1)} aria-label="Next page">
            <ChevronRight size={19}/>
          </button>
        </figcaption>
      )}
    </figure>
  );
}
