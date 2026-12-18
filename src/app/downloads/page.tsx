import { ArrowUpRight, Download } from "lucide-react";
import { deployment } from "@/lib/site";
import { SheetPreview } from "./SheetPreview";
import styles from "./downloads.module.css";

export const metadata = {
  title: "Downloads",
  description: "Preview and download a printable A4 OMR answer sheet for Papers I and II.",
};

export default function DownloadsPage() {
  const path = deployment().basePath + "/downloads";
  const file = path + "/OMR.pdf";
  return (
    <section className={styles.library} aria-labelledby="downloads-title">
      <div className={styles.copy}>
        <h1 id="downloads-title" className="wb-title">Downloads<span>.</span></h1>
        <div className={styles.entry}>
          <p className={styles.label}>Exam practice</p>
          <h2>OMR answer sheet</h2>
          <p>Practise marking answers for Paper I and Paper II. Includes a candidate copy and instructions.</p>
          <ul className={styles.facts} aria-label="File details">
            <li>PDF</li><li>A4</li><li>3 pages</li><li>1.3 MB</li>
          </ul>
          <div className={styles.actions}>
            <a className="wb-button wb-primary" href={file} download="OMR.pdf">
              <Download aria-hidden="true"/> Download PDF
            </a>
            <a className="wb-textlink" href={file} target="_blank" rel="noopener noreferrer">
              Open PDF <ArrowUpRight size={17} aria-hidden="true"/><span className="sr-only"> in a new tab</span>
            </a>
          </div>
        </div>
      </div>
      <SheetPreview path={path}/>
    </section>
  );
}
