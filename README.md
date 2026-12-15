# Weiber: Local-First Browser Utility Studio

Weiber is a privacy-focused, static Next.js studio where **85 client-side tools** execute strictly inside your browser tab via `OffscreenCanvas`, `Web Workers`, `Web Crypto`, `Web Audio`, `pdf-lib`, `pdfjs-dist`, and `fflate`. Zero server uploads, zero backend APIs.

## Implemented Tool Suite (10 Categories · 85 Tools)

- **Images (15)**: Photo Studio (`photo-editor`), Image Compressor (`image-compress`), Format Converter (`image-convert`), Frame Studio (`screenshot-studio`), Contact Sheet (`contact-sheet`), Batch Image Processor (`batch-image`), Resize Image (`image-resize`), Crop & Rotate Image (`image-crop`), Pixelate & Blur (`image-redact`), Image Watermark (`image-watermark`), Image Color Picker (`image-color-picker`), Image Grid Splitter (`image-splitter`), EXIF & Metadata Viewer (`exif-viewer`), Image Pixel Diff (`image-diff`), Rounded Corners & Border (`image-border`)
- **PDF & Docs (21)**: PDF Workbench (`pdf-studio`), Sign PDF (`pdf-sign`), PDF Compressor (`pdf-compress`), PDF Viewer (`pdf-viewer`), Split PDF (`pdf-split`), Merge PDF (`merge-pdf`), Images to PDF (`images-to-pdf`), PDF to Images (`pdf-to-images`), PDF to Text (`pdf-to-text`), Page Organizer (`pdf-organize`), Extract & Delete Pages (`pdf-extract-delete`), Reverse Pages (`pdf-reverse`), PDF Metadata Editor (`pdf-metadata`), PDF Redactor (`pdf-redact`), PDF Annotator (`pdf-annotator`), PDF Watermark (`pdf-watermark`), PDF Page Numbers (`pdf-page-numbers`), Flatten PDF (`pdf-flatten`), Remove PDF Metadata (`pdf-strip-metadata`), Rotate Pages (`pdf-rotate`), Duplicate Pages (`pdf-duplicate`)
- **Data & Tables (2)**: JSON Lab (`json-formatter`), CSV Studio (`csv-studio`)
- **Developer (3)**: Regex Playground (`regex-tester`), Diff Inspector (`diff-checker`), URL Parser & Encoder (`url-parser`)
- **Text & Writing (6)**: Markdown Studio (`markdown-studio`), Word Counter (`word-counter`), Case & Line Formatter (`text-transform`), Text Find & Replace (`text-replace`), Dummy Text Generator (`lorem-generator`), Text Compare (`text-compare`)
- **Design & SVG (7)**: Gradient Lab (`gradient-lab`), Contrast & Scale Lab (`contrast-checker`), Color Converter (`color-converter`), Box Shadow Studio (`shadow-generator`), SVG Optimizer (`svg-optimizer`), Favicon & Icon Pack (`favicon-generator`), Color Palette Extractor (`palette-extractor`)
- **Audio & Video (10)**: Audio Inspector (`audio-inspector`), Audio Clipper (`audio-trimmer`), Frame Extractor (`video-frame-grab`), Clip to GIF (`gif-maker`), Voice & Mic Recorder (`audio-recorder`), Audio Merger (`audio-merge`), Audio Converter & Mono (`audio-convert`), Audio Speed & Reverse (`audio-speed`), Tone & Noise Generator (`tone-generator`), Audio Normalize & Fade (`audio-normalize`)
- **Security & Crypto (6)**: Hash & Checksum (`hash-generator`), Password Generator (`password-generator`), UUID & API Key Gen (`uuid-generator`), Photo EXIF Stripper (`exif-stripper`), URL Tracking Cleaner (`url-cleaner`), JWT Inspector (`jwt-decoder`)
- **Archives & Files (9)**: Archive Studio (`zip-studio`), Batch Rename (`batch-rename`), ZIP Extractor (`zip-extractor`), ZIP Creator (`zip-creator`), Duplicate File Finder (`duplicate-finder`), Folder Size Analyzer (`folder-analyzer`), File Compare (`file-compare`), MIME Type Lookup (`mime-lookup`), QR & Barcode Studio (`qr-studio`)
- **Calculators & Units (6)**: Unit Matrix (`unit-converter`), Percentage & Ratio Calc (`percentage-calc`), Date & Timezone Calc (`date-time-calc`), Stopwatch & Focus Timer (`focus-timer`), Number Base & ETA Calc (`number-base`), Random Picker & Dice (`random-picker`)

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
