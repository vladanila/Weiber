import { ArrowUpRight, Download } from "lucide-react";
import { deployment } from "@/lib/site";
import { formatBytes } from "@/data/catalog";
import papers from "@/data/downloads.json";
import { SheetPreview } from "./SheetPreview";
import styles from "./downloads.module.css";

export const metadata = {
  title: "Downloads",
  description: "Download printable A4 PDFs for exam practice, writing and geography. Choose an OMR sheet, writing paper or maps of India and the USA.",
};

export default function DownloadsPage() {
  const path = deployment().basePath + "/downloads";
  return (
    <section aria-labelledby="downloads-title">
      <header className={styles.heading}>
        <h1 id="downloads-title" className="wb-title">Downloads<span>.</span></h1>
        <p>All sheets are sized for <strong>A4 paper</strong> (210 × 297 mm). Print at actual size to keep the spacing accurate.</p>
      </header>
      <div className={styles.library}>
        {papers.map(({ file, title, description, pages, bytes, landscape }) => {
          const url = path + "/" + file;
          return (
            <article className={styles.paper} key={file} aria-label={title}>
              <SheetPreview path={path} landscape={landscape} pages={pages} title={title} />
              <h2>{title}</h2>
              <p>{description}</p>
              <ul className={styles.facts} aria-label="File details">
                <li>PDF</li><li>{landscape ? "A4 landscape" : "A4"}</li>
                <li>{pages.length} {pages.length === 1 ? "page" : "pages"}</li>
                <li>{formatBytes(bytes)}</li>
              </ul>
              <div className={styles.actions}>
                <a className="wb-button wb-primary" href={url} download={file} aria-label={"Download PDF · " + title}>
                  <Download aria-hidden="true" /> Download PDF
                </a>
                <a className="wb-textlink" href={url} target="_blank" rel="noopener noreferrer"
                  aria-label={"Open PDF · " + title + " in a new tab"}>
                  Open PDF <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
