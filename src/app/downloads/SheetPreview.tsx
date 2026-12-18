"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import styles from "./downloads.module.css";

const pages = ["Answer sheet", "Candidate copy", "Instructions"];

export function SheetPreview({ path }: { path: string }) {
  const [index, setIndex] = useState(0);
  return (
    <figure className={styles.preview}>
      {/* Already rendered from the source PDF at build-independent static paths. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={path + "/omr-" + (index + 1) + ".png"} width="849" height="1200"
        alt={"OMR preview · " + pages[index]} />
      <figcaption>
        <button type="button" disabled={!index} onClick={() => setIndex(index - 1)} aria-label="Previous page">
          <ChevronLeft size={19}/>
        </button>
        <span aria-live="polite" aria-atomic="true">
          {pages[index]} <small>{index + 1} / {pages.length}</small>
        </span>
        <button type="button" disabled={index === pages.length - 1}
          onClick={() => setIndex(index + 1)} aria-label="Next page">
          <ChevronRight size={19}/>
        </button>
      </figcaption>
    </figure>
  );
}
