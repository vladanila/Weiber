"use client";

import {
  ArrowRight,
  ClipboardPaste,
  FileDown,
  FolderOpen,
  RotateCcw,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppContext";
import { FileSample } from "./FileSample";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import {
  classifyFileInput,
  classifyTextInput,
  getCategoryById,
  type ClassificationResult,
} from "@/data/catalog";

const SAMPLE_INPUTS = [
  {
    label: "Sample JSON",
    value: JSON.stringify(
      { studio: "Weiber", mode: "browser", localOnly: true, engines: ["Worker", "Canvas"] },
      null,
      2
    ),
  },
  {
    label: "Sample SVG",
    value: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#103cff"/></svg>`,
  },
  {
    label: "Sample CSV",
    value: "tool,category,engine\nPhoto Studio,images,OffscreenCanvas\nJSON Lab,data,Web Worker",
  },
  {
    label: "Sample Markdown",
    value: "# Weiber Studio\n\n- Zero server uploads\n- 100% browser local",
  },
];

export function UniversalSpotlightDrop() {
  const { stageFileInput, stageTextInput, clearStagedInput, notify } = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [manualTextOpen, setManualTextOpen] = useState(false);
  const [manualText, setManualText] = useState("");
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const pendingText = useRef<{ text: string; label: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onGlobalPaste = (e: ClipboardEvent) => {
      if (document.querySelector('[role="dialog"], dialog[open]:not(.wb-open)')) return;
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
      ) {
        return;
      }
      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        e.preventDefault();
        const file = files[0];
        setPendingFile(file);

        setResult(classifyFileInput(file));
        setManualTextOpen(false);
        notify(`Classified ${file.name} locally`, "success");
        return;
      }
      const text = e.clipboardData?.getData("text/plain");
      if (text && text.trim().length > 0) {
        e.preventDefault();
        setPendingFile(null);
        pendingText.current = { text, label: "Clipboard snippet" };
        setResult(classifyTextInput(text));
        setManualTextOpen(false);
        notify("Classified pasted snippet locally", "success");
      }
    };
    window.addEventListener("paste", onGlobalPaste);
    return () => window.removeEventListener("paste", onGlobalPaste);
  }, [notify]);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setPasteNotice(null);
    setManualTextOpen(false);
    setPendingFile(file);

    setResult(classifyFileInput(file));
    notify(`Classified ${file.name} locally`, "success");
  }, [notify]);

  const handleClipboardButton = async () => {
    setPasteNotice(null);
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim().length > 0) {
          setPendingFile(null);
          pendingText.current = { text, label: "Clipboard snippet" };
          setResult(classifyTextInput(text));
          setManualTextOpen(false);
          notify("Classified clipboard text locally", "success");
          return;
        }
      }
      setManualTextOpen(true);
      setPasteNotice("Clipboard was empty or restricted — paste directly below.");
    } catch {
      setManualTextOpen(true);
      setPasteNotice("Clipboard access blocked — paste directly in the local box.");
    }
  };

  const handleManualSubmit = () => {
    if (!manualText.trim()) return;
    setPendingFile(null);
    pendingText.current = { text: manualText, label: "Manual snippet" };
    setResult(classifyTextInput(manualText));
    setManualTextOpen(false);
    setPasteNotice(null);

  };

  const handleSample = (sample: (typeof SAMPLE_INPUTS)[number]) => {
    setPendingFile(null);
    pendingText.current = { text: sample.value, label: sample.label };
    setResult(classifyTextInput(sample.value));
    setManualTextOpen(false);
  };

  useEffect(() => {
    if (result && !dialog.current?.open) dialog.current?.showModal();
  }, [result]);

  useEffect(() => {
    function fileDrag(event: DragEvent) {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      if (document.querySelector('[role="dialog"], dialog[open]:not(.wb-open)')) return;
      if (!dialog.current?.open) dialog.current?.showModal();
      setDragging(true);
    }
    function stopDrag() { setDragging(false); }
    function leave(event: DragEvent) {
      if (!event.relatedTarget) stopDrag();
    }
    function drop(event: DragEvent) {
      stopDrag();
      if (!event.dataTransfer?.files.length) return;
      event.preventDefault();
      if (document.querySelector('[role="dialog"], dialog[open]:not(.wb-open)')) return;
      handleFiles(event.dataTransfer.files);
    }
    window.addEventListener("dragover", fileDrag);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragend", stopDrag);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", fileDrag);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragend", stopDrag);
      window.removeEventListener("drop", drop);
    };
  }, [handleFiles]);

  function reset() {
    setDragging(false);
    setResult(null);
    setManualText("");
    setManualTextOpen(false);
    setPasteNotice(null);
    setPendingFile(null);
    pendingText.current = null;
  }

  return (
    <>
      <button type="button" className="wb-button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        <FolderOpen /> Open file
      </button>
      <dialog ref={dialog} className="wb-open" data-dragging={dragging || undefined} aria-labelledby="open-title" onClose={reset}
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div>
          <header>
            <h2 id="open-title">{result ? "Choose a tool" : "Open a file"}</h2>
            <button type="button" className="wb-icon" onClick={() => dialog.current?.close()} aria-label="Close"><X /></button>
          </header>
          {dragging && <div className="wb-drophint" role="status"><FileDown size={22} /> Release to find tools for this file</div>}
          {result ? (
            <>
              <strong>{result.label}</strong>
              <p>{result.summary}</p>
              {pendingFile && <FileSample file={pendingFile} />}
              <pre>{result.preview}</pre>
              {result.matchedTools.map((tool) => (
                <StudioLink key={tool.slug} href={`/tools/${tool.slug}/`} onClick={() => {
                  if (pendingFile) stageFileInput(pendingFile, tool.slug);
                  else if (pendingText.current) {
                    stageTextInput(pendingText.current.text, tool.slug, pendingText.current.label);
                  }
                }}>
                  <CategoryIcon categoryId={tool.categoryId} className="size-5" />
                  {tool.name}
                  <small>{getCategoryById(tool.categoryId)?.name}</small>
                  <ArrowRight size={16} />
                </StudioLink>
              ))}
              <button className="wb-textlink" type="button" onClick={() => { reset(); clearStagedInput(); }}>
                <RotateCcw size={15} /> Start over
              </button>
            </>
          ) : (
            <>
              <p>Drop a file or paste text to find a matching tool. Everything stays on this device.</p>
              <input hidden type="file" ref={fileInputRef} onChange={(e) => {
                handleFiles(e.currentTarget.files);
                e.currentTarget.value = "";
              }} />
              <div className="wb-options">
                <button className="wb-button wb-primary" type="button" onClick={() => fileInputRef.current?.click()}>
                  <FolderOpen /> Choose file
                </button>
                <button className="wb-button" type="button" onClick={handleClipboardButton}>
                  <ClipboardPaste /> Paste text
                </button>
              </div>
              {manualTextOpen && (
                <>
                  <p>{pasteNotice}</p>
                  <textarea aria-label="Input text" value={manualText} onChange={(e) => setManualText(e.target.value)} />
                  <button className="wb-textlink" type="button" disabled={!manualText.trim()} onClick={handleManualSubmit}>Find tools <ArrowRight size={15} /></button>
                </>
              )}
              <div className="wb-samples">
                {SAMPLE_INPUTS.map((sample) => (
                  <button type="button" key={sample.label} onClick={() => handleSample(sample)}>{sample.label}</button>
                ))}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
