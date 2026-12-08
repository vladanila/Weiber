# Weiber — Local-First Browser Utility Studio

Weiber is a privacy-focused, static Next.js studio where **22 client-side tools** execute strictly inside your browser tab via `OffscreenCanvas`, `Web Workers`, `Web Crypto`, `Web Audio`, `pdf-lib`, `pdfjs-dist`, and `fflate`. Zero server uploads, zero backend APIs.

## Implemented Tool Suite (10 Categories · 22 Tools)

- **Images**: Photo Studio (`photo-editor`), Image Compressor (`image-compress`), Format Converter (`image-convert`), Frame Studio (`screenshot-studio`)
- **PDF & Docs**: PDF Workbench (`pdf-studio`), PDF Compressor (`pdf-compress`), PDF Redactor (`pdf-redact`), PDF to Images (`pdf-to-images`)
- **Audio & Video**: Audio Inspector (`audio-inspector`), Audio Clipper (`audio-trimmer`), Frame Extractor (`video-frame-grab`), Clip to GIF (`gif-maker`)
- **Data & Tables**: JSON Lab (`json-formatter`), CSV Studio (`csv-studio`)
- **Developer**: Regex Playground (`regex-tester`), Diff Inspector (`diff-checker`)
- **Text & Writing**: Markdown Studio (`markdown-studio`)
- **Design & SVG**: Gradient Lab (`gradient-lab`)
- **Security & Crypto**: Hash & Checksum (`hash-generator`)
- **Archives & Files**: Archive Studio (`zip-studio`), QR & Barcode Studio (`qr-studio`)
- **Calculators & Units**: Unit Matrix (`unit-converter`)

## Scripts

```bash
npm run dev    # Start local Next.js dev server
npm run lint   # Run ESLint across src/
npm run build  # Build static export into out/
```

## Static Hosting Note

The production build outputs a purely static site into `out/` (`output: "export"`). Ensure static file servers map `.mjs` files (including `out/pdf/pdf.worker.min.mjs`) to `application/javascript`.
