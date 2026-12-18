# Weiber: Local-First Browser Utility Studio

Weiber is a privacy-focused, static Next.js studio where **131 client-side tools** execute strictly inside your browser tab via `OffscreenCanvas`, `Web Workers`, `Web Crypto`, `Web Audio`, `pdf-lib`, `pdfjs-dist`, and `fflate`. Zero server uploads, zero backend APIs.

## Implemented Tool Suite (10 Categories · 131 Tools)

- **Images (23)**: Photo Studio (`photo-editor`), Image Compressor (`image-compress`), Format Converter (`image-convert`), Frame Studio (`screenshot-studio`), Contact Sheet (`contact-sheet`), Batch Image Processor (`batch-image`), Resize Image (`image-resize`), Crop & Rotate Image (`image-crop`), Pixelate & Blur (`image-redact`), Image Watermark (`image-watermark`), Image Color Picker (`image-color-picker`), Image Grid Splitter (`image-splitter`), EXIF & Metadata Viewer (`exif-viewer`), Image Pixel Diff (`image-diff`), Rounded Corners & Border (`image-border`), Signature Extractor (`signature-extractor`), Remove Solid Background (`remove-solid-bg`), Image Effects & Filters (`image-effects`), Stitch Images (`image-stitch`), Image to Base64 (`image-base64`), Image to ASCII Art (`image-ascii`), Circle Crop (`circle-crop`), Sprite Sheet Generator (`sprite-sheet`)
- **PDF & Docs (27)**: PDF Workbench (`pdf-studio`), Sign PDF (`pdf-sign`), PDF Compressor (`pdf-compress`), PDF Viewer (`pdf-viewer`), Split PDF (`pdf-split`), Merge PDF (`merge-pdf`), Images to PDF (`images-to-pdf`), PDF to Images (`pdf-to-images`), Scan to Text (`pdf-ocr`), Word to PDF (`word-to-pdf`), PDF to Excel (`pdf-to-excel`), Extract PDF Images (`pdf-extract-images`), PDF Password (`pdf-password`), Compare PDFs (`pdf-compare`), PDF to Text & Word (`pdf-to-text`), Page Organizer (`pdf-organize`), Extract & Delete Pages (`pdf-extract-delete`), Reverse Pages (`pdf-reverse`), PDF Metadata Editor (`pdf-metadata`), PDF Redactor (`pdf-redact`), PDF Annotator (`pdf-annotator`), PDF Watermark (`pdf-watermark`), PDF Page Numbers (`pdf-page-numbers`), Flatten PDF (`pdf-flatten`), Remove PDF Metadata (`pdf-strip-metadata`), Rotate Pages (`pdf-rotate`), Duplicate Pages (`pdf-duplicate`)
- **Data & Tables (7)**: JSON Lab (`json-formatter`), CSV Studio (`csv-studio`), YAML ⇄ JSON Converter (`yaml-json`), JSON to TypeScript (`json-to-ts`), JSON Flatten & Unflatten (`json-flatten`), Mock Data Generator (`mock-data`), JSONPath Tester (`jsonpath-tester`)
- **Developer (13)**: Regex Playground (`regex-tester`), Diff Inspector (`diff-checker`), URL Parser & Encoder (`url-parser`), SQL Formatter & Minifier (`sql-formatter`), Base64 Encoder & Decoder (`base64-tool`), HTML Entity Escaper (`html-entities`), Cron Expression Helper (`cron-helper`), chmod Permission Calc (`chmod-calc`), Subnet & CIDR Calculator (`cidr-calc`), cURL Converter (`curl-converter`), XML Formatter & Validator (`xml-formatter`), Keyboard Event Inspector (`keyboard-inspector`), SemVer Calculator (`semver-calc`)
- **Text & Writing (7)**: Markdown Studio (`markdown-studio`), Word Counter (`word-counter`), Case & Line Formatter (`text-transform`), Text Find & Replace (`text-replace`), Dummy Text Generator (`lorem-generator`), Text Compare (`text-compare`), Text Entity Extractor (`extract-entities`)
- **Design & SVG (11)**: Gradient Lab (`gradient-lab`), Contrast & Scale Lab (`contrast-checker`), Color Converter (`color-converter`), Box Shadow Studio (`shadow-generator`), SVG Optimizer (`svg-optimizer`), Favicon & Icon Pack (`favicon-generator`), Color Palette Extractor (`palette-extractor`), Glassmorphism Generator (`glass-generator`), CSS clamp() Fluid Calc (`css-clamp`), Color Blindness Simulator (`color-blindness`), SVG to PNG & JSX (`svg-to-png`)
- **Audio & Video (15)**: Audio Inspector (`audio-inspector`), Audio Clipper (`audio-trimmer`), Frame Extractor (`video-frame-grab`), Clip to GIF (`gif-maker`), Voice & Mic Recorder (`audio-recorder`), Audio Merger (`audio-merge`), Audio Converter & Mono (`audio-convert`), Audio Speed & Reverse (`audio-speed`), Tone & Noise Generator (`tone-generator`), Audio Normalize & Fade (`audio-normalize`), Audio Silence Remover (`audio-silence-trim`), Metronome & BPM Tap (`metronome`), Frequency Sweep & Binaural (`frequency-sweep`), DTMF Tone Generator (`dtmf-generator`), Audio Spectrogram (`audio-spectrogram`)
- **Security & Crypto (9)**: Hash & Checksum (`hash-generator`), Password Generator (`password-generator`), UUID & API Key Gen (`uuid-generator`), Photo EXIF Stripper (`exif-stripper`), URL Tracking Cleaner (`url-cleaner`), JWT Inspector (`jwt-decoder`), 2FA TOTP Generator (`totp-generator`), Key Pair Generator (`keypair-generator`), PII Text Redactor (`text-redactor`)
- **Archives & Files (9)**: Archive Studio (`zip-studio`), Batch Rename (`batch-rename`), ZIP Extractor (`zip-extractor`), ZIP Creator (`zip-creator`), Duplicate File Finder (`duplicate-finder`), Folder Size Analyzer (`folder-analyzer`), File Compare (`file-compare`), MIME Type Lookup (`mime-lookup`), QR & Barcode Studio (`qr-studio`)
- **Calculators & Units (10)**: Unit Matrix (`unit-converter`), Percentage & Ratio Calc (`percentage-calc`), Date & Timezone Calc (`date-time-calc`), Stopwatch & Focus Timer (`focus-timer`), Number Base & ETA Calc (`number-base`), Random Picker & Dice (`random-picker`), Compound & Loan Calc (`finance-calc`), QR Code Scanner (`qr-scanner`), Scientific Calculator (`scientific-calc`), Number & Roman Converter (`number-words`)

## Downloads

Open **Downloads** from the navigation menu or search for a paper or map by name. The library includes an OMR answer sheet, ruled, graph, dot grid, squared and Seyès paper, plus landscape maps of India and the USA. All PDFs print on A4 (210 × 297 mm). Choose actual size to preserve the printed spacing. The offline library includes every PDF and preview.

## Finding tools and using the workspace

Press **Ctrl/⌘ + K** or **/** to open search. Type a name, extension or task such as “shrink photos” or “JPG to PDF”. Use **↑** and **↓** to select a tool, **Enter** to open it and **Esc** to close search. Narrow the results to a category, your pins or your recent tools. Search runs locally and does not save queries.

On the homepage, **For you** shows up to six shortcuts, starting with your last opened tool and pins. Switch to **Pinned**, **Recent** or **Popular** to change that view. Weiber remembers your choice in this browser. Use the star to pin a tool and **Manage shortcuts** to reorder pins. Turning off history in Settings stops recent visits from appearing in these views.

Use the sidebar on wide screens or **Switch** on smaller screens to change tools. **Focus** hides the surrounding navigation while keeping your edits in place. **Info** shows what the tool can do. On phones, use **Editor** to return to the top and **Controls** to jump to a tool’s settings panel when available. Opening another tool starts a new editor. Save your output first or use a supported file handoff.

## Personalising Weiber

Use **Settings → Appearance** to choose an accent, select compact or comfortable browsing and switch to a minimal homepage. Custom colours adjust for legibility in light and dark themes. Density is shared by the homepage shortcuts, All tools and category pages. Resetting these three preferences leaves your pins, theme, drafts and history intact.

Choose **Light**, **Dark** or **System Sync** in Appearance. Use the arrow keys to cycle between options. The header button switches directly between light and dark. Dark mode softens decorative prints while keeping editing previews and exported files unchanged. When saving is blocked, your theme applies until you reload the tab.

Under **Recent → Pinned tools**, drag a grip or use the up and down buttons. Focus a grip to move it with the arrow keys, Home or End. The homepage's Pinned view shows the first six. With recovery enabled, the homepage shows up to three recent drafts by tool and time. Open one and choose **Restore draft** in its editor.

## Commands and tool tabs

Press Ctrl/⌘ + K to search. Type `>` for actions. With recent history enabled, the palette remembers up to four selected tool IDs and counts repeat visits among recent tools. Search strings are never saved. Clearing recent history clears these shortcuts too.

Use **New tab** in an editor to keep up to six tools open on the current page. Drag the tabs or press Alt + Left/Right on a tab to reorder them. Split view pairs the active tool with the first other tab. The URL belongs to the original tool, which stays open. Use Copy link to share an individual tool. A dot indicates input activity. Save or download your work before leaving. Tabs are temporary and the warning cannot catch every edit or navigation.

## Document tools

- **Scan to Text** reads printed English in images and PDF pages using Tesseract. Check the editable result before exporting TXT or DOCX. Clear scans work best.
- **Word to PDF** converts unencrypted DOCX files to A4 using pdfmake. It supports common paragraphs, basic tables and embedded PNG and JPEG images. Custom fonts, headers and floating objects may change or be omitted. Linked remote images are skipped.
- **PDF to Excel** infers tables from gaps in selectable text. Review the worksheet previews. XLSX cells contain text to keep leading zeros and prevent formula execution.
- **Extract PDF Images** decodes embedded raster pictures to PNG, individually or in a ZIP. To export whole pages, use PDF to Images instead.
- **PDF Password** uses qpdf in a temporary worker to set an opening password or unlock a copy with the current password. Save the password separately. Rewriting a PDF can invalidate signatures.
- **Compare PDFs** highlights rendered differences by page number. Print layout shifts can produce widespread highlights. Hidden content and metadata are outside this visual comparison.

The predev and prebuild scripts copy the English model, OCR worker, qpdf binary and associated files into `public/document-engines/`. The offline library includes them. The source files stay in your browser.

## PDF to Word

Choose **Word** in PDF to Text & Word. Leave Word pages empty for all pages, or enter a range like `1, 3-5`. The search filter affects the preview only. Conversion runs locally. Selectable text is editable, with best-effort headings, page sizes, indentation, line spacing and simple tables. Image-only pages are embedded as pictures without OCR. Enable original page images for illustrated documents. This increases file size and includes the full visible content of each selected page.

## Workspace panels and previews

On desktop, drag the dotted divider to change panel width. With the divider focused, use the arrow keys, Home or End. Double-click the divider, press Enter or use the reset button to restore its width. Hide controls with the panel icon and reopen them without losing edits. Narrow screens stack the panels. The five image editors below open settings in a sheet on phones. The browser remembers each tool’s layout. Export toolbars stay in view on larger screens.

In Photo Studio, Crop & Rotate, Image Compressor, Resize Image and Image Converter, use **Slider** to compare the original on the left with the output on the right. Drag across the preview or use the arrow keys. Double-click to center the divider. Choose **Side by side** to compare different crops or **Output** to see only the result. The size change uses the encoded file’s actual bytes. The quality value is the encoder setting. Weiber saves the comparison mode locally without storing images in layout preferences.

On phones, tap **Controls** to adjust the image with a live preview. Changes apply immediately. Tap **Done** to close the sheet, **Editor** to jump to the comparison, or **Export** to name the output. On desktop, use the arrow beside the download button for export options. The extension follows the actual encoded format. The file stays local until you choose to download it or use **Share** on a browser that supports sharing that file. The export name is used for this action only.

## Browsing and previews

Choose a colour preset, Grid or List, and card density in Settings. Artwork rotation is opt-in and pauses while the cover is in use or motion is reduced. In desktop search, use the arrow keys to preview a tool and Alt+P to pin or unpin it. Quick info offers editable examples for Word Counter, Case & Line Formatter and Text Find & Replace.

The home file picker can preview supported raster images up to 25 MiB and audio up to 8 MiB locally. Larger files can still be sent to an appropriate tool. PDF Viewer displays six page thumbnails at a time.

In image comparison, choose a background or enable Guides. Drag the cross to snap to edges, thirds or centre. Arrow keys move it by one percentage point, Shift+Arrow by ten, and Home resets it. Measurements refer to the preview area and never alter the exported file. Fullscreen fills the browser window. Use Escape or Exit preview to return.

## Workspace appearance

Collapse tools switches the desktop sidebar to an icon rail. Hover over an icon to see its name. On phones, use Switch in the bottom bar. In Focus mode on desktop, move the pointer over the top action bar or tab through it to reveal secondary controls. Resize Image has width and height steppers. The PDF and image format selectors show the active output format. Supported browsers show a styled picker for single-choice menus, with the system picker as a fallback.

The homepage shows recently opened tools when history is enabled. Minimal home hides this row. Illustrations use the current accent colour. Reduce motion in Settings disables decorative transitions.

## Artwork and motion

Each category has its own square print on the home page, in All tools and beside the category title. Focus a featured print on the home page to highlight its category in the introduction. Drag a file onto the home page to see the drop indicator and get matching tools.

Weiber follows the device’s reduced motion preference. **Settings → Appearance → Reduce motion** also turns off interface animations for this browser. Search, pinning and file selection still give visual feedback.

## Draft recovery, offline tools and desktop shortcuts

**Drafts are off by default.** With history enabled, turn on **Settings → Draft recovery**. Changes autosave after a short pause. Use **Ctrl/⌘ + S** to save immediately in a supported editor. Open **Recent → Saved drafts** and select a tool, then choose **Restore draft**. When a draft is waiting for review, autosave pauses until you restore or discard it.

- Word Counter, Case & Line Formatter, Text Find & Replace, Text Compare, Diff Inspector, Markdown Studio, JSON Lab, CSV Studio and SQL Formatter & Minifier can store text and related editor options.
- Photo Studio, Crop & Rotate Image, Resize Image, Image Compressor, PDF Compressor and Audio Converter & Mono save their settings. Workflows remembers the active format and valid step configurations for each format. Reopen source files separately. Drafts exclude binary files, results and undo history.
- Keep one draft per supported editor in this browser, up to 128 KiB of serialized data. An oversized draft leaves the previous save intact. Drafts can include sensitive text, imported text files, captions and watermarks. Anyone with access to the same browser profile can read them. Disabling history or recovery, clearing history, or resetting preferences deletes drafts. The optional file vault is separate.

**Settings → Offline library** downloads shared app resources, categories and Workflows with either your pins or every tool. Watch progress and check the available tool list before disconnecting. To resume after an interruption, choose the same selection and save again. **Remove downloads** clears the current offline library separately from drafts and file copies. Each release uses its own cache. Check the library again after updates or browser storage cleanup.

Install from Settings when the browser offers it, or use its app menu. The installed app includes shortcuts for All tools, Workflows and Recent where supported. Press **F** outside text fields to toggle editor focus. Use **Ctrl/⌘ + Enter** on a search result to open it in a new browser tab.

## Workflows and editor controls

Open **Workflows** from the main menu. Pick Images, PDFs, Audio, CSV, JSON or Text. Add files or try a sample, then adjust the steps and select **Run workflow**. You can add up to 12 steps. The available next steps follow the output format of the preceding step.

- Run Resize → Watermark → Compress & convert to export WebP images.
- Add Merge PDFs to combine documents in queue order. Without Merge, each PDF gets its own result. Compress PDF rasterizes pages and removes text selection, forms, links and digital signatures.
- Trim audio and normalize its peak to export WAV. MP4 and WebM audio extraction depends on browser codec support.
- CSV → Format JSON → Validate JSON preserves text values by default, including zero-padded identifiers.

Download each successful file, download a ZIP of multiple results, or choose **Open in** to send one result to a compatible editor. Files and results in Workflows are held in memory. Download results before changing the queue or steps, leaving the page or refreshing. Large batches need enough memory for the results and ZIP. Cancellation stops subsequent work and discards the in-progress result. A browser codec may finish its current operation first.

**Save preset** stores named settings on this device. Workflow presets include watermark text and exclude input files. Photo presets exclude captions. Presets can be removed individually or via **Settings → Reset all local data**. The separate recent-file settings still apply to files opened in individual tools.

Undo and redo support up to 40 edits in Workflows, Photo Studio, Image Compressor, Image Resize, PDF Compressor, Audio Converter and PDF Workbench page editing. Use the buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z or Ctrl+Y outside text fields. History stays in memory. It covers step and editor changes. Downloads and file queue changes are outside history.

## Live Deployment

Hosted live on **Cloudflare Workers Static Assets** via [`cloudflare.config.ts`](./cloudflare.config.ts):

- **Production URL**: https://weiber.geetarthasarma1.workers.dev

## Scripts

```bash
npm run dev     # Start local Next.js dev server
npm run lint    # Run ESLint across src/
npm run build   # Build static export into out/
npm run deploy  # Build static export and deploy to Cloudflare Workers
```

## Static Hosting Note

The production build outputs a purely static site into `out/` (`output: "export"`). Cloudflare Workers Static Assets (`cloudflare.config.ts`) serves directory trailing slashes (`auto-trailing-slash`), the custom `out/404.html` page (`404-page`), and `.mjs` worker modules (including `out/pdf/pdf.worker.min.mjs`) with the proper `application/javascript` MIME type.
