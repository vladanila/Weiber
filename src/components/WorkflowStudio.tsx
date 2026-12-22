"use client";

import { ProgressButton } from "@/components/MotionControls";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowRight, Download, Files, Plus, X } from "lucide-react";
import { formatBytes, getToolBySlug } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { packFiles } from "@/lib/zipTools";
import { type FileResult, type Progress, runWorkflow } from "@/lib/runWorkflow";
import {
  type Action, type Family, type Workflow, STEP_LIMIT, actions, buildWorkflow, compatible,
  families, familyKeys, fileFamily, makeStep, operations, outputKind, readWorkflow, workflowError,
} from "@/lib/workflow";
import { DraftBar } from "./DraftRecovery";
import { readWorkspace, type WorkflowWorkspace } from "@/lib/workflow";
import { useApp } from "./AppContext";
import { HistoryButtons, PresetControls, useEditHistory } from "./EditControls";
import styles from "./WorkflowStudio.module.css";

async function sample(kind: Family) {
  switch (kind) {
    case "image": return (await import("@/lib/imageTools")).generateSamplePhotoFile();
    case "audio": return (await import("@/lib/audioTools")).generateSampleWavFile();
    case "pdf": return (await import("@/lib/pdfTools")).generateSamplePdfFile();
    case "csv": return new File(["name,id\nRiver,0012\nForest,0033"], "places.csv", { type: "text/csv" });
    case "json": return new File(['{"title":"Weiber","tools":["Images","PDFs"]}'], "sample.json", { type: "application/json" });
    case "text": return new File(["  Everyday tools.  \n  Zero uploads.  "], "sample.txt", { type: "text/plain" });
  }
}

function move<T>(items: T[], index: number, offset: number) {
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(index + offset, 0, item);
  return next;
}

function OrderButtons({ label, up, down, remove }: {
  label: string; up?: () => void; down?: () => void; remove?: () => void;
}) {
  return (
    <div className={styles.order}>
      <button type="button" disabled={!up} aria-label={`Move ${label} up`} onClick={up}><ArrowUp /></button>
      <button type="button" disabled={!down} aria-label={`Move ${label} down`} onClick={down}><ArrowDown /></button>
      <button type="button" disabled={!remove} aria-label={`Remove ${label}`} onClick={remove}><X /></button>
    </div>
  );
}

function Steps({ flow, change }: { flow: Workflow; change: (next: Workflow, group?: string) => void }) {
  const { steps, family } = flow;
  const nextKind = outputKind(flow);
  const choices = actions.filter((key) => operations[key].input === nextKind &&
    (key !== "merge" || !steps.some((s) => s.action === key)));
  function insert(key: Action) {
    const step = makeStep(key);
    change({ family, steps: key === "merge" ? [step, ...steps] : [...steps, step] });
  }
  function permitted(next: Workflow["steps"]) {
    const proposed = { family, steps: next };
    return compatible(proposed) ? () => change(proposed) : undefined;
  }
  return (
    <>
      {steps.map(({ action, options }, i) => {
        const op = operations[action];
        return (
          <section key={i + action} className={styles.step}>
            <div className={styles.row}>
              <h3><span>{String(i + 1).padStart(2, "0")}</span>{op.title}</h3>
              <OrderButtons label={`step ${i + 1}`}
                up={i ? permitted(move(steps, i, -1)) : undefined}
                down={i + 1 < steps.length ? permitted(move(steps, i, 1)) : undefined}
                remove={permitted(steps.filter((_, n) => i !== n))} />
            </div>
            {op.note && <p>{op.note}</p>}
            {action === "csvJson" && steps.length > i + 1 && <p>Remove the JSON steps below before removing this conversion.</p>}
            {Object.keys(op.fields).length > 0 && (
              <div className={styles.fields}>
                {Object.entries(op.fields).map(([key, field]) => {
                  if (action === "encode" && key === "quality" && options.format === "PNG") return null;
                  const update = (value: string) => {
                    const next = steps.slice();
                    const values = { ...options, [key]: value };
                    if (action === "encode" && key === "format" && value === "PNG") {
                      values.quality = makeStep("encode").options.quality;
                    }
                    next[i] = { action, options: values };
                    change({ family, steps: next }, field.type === "choice" ? undefined : i + ":" + key);
                  };
                  return (
                    <label key={key}>
                      {field.label}
                      {field.type === "choice" ? (
                        <select value={options[key]} onChange={(e) => update(e.target.value)}>
                          {field.choices.map((item) => <option key={item}>{item}</option>)}
                        </select>
                      ) : (
                        <input type={field.type} value={options[key]} onChange={(e) => update(e.target.value)}
                          {...(field.type === "number" ? { min: field.min, max: field.max, step: field.step } : { maxLength: 80 })} />
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
      <div className={styles.add}>
        <Plus size={18} />
        <select aria-label="Add step" value="" disabled={steps.length >= STEP_LIMIT}
          onChange={(e) => insert(e.target.value as Action)}>
          <option value="" disabled>{steps.length >= STEP_LIMIT ? "12 steps added" : "Add step"}</option>
          {choices.map((key) => <option value={key} key={key}>{operations[key].title}</option>)}
        </select>
      </div>
    </>
  );
}

function Output({ file, kind }: { file: File; kind: Family }) {
  const router = useRouter();
  const { stageFileInput } = useApp();
  return (
    <div className={styles.output}>
      <strong>{file.name}</strong>
      <span>{formatBytes(file.size)}</span>
      <button type="button" onClick={() => downloadBlob(file, file.name)}><Download size={15} /> Download</button>
      <select value="" aria-label={`Send ${file.name} to a tool`} onChange={(e) => {
        const slug = e.target.value;
        stageFileInput(file, slug);
        router.push(`/tools/${slug}/`);
      }}>
        <option value="" disabled>Open in…</option>
        {families[kind].targets.map((slug) => <option key={slug} value={slug}>{getToolBySlug(slug)?.name}</option>)}
      </select>
    </div>
  );
}

const empty: File[] = [];
export function WorkflowStudio() {
  const { stagedInput, clearStagedInput, notify } = useApp();
  const [incoming] = useState(() => stagedInput?.targetSlug === "workflows" ? stagedInput : null);
  const incomingKind = incoming?.file && fileFamily(incoming.file);
  const [workspace, setWorkspace, history] = useEditHistory<WorkflowWorkspace>({ flow: buildWorkflow(incomingKind ?? "image"), drafts: {} });
  const { flow } = workspace;
  const edit = (next: Workflow, group?: string) => {
    setWorkspace((old) => ({
      flow: next, drafts: { ...old.drafts, [old.flow.family]: old.flow },
    }), group);
  };
  const [queues, setQueues] = useState<Partial<Record<Family, File[]>>>(() =>
    incoming?.file && incomingKind ? { [incomingKind]: [incoming.file] } : {});
  const { family, steps } = flow;
  const files = queues[family] ?? empty;
  const [progress, setProgress] = useState<Progress | null>(null);
  const [results, setResults] = useState<FileResult[]>([]);
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const job = useRef<AbortController | null>(null);
  const busy = !!progress;
  const merge = steps[0]?.action === "merge";
  const error = workflowError(flow);
  const outputs = results.flatMap((r) => r.output ? [r.output] : []);
  const failed = results.length - outputs.length;

  useEffect(() => {
    if (incoming) {
      clearStagedInput(incoming.id);
      if (!incomingKind) notify("This type of file is not supported by Workflows yet.", "warn");
    }
    return () => job.current?.abort();
  }, [incoming, incomingKind, clearStagedInput, notify]);

  // A setting change, history jump or queue edit invalidates all previous exports.
  const [lastRun, setLastRun] = useState<{ flow: Workflow; files: File[] } | null>(null);
  if (lastRun && (lastRun.flow !== flow || lastRun.files !== files)) {
    setLastRun(null);
    setResults([]);
    setNotice("");
  }

  function queue(next: File[]) {
    setQueues((prev) => ({ ...prev, [family]: next }));
    setNotice("");
  }
  function addFiles(batch: File[]) {
    if (job.current) return;
    const accepted = batch.filter((f) => fileFamily(f) === family);
    if (accepted.length) queue([...files, ...accepted]);
    if (accepted.length < batch.length) notify(`Skipped ${batch.length - accepted.length} files. Choose ${families[family].hint}.`, "warn");
  }

  async function start(task: "sample" | "run" | "zip") {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    const { signal } = controller;
    setProgress({ completed: 0, total: 1, label: task === "zip" ? "Creating ZIP" : task === "sample" ? "Preparing sample" : "Starting" });
    setNotice("");
    try {
      if (task === "sample") {
        const file = await sample(family);
        if (!signal.aborted) queue([...files, file]);
      } else if (task === "zip") {
        const archive = await packFiles(outputs.map((file) => ({ name: file.name, blob: file })));
        if (!signal.aborted) downloadBlob(archive.blob, "weiber-results.zip");
      } else {
        setLastRun({ flow, files });
        setResults([]);
        await runWorkflow(flow, files, signal, setProgress, (item) => setResults((prev) => [...prev, item]));
      }
    } catch (err) {
      if (!signal.aborted) setNotice(err instanceof Error ? err.message : "Unable to finish. Please try again.");
    } finally {
      if (job.current === controller) {
        job.current = null;
        setProgress(null);
      }
    }
  }

  function cancel() {
    job.current?.abort();
    job.current = null;
    setProgress(null);
    setNotice(results.length ? "Cancelled. Completed results are still available." : "Cancelled.");
  }

  return (
    <div className={styles.studio}>
      <header className={styles.top}>
        <div>
          <p className="wb-label">Batch processing</p>
          <h1 className="wb-title">Workflows.</h1>
          <p>Arrange tools once. Run them on one file or a whole batch.</p>
        </div>
        <PresetControls scope="workflows" value={flow} parse={readWorkflow} onApply={edit} disabled={busy} invalid={!!error} />
      </header>
      <DraftBar scope="workflows" settingsOnly disabled={busy} value={workspace} parse={readWorkspace}
        apply={(restored) => setWorkspace(restored)} />
      <div className={styles.types} role="group" aria-label="Input format">
        {familyKeys.map((key) => (
          <button type="button" key={key} disabled={busy} aria-pressed={family === key}
            onClick={() => { if (family !== key) edit(workspace.drafts[key] ?? buildWorkflow(key)); }}>
            {families[key].title}{!!queues[key]?.length && <small> {queues[key]?.length}</small>}
          </button>
        ))}
      </div>

      <div className={styles.columns}>
        <section>
          <div className={styles.row}>
            <h2>Steps</h2>
            <HistoryButtons history={history} disabled={busy} />
          </div>
          <fieldset disabled={busy}>
            <Steps flow={flow} change={edit} />
          </fieldset>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <p className={styles.hint}>Presets save step settings, including watermark text, in this browser. Files stay out of presets.</p>
        </section>

        <section>
          <div className={styles.row}>
            <h2>Files{files.length ? " (" + files.length + ")" : ""}</h2>
            <button type="button" className={styles.link} disabled={busy} onClick={() => void start("sample")}>Add sample</button>
          </div>
          <fieldset disabled={busy}>
            <input hidden ref={picker} type="file" multiple accept={families[family].accept}
              onChange={(e) => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
            <button type="button" className={styles.drop} data-dragging={dragging} onClick={() => picker.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(Array.from(e.dataTransfer.files)); }}>
              <Files size={28} />
              <strong>Choose files or drop them here</strong>
              <span>{families[family].hint}</span>
            </button>
            {files.length > 0 && (
              <>
                <ol className={styles.queue}>
                  {files.map((file, i) => (
                    <li className={styles.row} key={i}>
                      <div><strong>{file.name}</strong><span>{formatBytes(file.size)}</span></div>
                      <OrderButtons label={`file ${i + 1}`} up={i ? () => queue(move(files, i, -1)) : undefined}
                        down={i + 1 < files.length ? () => queue(move(files, i, 1)) : undefined}
                        remove={() => queue(files.filter((_, n) => n !== i))} />
                    </li>
                  ))}
                </ol>
                <button type="button" className={styles.link} onClick={() => queue([])}>Clear files</button>
              </>
            )}
          </fieldset>
          <div className={styles.run}>
            <ProgressButton className="wb-button wb-primary" disabled={!!error || files.length < (merge ? 2 : 1)}
              label={progress ? progress.total > 1 ? "Processing " + progress.completed + "/" + progress.total : "Working…" : ""}
              fraction={progress && progress.total > 1 ? progress.completed / progress.total : undefined}
              run={() => void start("run")}>Run workflow <ArrowRight /></ProgressButton>
            {busy && <button type="button" className="wb-button" onClick={cancel}>Cancel</button>}
            <span>{merge ? "Two or more PDFs → one PDF" : family === "audio" ? "One WAV per file" : "One output per file"}</span>
          </div>
          <div role="status" aria-live="polite">
            {progress && <><progress max={progress.total} value={progress.completed} /><p>{progress.label}</p></>}
            {notice && <p>{notice}</p>}
            {!busy && !!results.length && <p>{outputs.length} ready · {failed} failed</p>}
          </div>
          {!busy && !!results.length && (
            <section className={styles.results}>
              <div className={styles.row}>
                <h2>Results</h2>
                {outputs.length > 1 && <button type="button" className={styles.link}
                  onClick={() => void start("zip")}><Download size={16} /> Download ZIP ({outputs.length})</button>}
              </div>
              {results.map((item, index) => item.output
                ? <Output key={index} file={item.output} kind={outputKind(flow)} />
                : <p key={index} className={styles.error}>{item.input} · {item.error}</p>)}
              <p className={styles.hint}>Download the files you want to keep before editing the workflow or leaving this page.</p>
            </section>
          )}
        </section>
      </div>
    </div>
  );
}
