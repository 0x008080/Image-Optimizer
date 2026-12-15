# Image Optimizer

Compress, resize and convert images to **WebP**, **AVIF**, **JPEG** or **PNG** in the
browser. Everything runs locally, so your images are never uploaded.

## Features

- Drop, browse for or paste (Ctrl+V) as many images as you like
- Output as WebP, AVIF, JPEG or lossless PNG, with a quality slider
- Scale down to fit a maximum width and height (presets or custom), keeping the aspect ratio
- Shows the size before and after, the saving per image and for the whole batch
- Before/after comparison slider
- Download images one at a time, or all at once as a zip
- Changing a setting re-runs the whole batch automatically
- Re-encoding strips metadata such as camera details and GPS location
- A sample image (the Slug Crossing logo) to try it without your own files

## How it works

Images are decoded by the browser (`createImageBitmap`, which also applies the EXIF
rotation from phone photos), then resized and encoded in Web Workers using the
[jSquash](https://github.com/jamsinclair/jSquash) WebAssembly builds of the codecs from
Google's Squoosh: libwebp, libavif, MozJPEG, OxiPNG and a Lanczos resizer. Each codec
is only downloaded the first time you use that format.

Any format the browser can open can be used as input (PNG, JPEG, WebP, AVIF, GIF's first
frame, BMP). HEIC photos only work in browsers that can display them, such as Safari.

## Development

```sh
npm install
npm run dev      # start the dev server
npm test         # run the unit tests
npm run lint
npm run build    # type-check and build to dist/
```

Built with React, TypeScript and Vite. The size and naming logic lives in
`src/optimize/settings.ts`, kept free of browser APIs so it can be unit-tested on its
own; `src/optimize/worker.ts` does the decoding and encoding, and
`src/optimize/pool.ts` shares the work between a couple of workers.

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`
(one-time setup: repo Settings → Pages → Source: "GitHub Actions").
