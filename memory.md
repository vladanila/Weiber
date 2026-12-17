# Weiber — Project Memory & Architecture Reference

> **Purpose:** Complete technical reference for continuing development, debugging, and deploying **Weiber** across sessions without losing architectural context, conventions, tool inventory, or user preferences.

---

## 1. Project Identity, Ownership & Live URLs

- **Project Name:** Weiber — Local-First Browser Utility Studio
- **Local Workspace:** `c:\Users\Geetartha Sarma\Desktop\github projects\Weiber`
- **GitHub Repository:** `https://github.com/vladanila/Weiber` (`main` branch, git author email `geetarthasarma1@gmail.com`)
- **Live Deployments:**
  - **Cloudflare Workers Static Assets:** `https://weiber.geetarthasarma1.workers.dev` (Worker name: `weiber`)
  - **GitHub Pages:** `https://vladanila.github.io/Weiber/` (built with `NEXT_PUBLIC_BASE_PATH=/Weiber`)
- **Core Promise:** `100%` client-side browser studio. Static HTML/JS/CSS export (`output: "export"` into `out/`), zero backend APIs, and zero server uploads. All file/text/media processing executes locally via `Canvas / OffscreenCanvas`, `Web Workers`, `Web Crypto`, `Web Audio`, `pdf-lib`, `pdfjs-dist`, `fflate`, `gifenc`, `qrcode`, `jsqr`, and `jsbarcode`.

---

## 2. User Preferences & Scope Boundaries

Keep these explicit product decisions intact when adding features or tools:

- **Default Theme:** **Porcelain Light (`light`)** (`Obsidian Dark` and `System` are secondary toggles).
- **Visual direction** uses a light canvas, blue accents and large headings. Keep artwork square and unframed with text beside it. The hero, tool shortcuts and privacy section share this treatment.
- Theme selection starts in the pre-paint script in `app/layout.tsx`. `AppContext.tsx` handles live changes, system sync and a temporary fallback if writing preferences fails. Keep the theme-color meta value aligned with the canvas in `app/globals.css`. Apply decorative filters only to `.wb-art`, never user file previews.
- `Appearance.tsx` manages the browser-local accent, compact density and minimal homepage. `AppContext.tsx` applies them to the root. `PinnedTools.tsx` reorders the favorites shared by Recent, the homepage and tool switcher. `ContinueDrafts` uses the existing opt-in draft metadata only. The six shortcut prints in `public/prints/shortcuts.webp` use a three-column, two-row grid.
- `WorkspaceSplit.tsx` handles resizable panels in two-pane editors. Pass the editor and controls as two stable children. Use `left` for the PDF viewer. Markdown uses a percentage split. Mark top-level action rows with `data-workspace-bar` for sticky placement. The per-tool `layouts` preference stores width, collapse state and comparison mode.
- `ImageComparison.tsx` compares a local file and the current encoded result. Pass null while encoding and disable stale exports. Both layers must be clipped independently for transparency.
- `ImageControls` and `ImageActions` in `ImageActions.tsx` provide phone controls and file export for the five comparison editors. The editor owns all settings. Pass only the current result, or null while processing. `ImageDock` provides the mobile action slot. Export names and share files are transient.
- `CategoryPrint.tsx` maps the 10 categories to square cells in `public/prints/collection.webp` and `objects.webp`. The hero preloads `triptych.webp` on the home page only. Use the deployment base path for all prints.
- `poster.css` gates motion on the system preference and the local `reduceMotion` setting. `layout.tsx` applies the preference before first paint. `AppContext.tsx` keeps tabs in sync.
- **Intentionally Excluded Tools / Categories:**
  - **AES-256 File Encrypt/Decrypt** (excluded)
  - **Hex & Magic-Byte File Inspector** (excluded)
  - **Career** category (excluded)
  - **Business** category (excluded, except QR / barcode utilities)
  - **Social** category (excluded)
  - **Extra Video tools** (only **Frame Extractor (`video-frame-grab`)** and **Clip to GIF (`gif-maker`)** are kept in `Audio & Video`)

---

## 3. Tech Stack & Exact Dependencies

Verified from `package.json`:

| Layer | Package / Tool | Version | Notes |
|---|---|---|---|
| Framework | `next` | `16.5.1` | App Router, static export (`output: "export"`), Turbopack |
| UI Runtime | `react`, `react-dom` | `19.3.1` | React 19 with ESLint React Compiler rules |
| Language | `typescript` | `^5` | `strict: true`, `@/*` -> `./src/*` |
| Styling | `tailwindcss`, `@tailwindcss/turbopack` | `4.3.3` | Tailwind v4 CSS variables in `src/app/globals.css` |
| Icons | `lucide-react` | `^1.88.0` | Brand SVGs (e.g., GitHub) written inline as JSX |
| Archives | `fflate` | `^0.8.4` | Fast client-side ZIP read/write (`zipSync`, `unzipSync`) |
| PDF Engine | `pdf-lib`, `pdfjs-dist` | `^1.17.1`, `^6.5.438` | `pdfjs-dist` uses `public/pdf/pdf.worker.min.mjs` |
| GIF / QR / Barcodes | `gifenc`, `qrcode`, `jsqr`, `jsbarcode` | `^1.0.3`, `^1.5.4`, `^1.4.0`, `^3.12.3` | `src/types/gifenc.d.ts` supplies `gifenc` types |
| Testing | `vitest` | `^3.2.4` | Node test environment (`vitest.config.ts`) |
| Linting | `eslint`, `eslint-config-next` | `^10`, `16.5.1` | Core Web Vitals + TypeScript + React hooks checks |
| Deployment CLI | `cf` | `^1.0.0-rc.6` | Cloudflare CLI (`cf.cmd deploy ./out`) |

**Fonts (`src/app/layout.tsx`):** `Plus Jakarta Sans` (`--font-jakarta`), `Space Grotesk` (`--font-space`), `JetBrains Mono` (`--font-jetbrains`).

---

## 4. Architecture & Repository Map

### Top-Level Files
- `next.config.ts` — Enables `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`, `@tailwindcss/turbopack` rule, and optional `basePath` from `NEXT_PUBLIC_BASE_PATH`.
- `cloudflare.config.ts` — Configures Worker `weiber` (`compatibilityDate: "2026-12-08"`, `assets.htmlHandling: "auto-trailing-slash"`, `assets.notFoundHandling: "404-page"`, observability logs/traces enabled).
- `.github/workflows/deploy-pages.yml` — GitHub Actions workflow triggered on `push` to `main` (and `workflow_dispatch`): Node `22`, `npm ci`, builds with `NEXT_PUBLIC_BASE_PATH=/Weiber`, adds `out/.nojekyll`, configures/uploads/deploys to GitHub Pages.
- `eslint.config.mjs` — ESLint v9 flat config extending `eslint-config-next/core-web-vitals` and `typescript`, ignoring `.next/**`, `out/**`, `.cloudflare/**`, `build/**`, `next-env.d.ts`, `public/pdf/**`.
- `vitest.config.ts` — Sets `environment: "node"` and `@` -> `./src` alias.
- `AGENTS.md` — Next.js `16.5.1` agent notice (auto-managed by Next.js CLI; preserve existing blocks).
- `public/pdf/pdf.worker.min.mjs` — Static PDF.js worker script.
- `public/sw.js` uses a release cache per deployment path. `scripts/check-export.mjs` stamps the worker and lists the app and category resources in `offline.json`. Settings can download pinned tools or the full catalogue, stop and resume in groups, verify cache coverage and remove downloads. The browser may evict cached assets.
- `src/lib/drafts.ts` and `DraftRecovery.tsx` provide optional recovery in 16 workspaces. Only explicitly selected text and settings are eligible. They use versioned localStorage entries limited to 128 KiB per tool, outside the file vault. An existing draft requires a restore or discard decision. A generation identifier prevents pending writes from reviving cleared drafts. Keep drafts disabled by default and clear them when history is cleared or turned off.
- `Desktop.tsx` handles install availability and offline status. Keep the manifest scope, shortcuts and 192/512 PNG icons in sync with both static deployments.

### App Router Routes (`src/app/`)
Static export generates `147` routes (`/` + info pages + `/categories/[category]/` x 10 + `/tools/[slug]/` x 125):
- `src/app/page.tsx` — Home page (`HomeCover`)
- `src/app/categories/[category]/page.tsx` — Category landing pages (`CategoryView`)
- `src/app/workflows/page.tsx` — Workflow editor with compatible steps, local presets and batch export (`WorkflowStudio`)
- `src/app/tools/page.tsx` — Full tool directory (`AllToolsDirectory`)
- `src/app/tools/[slug]/page.tsx` — Individual tool workbench (`ToolWorkbench`)
- `src/app/recent/page.tsx` — Recent tools & IndexedDB file vault history
- `src/app/privacy/page.tsx` — Privacy & local execution guarantee documentation
- `src/app/settings/page.tsx` — Theme, recents, local file copy toggle, data reset
- `src/app/manifest.ts`, `robots.ts`, `sitemap.ts`, `icon.svg`, `not-found.tsx` — Metadata & PWA manifest (subpath-aware via `NEXT_PUBLIC_BASE_PATH`)

### Core Application Systems
1. **Catalog & Auto-Classifier (`src/data/catalog.ts`)**
   - Exports `CATEGORIES` (`10` categories across `4` groups: `"Documents & Data"`, `"Media & Design"`, `"Dev & Security"`, `"Core Utilities"`) and `TOOLS` (`125` `ToolEntry` definitions).
   - Exports `classifyFileInput(file)` and `classifyTextInput(raw)` used by `UniversalSpotlightDrop` to detect file MIME/extensions or pasted JSON/SVG/hex colors/Markdown/CSV/config snippets and route directly to matching tools.
   - Allowed `EngineTarget` union values:
     - `"Canvas / OffscreenCanvas"`
     - `"Web Worker"`
     - `"Web Crypto"`
     - `"Browser Native"`
2. **Lazy Dynamic Registry (`src/tools/registry.ts` & `src/tools/types.ts`)**
   - `TOOL_REGISTRY` maps all `125` slugs to `next/dynamic(() => import("@/tools/impl/..."), { ssr: false, loading: ToolChunkFallback })` across `117` component modules in `src/tools/impl/`.
   - Multi-mode shared workbenches include `PdfWorkbench.tsx` (powers `pdf-studio`, `merge-pdf`, `images-to-pdf`, `pdf-organize`, `pdf-extract-delete`, `pdf-reverse`) and `ArchiveStudio.tsx` (powers `zip-studio`, `zip-extractor`, `zip-creator`).
   - All tools receive `ToolComponentProps`: `{ tool, category, stagedInput, onClearStagedInput, onRecordFile, notify }`.
   - `ToastTone` is strictly `"info" | "success" | "warn"`.
3. **Global Context & Persistence (`src/components/AppContext.tsx`, `src/lib/storage.ts`, `src/lib/vault.ts`)**
   - `AppContext` manages resolved theme (`data-theme`), keyboard shortcuts (`Ctrl/Cmd+K` and `/` open Spotlight search), `toasts` (max 4, auto-dismiss `2600ms`), `stagedInput` handoffs (`stageFileInput`, `stageTextInput`, `clearStagedInput`), `favorites`, `recentTools`, and registers `${basePath}/sw.js`.
   - `src/lib/storage.ts`: Stores preferences under `localStorage` key `weiber:prefs:v1` (`DEFAULT_PREFS`: `theme: "light"`, `favorites: ["image-compress", "pdf-studio"]`, `recentTools: []`, `rememberRecents: true`, `keepLocalCopies: false`).
   - `src/lib/vault.ts`: IndexedDB database `weiber-vault` (store `recent-files`), caps history at `15` entries and stores optional local `Blob` copies up to `25 MiB` (`MAX_LOCAL_COPY_BYTES`) only when `keepLocalCopies` is enabled.
4. **Web Workers (`src/workers/` & `src/lib/browser.ts`)**
   - `useWorkerTask` in `src/lib/browser.ts` manages cancellation, timing, and cleanup on unmount.
   - Active workers: `csv.worker.ts`, `diff.worker.ts`, `gif.worker.ts`, `json.worker.ts`, `regex.worker.ts`, `zip.worker.ts`.
5. **Library Modules (`src/lib/`)**
   - Domain helpers: `audioTools.ts`, `browser.ts`, `cryptoTools.ts`, `csvEngine.ts`, `designTools.ts`, `diffEngine.ts`, `fileTools.ts`, `gradientTools.ts`, `imageTools.ts`, `jsonTools.ts`, `markdownTools.ts`, `pdfRasterTools.ts`, `pdfTools.ts`, `qrTools.ts`, `securityTools.ts`, `storage.ts`, `textTools.ts`, `unitEngine.ts`, `useObjectUrl.ts`, `usePdfSource.ts`, `utilityTools.ts`, `vault.ts`, `videoTools.ts`.
   - PDF.js setup in `src/lib/pdfRasterTools.ts` derives `basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || ""` and points `pdfjs.GlobalWorkerOptions.workerSrc` to `${basePath}/pdf/pdf.worker.min.mjs`.

---

## 5. UI/UX Design System & Key Components

### Theme & Category Tone System (`src/app/globals.css` + `src/app/layout.tsx`)
- Inline blocking `THEME_INIT_SCRIPT` in `src/app/layout.tsx` reads `weiber:prefs:v1` before hydration to set `document.documentElement.dataset.theme` (`light` default) with zero flash.
- **Porcelain Light:** `--bg-canvas: #ffffff`, `--bg-surface: #ffffff`, `--bg-elevated: #f5f5f7`, `--accent: #103cff`.
- **Obsidian Dark:** `--bg-canvas: #101014`, `--bg-surface: #17171b`, `--bg-elevated: #202025`, `--accent: #88a4ff`.
- **10 Per-Category Pastel Classes:** `.cat-tone-images`, `.cat-tone-pdf`, `.cat-tone-files`, `.cat-tone-data`, `.cat-tone-developer`, `.cat-tone-text`, `.cat-tone-design`, `.cat-tone-media`, `.cat-tone-security`, `.cat-tone-utilities` defining `--cat-bg`, `--cat-border`, `--cat-strip-bg`, `--cat-hatch`, `--cat-chip-bg`, `--cat-chip-fg`, `--cat-watermark`.
- **Utility & Motion Classes:** `.studio-hatch`, `.studio-card`, `.studio-card-elevated`, `.glass-bar`, `.glass-floating`, `.anim-spotlight`, `.anim-drawer`, `.anim-page`, `.studio-art-hover`, `.studio-watermark-hover`, wrapped with `@media (prefers-reduced-motion: reduce)`.

### Core UI Components (`src/components/`)
- `StudioShell.tsx` provides the header, category menu, Workflows and Recent links, theme switch, keyboard shortcuts and mobile navigation. Each tool page supplies its own mobile actions.
- `ToolSearch.tsx` uses a native search dialog with keyboard selection and filters for categories, pins and recent tools. The directory, category pages and dialog all use `src/lib/toolSearch.ts`. Task aliases and typo matching run in the browser.
- `HomeCover.tsx` keeps the square artwork separate from the text. The For you view combines the last opened tool, pins, recent tools and popular picks. The other views are Pinned, Recent and Popular. `homeShelf` and `hideToolRail` are optional fields of the existing browser preferences. Turning off recent history excludes those visits from the homepage, search and tool switcher.
- `CategoryView.tsx` offers category links, input type filtering, ranked search results and alphabetical sorting.
- `ToolWorkbench.tsx` renders a shared header and lazy editor, a collapsible sidebar on wide screens and a tool drawer on smaller screens. Focus mode hides navigation without remounting the editor. The Info panel includes the tool description, capabilities, engine and copyable tool ID. Copy link shares only the tool address.
- `ToolChainBar.tsx` uses `src/data/workflows.ts` to choose valid destinations. The receiving workbench claims its input once. Users can set a preferred next tool for each source and reorder pins on the Recent page.
- `AllToolsDirectory.tsx` lists the full catalogue with category links. A query switches to ranked results with a category filter.
- `BitmapPreviewCanvas.tsx`: Renders image `Blob`s safely to `<canvas>` via `decodeImageAsset` with crisp upscaling (`minPreviewEdge = 512`) for small favicons/icons.
- `AudioWaveform.tsx`, `StudioCards.tsx`, `StudioLink.tsx`, `CategoryIcon.tsx`, `ToolPreviewArt.tsx`, `ToolChunkFallback.tsx`, `WeiberLogo.tsx`.

---

## 6. Complete Tool Suite

<!-- catalog-summary -->
The catalog has **125 tools** in **10 categories**. **19 source tools** offer **72 file handoffs**.

Images (23) · PDF & Docs (21) · Data & Tables (7) · Developer (13) · Text & Writing (7) · Design & SVG (11) · Audio & Video (15) · Security & Crypto (9) · Archives & Files (9) · Calculators & Units (10)
<!-- /catalog-summary -->

1. **`01` Images (`images` · Media & Design · `Canvas` · `23` tools)**
   - `photo-editor` (Photo Studio ★), `image-compress` (Image Compressor ★), `image-convert` (Format Converter), `screenshot-studio` (Frame Studio), `contact-sheet` (Contact Sheet ★), `batch-image` (Batch Image Processor), `image-resize` (Resize Image), `image-crop` (Crop & Rotate Image), `image-redact` (Pixelate & Blur), `image-watermark` (Image Watermark), `image-color-picker` (Image Color Picker), `image-splitter` (Image Grid Splitter), `exif-viewer` (EXIF & Metadata Viewer), `image-diff` (Image Pixel Diff), `image-border` (Rounded Corners & Border), `signature-extractor` (Signature Extractor), `remove-solid-bg` (Remove Solid Background), `image-effects` (Image Effects & Filters), `image-stitch` (Stitch Images), `image-base64` (Image to Base64), `image-ascii` (Image to ASCII Art), `circle-crop` (Circle Crop), `sprite-sheet` (Sprite Sheet Generator).
2. **`02` PDF & Docs (`pdf` · Documents & Data · `Worker` · `21` tools)**
   - `pdf-studio` (PDF Workbench ★), `pdf-sign` (Sign PDF ★), `pdf-compress` (PDF Compressor ★), `pdf-viewer` (PDF Viewer), `pdf-split` (Split PDF), `merge-pdf` (Merge PDF), `images-to-pdf` (Images to PDF), `pdf-to-images` (PDF to Images), `pdf-to-text` (PDF to Text), `pdf-organize` (Page Organizer), `pdf-extract-delete` (Extract & Delete Pages), `pdf-reverse` (Reverse Pages), `pdf-metadata` (PDF Metadata Editor), `pdf-redact` (PDF Redactor), `pdf-annotator` (PDF Annotator), `pdf-watermark` (PDF Watermark), `pdf-page-numbers` (PDF Page Numbers), `pdf-flatten` (Flatten PDF), `pdf-strip-metadata` (Remove PDF Metadata), `pdf-rotate` (Rotate Pages), `pdf-duplicate` (Duplicate Pages).
3. **`03` Data & Tables (`data` · Documents & Data · `Worker` · `7` tools)**
   - `json-formatter` (JSON Lab ★), `csv-studio` (CSV Studio), `yaml-json` (YAML ⇄ JSON Converter), `json-to-ts` (JSON to TypeScript), `json-flatten` (JSON Flatten & Unflatten), `mock-data` (Mock Data Generator), `jsonpath-tester` (JSONPath Tester).
4. **`04` Developer (`developer` · Dev & Security · `Worker` · `13` tools)**
   - `regex-tester` (Regex Playground ★), `diff-checker` (Diff Inspector), `url-parser` (URL Parser & Encoder), `sql-formatter` (SQL Formatter & Minifier), `base64-tool` (Base64 Encoder & Decoder), `html-entities` (HTML Entity Escaper), `cron-helper` (Cron Expression Helper), `chmod-calc` (chmod Permission Calc), `cidr-calc` (Subnet & CIDR Calculator), `curl-converter` (cURL Converter), `xml-formatter` (XML Formatter & Validator), `keyboard-inspector` (Keyboard Event Inspector), `semver-calc` (SemVer Calculator).
5. **`05` Text & Writing (`text` · Documents & Data · `Native` · `7` tools)**
   - `markdown-studio` (Markdown Studio ★), `word-counter` (Word Counter ★), `text-transform` (Case & Line Formatter), `text-replace` (Text Find & Replace), `lorem-generator` (Dummy Text Generator), `text-compare` (Text Compare), `extract-entities` (Text Entity Extractor).
6. **`06` Design & SVG (`design` · Media & Design · `Native` · `11` tools)**
   - `gradient-lab` (Gradient Lab ★), `contrast-checker` (Contrast & Scale Lab ★), `color-converter` (Color Converter), `shadow-generator` (Box Shadow Studio), `svg-optimizer` (SVG Optimizer), `favicon-generator` (Favicon & Icon Pack), `palette-extractor` (Color Palette Extractor), `glass-generator` (Glassmorphism Generator), `css-clamp` (CSS clamp() Fluid Calc), `color-blindness` (Color Blindness Simulator), `svg-to-png` (SVG to PNG & JSX).
7. **`07` Audio & Video (`media` · Media & Design · `Web Audio` · `15` tools)**
   - `audio-inspector` (Audio Inspector ★), `audio-trimmer` (Audio Clipper), `video-frame-grab` (Frame Extractor), `gif-maker` (Clip to GIF ★), `audio-recorder` (Voice & Mic Recorder), `audio-merge` (Audio Merger), `audio-convert` (Audio Converter & Mono), `audio-speed` (Audio Speed & Reverse), `tone-generator` (Tone & Noise Generator), `audio-normalize` (Audio Normalize & Fade), `audio-silence-trim` (Audio Silence Remover), `metronome` (Metronome & BPM Tap), `frequency-sweep` (Frequency Sweep & Binaural), `dtmf-generator` (DTMF Tone Generator), `audio-spectrogram` (Audio Spectrogram).
8. **`08` Security & Crypto (`security` · Dev & Security · `Crypto` · `9` tools)**
   - `hash-generator` (Hash & Checksum ★), `password-generator` (Password Generator ★), `uuid-generator` (UUID & API Key Gen), `exif-stripper` (Photo EXIF Stripper), `url-cleaner` (URL Tracking Cleaner), `jwt-decoder` (JWT Inspector), `totp-generator` (2FA TOTP Generator), `keypair-generator` (Key Pair Generator), `text-redactor` (PII Text Redactor).
9. **`09` Archives & Files (`files` · Core Utilities · `Worker` · `9` tools)**
   - `zip-studio` (Archive Studio ★), `batch-rename` (Batch Rename ★), `zip-extractor` (ZIP Extractor), `zip-creator` (ZIP Creator), `duplicate-finder` (Duplicate File Finder), `folder-analyzer` (Folder Size Analyzer), `file-compare` (File Compare), `mime-lookup` (MIME Type Lookup), `qr-studio` (QR & Barcode Studio).
10. **`10` Calculators & Units (`utilities` · Core Utilities · `Native` · `10` tools)**
    - `unit-converter` (Unit Matrix ★), `percentage-calc` (Percentage & Ratio Calc ★), `date-time-calc` (Date & Timezone Calc), `focus-timer` (Stopwatch & Focus Timer), `number-base` (Number Base & ETA Calc), `random-picker` (Random Picker & Dice), `finance-calc` (Compound & Loan Calc), `qr-scanner` (QR Code Scanner), `scientific-calc` (Scientific Calculator), `number-words` (Number & Roman Converter).

*(★ indicates `featured: true` in `src/data/catalog.ts` — 20 featured entries total across the 10 categories.)*

---

## 7. Commands, Testing & Deployment Workflows

### Windows PowerShell 5.1 Caveats
- Invoke npm/npx/cf via `.cmd` shims (`npm.cmd`, `npx.cmd`, `cf.cmd`) to avoid `.ps1` execution policy errors.
- Avoid `&&` / `||` in PowerShell 5.1; use `;` and check `$LASTEXITCODE`.
- `rg` and `gh` CLI are not installed locally; use PowerShell `Select-String` / `Get-ChildItem` / `git`.

### Standard Verification Commands
```powershell
npm.cmd test                         # Run all Vitest suites
npm.cmd run catalog -- --check       # Check the generated catalog summary
npm.cmd run catalog                  # Refresh that summary after a catalog change
npm.cmd run lint -- --max-warnings 0
npm.cmd run typecheck
npm.cmd run build                    # Export and verify routes, links and workers
npm.cmd run dev    # Starts local Next.js dev server
```

### Deploying
- **Cloudflare Workers:**
  ```powershell
  npm.cmd run build
  cf.cmd deploy ./out --message "Describe changes"
  ```
  Or `npm.cmd run deploy`. Production URL: `https://weiber.geetarthasarma1.workers.dev`.
- **GitHub Pages:**
  Push to `main`: `.github/workflows/deploy-pages.yml` automatically builds with `NEXT_PUBLIC_BASE_PATH=/Weiber`, creates `out/.nojekyll`, and publishes to `https://vladanila.github.io/Weiber/`.

---

## 8. Critical Gotchas & Coding Conventions

1. **ESLint / React Compiler Strictness (`react-hooks/set-state-in-effect`):** Do **not** call `setState` synchronously inside a `useEffect` body (e.g., use `useSyncExternalStore`, event handlers, `Promise`/async callbacks, or `queueMicrotask`), and never call `setState` during render.
2. **Strict Type Unions:**
   - `notify(msg, tone)` (`ToastTone`) only accepts `"info" | "success" | "warn"` — **never pass `"error"`**.
   - `engineTarget` only accepts `"Canvas / OffscreenCanvas" | "Web Worker" | "Web Crypto" | "Browser Native"`.
3. **Subpath Safety (`NEXT_PUBLIC_BASE_PATH`):** Every direct URL reference to `public/` assets (`pdf.worker.min.mjs`, `sw.js`, `/icon.svg`) must prepend `process.env.NEXT_PUBLIC_BASE_PATH?.trim() || ""`. Always use `<Link>` or `<StudioLink>` for navigation so Next.js `basePath: "/Weiber"` works on GitHub Pages.
4. **ZIP & Binary Libraries:** Use `fflate` (`zipSync` / `unzipSync`), not `jszip`. Use `lucide-react` standard icons (brand icons like `Github` are absent — write inline `<svg>` if a brand icon is needed).
5. **Next.js 16 Rules (`AGENTS.md`):** Consult `node_modules/next/dist/docs/` before changing Next.js config/routing APIs, and leave Next's generated `AGENTS.md` marker blocks intact.

---

## 9. Playbook: How to Add a New Tool & Future Upgrade Backlog

### Adding a New Tool (7 Steps)
1. **Engine Logic:** Add pure client-side helper functions in `src/lib/...` or a Web Worker in `src/workers/...` (if CPU-heavy). Never make server/API calls for user data.
2. **UI Component:** Create `src/tools/impl/<ToolName>.tsx` accepting `ToolComponentProps`. Support `stagedInput` pre-filling (clearing via `onClearStagedInput`), call `onRecordFile(file, tool.slug)` when processing uploaded files, report status with `notify`, and wire `<ToolChainBar>` if it outputs a `File` useful to downstream tools.
3. **Catalog Entry:** Append the `ToolEntry` object to `TOOLS` in `src/data/catalog.ts` (set unique `slug`, valid `categoryId`, `engineTarget`, `accepts`, `tags`, `formatBadge`, `capabilities`).
4. **Registry Mapping:** Add the lazy `dynamic(() => import("@/tools/impl/<ToolName>"), { ssr: false, loading: ToolChunkFallback })` entry in `src/tools/registry.ts`.
5. **Icon & Art:** Ensure `src/components/CategoryIcon.tsx` (`getToolIcon`) and optionally `src/components/ToolPreviewArt.tsx` style the new slug cleanly.
6. **Docs & Tests:** Update tool counts/listings in `README.md`, `memory.md`, and `src/lib/__tests__/core.test.ts` (update expected `TOOLS` length assertion + add pure-logic unit tests if appropriate).
7. **Verify & Ship:** Run `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`; verify UI in headless/live browser; commit, push (`origin/main`), and deploy to Cloudflare Workers (`cf.cmd deploy ./out`).

### Current workflow and data guarantees
- `src/lib/workflow.ts` defines compatible steps and validates stored presets. `runWorkflow.ts` applies steps to files sequentially. PDF merge is an explicit first step. Each failed file has its own error. Completed results remain available after cancellation.
- Presets are part of local preferences and clear with Reset all local data. They contain settings, including workflow watermark text, and exclude files and photo captions. `editHistory.ts` keeps at most 40 edits in memory.
- CSV Studio and JSON Lab can send data directly to one another. These text transfers and the Workflows editor are separate from the generated file handoff counts.
- The CSV preview shows at most 500 rows. Copy and export use the complete parsed dataset. Text mode preserves values such as leading zeroes.
- PDF cleanup covers document information and XMP. Page content, annotations and embedded files can still contain personal information. Invalid page selections block export.
- Batch ZIP outputs reserve original names before resolving collisions. Format Converter, Resize Image, Audio Converter, Image Compressor, PDF Compressor and Photo Studio support multiple inputs. Resize Image also estimates print dimensions.
- JSON Lab runs analysis in a worker from 65,536 UTF-16 code units and computes secondary views on demand. The worker has a synchronous fallback.
- Run both root and `/Weiber` builds before release. The Pages workflow runs the checks before publishing. Live deployment is a separate action.

### High-Value Future Upgrade Ideas
- **Additional Client-Side Utilities (Within Scope):**
  - *Images / Design:* SVG Path Inspector, Mesh/Noise Background Generator, WebP/AVIF Frame Stripper.
  - *Data / Dev:* TOML / INI / ENV Formatter, JWT Generator (HS256 via Web Crypto), HTTP Header / Status Code Reference, GraphQL Query Formatter.
  - *Audio:* Audio Fade / Echo / Low-Pass FX (`OfflineAudioContext`), Stereo Balance / Channel Splitter.
