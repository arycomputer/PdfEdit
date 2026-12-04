const CACHE_NAME = "suite-pdf-v2";

const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./lib/pdf-lib.min.js",
  "./lib/pdf.min.js",
  "./lib/pdf.worker.min.js",
  "./lib/jszip.min.js",
  "./lib/forge.min.js",
  "./lib/ocr/scribe.js",
  "./pdf-utils.js",
  "./pdf-services.js",
  "./pdf-pages.js",
  "./pdf-images.js",
  "./pdf-split-size.js",
  "./pdf-a4.js",
  "./pdf-redact.js",
  "./pdf-editor.js",
  "./pdf-compare.js",
  "./pdf-text.js",
  "./pdf-sign.js",
  "./pdf-cert-sign.js",,
  "./pdf-ocr.js",
  "./ui-thumbs.js",
  "./ui-rotate.js",
  "./ui-redact.js",
  "./ui-editor.js",
  "./ui-compare.js",
  "./ui-text.js",
  "./ui-sign.js",
  "./tool-runner.js",
  "./app.js",
  "./panels/optimize.html",
  "./panels/merge.html",
  "./panels/extract.html",
  "./panels/split.html",
  "./panels/splitsize.html",
  "./panels/img2pdf.html",
  "./panels/pdf2img.html",
  "./panels/a4.html",
  "./panels/rotate.html",
  "./panels/stamp.html",
  "./panels/redact.html",
  "./panels/editor.html",
  "./panels/compare.html",
  "./panels/extracttext.html",
  "./panels/sign.html",
  "./panels/validate.html",
  "./panels/ocr.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        ASSETS_TO_CACHE.map((url) => cache.add(url).catch(() => null))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});
