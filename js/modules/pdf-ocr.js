// // window.SuitePDF = window.SuitePDF || {};

// // window.SuitePDF.PdfOcr = (() => {
// //   const {
// //     getPdfJs,
// //     readFileAsArrayBuffer,
// //     resolveFilename,
// //     triggerDownload,
// //     applyMetadataCleanup
// //   } = window.SuitePDF.PdfUtils || window.PdfUtils;

// //   function getBaseOcrUrl() {
// //     return new URL("libs/ocr/", window.location.href).href;
// //   }

// //   // =========================================================================
// //   // MOTOR 1: TESSERACT.JS v6 (SIMD + Geração Nativa de PDF)
// //   // =========================================================================
// //   async function runTesseract(file, { lang, mode, includePageMarkers, stripMeta, customName }, onProgress) {
// //     if (!window.Tesseract) {
// //       throw new Error("Tesseract.js v6 não encontrado em libs/ocr/tesseract.min.js.");
// //     }

// //     const base = getBaseOcrUrl();
// //     if (onProgress) await onProgress("Iniciando Tesseract.js v6 (SIMD)...");

// //     const worker = await Tesseract.createWorker(lang, 1, {
// //       workerPath: base + "worker.min.js",
// //       corePath: base + "tesseract-core-simd.wasm.js",
// //       langPath: base.replace(/\/$/, ""),
// //       gzip: true,
// //       logger: (m) => {
// //         if (onProgress && m.status === "recognizing text") {
// //           onProgress(`Tesseract v6: ${Math.round((m.progress || 0) * 100)}%`);
// //         }
// //       }
// //     });

// //     try {
// //       const pdfjs = getPdfJs();
// //       const ab = await readFileAsArrayBuffer(file);
// //       const pdf = await pdfjs.getDocument({ data: ab }).promise;

// //       if (mode === "text") {
// //         let fullText = "";
// //         for (let i = 1; i <= pdf.numPages; i++) {
// //           if (onProgress) await onProgress(`Tesseract: lendo página ${i}/${pdf.numPages}...`);
// //           const canvas = await renderPageToCanvas(pdf, i, 2.0);
// //           const { data } = await worker.recognize(canvas);
// //           const txt = (data.text || "").trim();
// //           fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
// //         }
// //         return formatTextResult(fullText, pdf.numPages);
// //       }

// //       // Modo PDF Pesquisável (usa geração nativa { pdf: true } do Tesseract v6 e une as páginas)
// //       const mergedDoc = await PDFLib.PDFDocument.create();
// //       for (let i = 1; i <= pdf.numPages; i++) {
// //         if (onProgress) await onProgress(`Gerando camada pesquisável (${i}/${pdf.numPages})...`);
// //         const canvas = await renderPageToCanvas(pdf, i, 2.0);
// //         const res = await worker.recognize(canvas, {}, { pdf: true });
// //         const pagePdfDoc = await PDFLib.PDFDocument.load(new Uint8Array(res.data.pdf));
// //         const [copied] = await mergedDoc.copyPages(pagePdfDoc, [0]);
// //         mergedDoc.addPage(copied);
// //       }

// //       applyMetadataCleanup(mergedDoc, stripMeta);
// //       const bytes = await mergedDoc.save({ useObjectStreams: true });
// //       const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Tesseract.pdf"), "pdf");
// //       triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
// //       return bytes.byteLength;
// //     } finally {
// //       await worker.terminate();
// //     }
// //   }

// //   // =========================================================================
// //   // MOTOR 2: SCRIBE.JS (Especializado em PDFs e Documentos)
// //   // =========================================================================
// //   async function runScribe(file, { lang, mode, includePageMarkers, customName }, onProgress) {
// //     const scribe = window.scribe || window.Scribe;
// //     if (!scribe) {
// //       throw new Error("Scribe.js não encontrado. Adicione libs/ocr/scribe.js ao index.html.");
// //     }

// //     if (onProgress) await onProgress("Iniciando Scribe.js...");
// //     await scribe.init({ pdf: true, ocr: true });
// //     await scribe.importFiles([file]);
// //     await scribe.recognize({
// //       langs: [lang],
// //       progressHandler: (p) => {
// //         if (onProgress && typeof p?.progress === "number") {
// //           onProgress(`Scribe.js: ${Math.round(p.progress * 100)}%`);
// //         }
// //       }
// //     });

// //     if (mode === "text") {
// //       const text = await scribe.exportData("txt");
// //       await scribe.terminate();
// //       return formatTextResult(text, 1);
// //     }

// //     if (onProgress) await onProgress("Exportando PDF pesquisável via Scribe.js...");
// //     const pdfArrayBuffer = await scribe.exportData("pdf");
// //     await scribe.terminate();

// //     const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Scribe.pdf"), "pdf");
// //     triggerDownload(new Blob([pdfArrayBuffer], { type: "application/pdf" }), filename);
// //     return pdfArrayBuffer.byteLength;
// //   }

// //   // =========================================================================
// //   // MOTOR 3: PADDLEOCR VIA ONNX RUNTIME WEB (Fotos, Tabelas e Carimbos)
// //   // =========================================================================
// //   async function runPaddleOcr(file, { mode, includePageMarkers, stripMeta, customName }, onProgress) {

// //     const OcrLib = window.Ocr || window.PaddleOCR || window.paddlejs?.ocr;
// //     const ocrInstance = await OcrLib.create({
// //       models: {
// //         detectionPath: base + "paddle_models/det.onnx",
// //         recognitionPath: base + "paddle_models/rec.onnx",
// //         dictionaryPath: base + "paddle_models/dict.txt"
// //       }
// //     });
// //     // E para ler cada página:
// //     const lines = await ocrInstance.detect(canvas);

// //     const paddle = window.PaddleOCR || window.paddlejs?.ocr;
// //     if (!paddle) {
// //       throw new Error("PaddleOCR ONNX não encontrado. Adicione libs/ocr/paddle-ocr.min.js ao index.html.");
// //     }

// //     const base = getBaseOcrUrl();
// //     if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");
// //     if (paddle.init) {
// //       await paddle.init({ modelPath: base + "paddle_models/" });
// //     }

// //     const pdfjs = getPdfJs();
// //     const ab = await readFileAsArrayBuffer(file);
// //     const pdf = await pdfjs.getDocument({ data: ab }).promise;

// //     if (mode === "text") {
// //       let fullText = "";
// //       for (let i = 1; i <= pdf.numPages; i++) {
// //         if (onProgress) await onProgress(`PaddleOCR: analisando página ${i}/${pdf.numPages}...`);
// //         const canvas = await renderPageToCanvas(pdf, i, 2.0);
// //         const res = await paddle.recognize(canvas);
// //         const lines = Array.isArray(res?.text) ? res.text : (res || []).map((r) => r.text || "");
// //         const txt = lines.join("\n").trim();
// //         fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
// //       }
// //       return formatTextResult(fullText, pdf.numPages);
// //     }

// //     // Constrói PDF pesquisável sobrepondo camada invisível nas coordenadas detectadas pelo PaddleOCR
// //     const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
// //     const font = await srcDoc.embedFont(PDFLib.StandardFonts.Helvetica);
// //     const pages = srcDoc.getPages();

// //     for (let i = 1; i <= pdf.numPages; i++) {
// //       if (onProgress) await onProgress(`PaddleOCR: gerando camada pesquisável (${i}/${pdf.numPages})...`);
// //       const canvas = await renderPageToCanvas(pdf, i, 2.0);
// //       const res = await paddle.recognize(canvas);
// //       const detections = Array.isArray(res) ? res : res?.lines || [];

// //       const pdfPage = pages[i - 1];
// //       const { width: pdfW, height: pdfH } = pdfPage.getSize();
// //       const scaleX = pdfW / canvas.width;
// //       const scaleY = pdfH / canvas.height;

// //       for (const item of detections) {
// //         const clean = (item.text || "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
// //         if (!clean || !item.box) continue;
// //         // item.box = [[x0,y0], [x1,y0], [x1,y1], [x0,y1]]
// //         const x0 = item.box[0][0] * scaleX;
// //         const y1 = pdfH - item.box[2][1] * scaleY;
// //         const boxH = Math.abs(item.box[2][1] - item.box[0][1]) * scaleY;
// //         pdfPage.drawText(clean, {
// //           x: x0,
// //           y: y1,
// //           size: Math.max(5, Math.min(boxH * 0.85, 32)),
// //           font,
// //           opacity: 0
// //         });
// //       }
// //     }

// //     applyMetadataCleanup(srcDoc, stripMeta);
// //     const bytes = await srcDoc.save({ useObjectStreams: true });
// //     const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Paddle.pdf"), "pdf");
// //     triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
// //     return bytes.byteLength;
// //   }

// //   // =========================================================================
// //   // UTILITÁRIOS E ROTEADOR PÚBLICO
// //   // =========================================================================
// //   async function renderPageToCanvas(pdf, pageNum, scale) {
// //     const page = await pdf.getPage(pageNum);
// //     const viewport = page.getViewport({ scale });
// //     const canvas = document.createElement("canvas");
// //     canvas.width = viewport.width;
// //     canvas.height = viewport.height;
// //     await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
// //     return canvas;
// //   }

// //   function formatTextResult(rawText, pageCount) {
// //     const cleaned = (rawText || "").trim();
// //     if (!cleaned) throw new Error("Nenhum texto legível foi detectado nas imagens.");
// //     return {
// //       text: cleaned,
// //       charCount: cleaned.length,
// //       wordCount: cleaned.split(/\s+/).filter(Boolean).length,
// //       pageCount
// //     };
// //   }

// //   async function runOcr(file, options, onProgress) {
// //     const engine = options.engine || document.getElementById("ocrEngineSelect")?.value || "tesseract";
// //     if (engine === "scribe") return runScribe(file, options, onProgress);
// //     if (engine === "paddle") return runPaddleOcr(file, options, onProgress);
// //     return runTesseract(file, options, onProgress);
// //   }

// //   function extractTextViaOcr(file, { includePageMarkers, lang = "por", engine }, onProgress) {
// //     return runOcr(file, { mode: "text", includePageMarkers, lang, engine }, onProgress);
// //   }

// //   function makeSearchablePdf(file, { lang = "por", engine, stripMeta, customName }, onProgress) {
// //     return runOcr(file, { mode: "pdf", lang, engine, stripMeta, customName }, onProgress);
// //   }

// //   return {
// //     extractTextViaOcr,
// //     makeSearchablePdf
// //   };
// // })();

// // window.PdfOcr = window.SuitePDF.PdfOcr;

// window.SuitePDF = window.SuitePDF || {};

// window.SuitePDF.PdfOcr = (() => {
//   const {
//     getPdfJs,
//     readFileAsArrayBuffer,
//     resolveFilename,
//     triggerDownload,
//     applyMetadataCleanup
//   } = window.SuitePDF.PdfUtils || window.PdfUtils;

//   let cachedPaddleInstance = null;

//   function getBaseOcrUrl(sub) {
//     //   return new URL("libs/ocr/", window.location.href).href;
//     // }

//     //   function getOcrSubfolder(sub) {
//     return new URL(`libs/ocr/${sub}/`, window.location.href).href;
//   }

//   // =========================================================================
//   // MOTOR 1: TESSERACT.JS v6 (SIMD + Geração Nativa de PDF)
//   // =========================================================================
//   async function runTesseract(file, { lang, mode, includePageMarkers, stripMeta, customName }, onProgress) {
//     if (!window.Tesseract) {
//       throw new Error("Tesseract.js v6 não encontrado em libs/ocr/tesseract/tesseract.min.js.");
//     }


//     const base = getOcrSubfolder("tesseract");
//     const worker = await Tesseract.createWorker(lang, 1, {
//       workerPath: base + "worker.min.js",
//       corePath: base + "tesseract-core-simd.wasm.js",
//       langPath: base.replace(/\/$/, ""),
//       gzip: true,
//       logger: (m) => {
//         if (onProgress && m.status === "recognizing text") {
//           onProgress(`Tesseract v6: ${Math.round((m.progress || 0) * 100)}%`);
//         }
//       }
//     });



//     // const base = getBaseOcrUrl();
//     // if (onProgress) await onProgress("Iniciando Tesseract.js v6 (SIMD)...");

//     // const worker = await Tesseract.createWorker(lang, 1, {
//     //   workerPath: base + "worker.min.js",
//     //   corePath: base + "tesseract-core-simd.wasm.js",
//     //   langPath: base.replace(/\/$/, ""),
//     //   gzip: true,
//     //   logger: (m) => {
//     //     if (onProgress && m.status === "recognizing text") {
//     //       onProgress(`Tesseract v6: ${Math.round((m.progress || 0) * 100)}%`);
//     //     }
//     //   }
//     // });

//     try {
//       const pdfjs = getPdfJs();
//       const ab = await readFileAsArrayBuffer(file);
//       const pdf = await pdfjs.getDocument({ data: ab }).promise;

//       if (mode === "text") {
//         let fullText = "";
//         for (let i = 1; i <= pdf.numPages; i++) {
//           if (onProgress) await onProgress(`Tesseract: lendo página ${i}/${pdf.numPages}...`);
//           const canvas = await renderPageToCanvas(pdf, i, 2.0);
//           const { data } = await worker.recognize(canvas);
//           const txt = (data.text || "").trim();
//           fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
//         }
//         return formatTextResult(fullText, pdf.numPages);
//       }

//       const mergedDoc = await PDFLib.PDFDocument.create();
//       for (let i = 1; i <= pdf.numPages; i++) {
//         if (onProgress) await onProgress(`Gerando camada pesquisável (${i}/${pdf.numPages})...`);
//         const canvas = await renderPageToCanvas(pdf, i, 2.0);
//         const res = await worker.recognize(canvas, {}, { pdf: true });
//         const pagePdfDoc = await PDFLib.PDFDocument.load(new Uint8Array(res.data.pdf));
//         const [copied] = await mergedDoc.copyPages(pagePdfDoc, [0]);
//         mergedDoc.addPage(copied);
//       }

//       applyMetadataCleanup(mergedDoc, stripMeta);
//       const bytes = await mergedDoc.save({ useObjectStreams: true });
//       const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Tesseract.pdf"), "pdf");
//       triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
//       return bytes.byteLength;
//     } finally {
//       await worker.terminate();
//     }
//   }

//   // =========================================================================
//   // MOTOR 2: SCRIBE.JS (Especializado em PDFs e Documentos)
//   // =========================================================================
//   async function runScribe(file, { lang, mode, customName }, onProgress) {
//     const scribe = window.scribe || window.Scribe;
//     if (!scribe) {
//       throw new Error("Scribe.js não encontrado. Adicione lib/ocr/scribe/scribe.js ao index.html.");
//     }



//     const base = getOcrSubfolder("paddle");
//     if (window.ort) {
//       window.ort.env.wasm.wasmPaths = base;
//       window.ort.env.wasm.numThreads = 1;
//     }

//     if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");
//     cachedPaddleInstance = await OcrLib.create({
//       models: {
//         detectionPath: base + "paddle_models/det.onnx",
//         recognitionPath: base + "paddle_models/rec.onnx",
//         dictionaryPath: base + "paddle_models/dict.txt"
//       }
//     });



//     if (onProgress) await onProgress("Iniciando Scribe.js...");
//     await scribe.init({ pdf: true, ocr: true });
//     await scribe.importFiles([file]);
//     await scribe.recognize({
//       langs: [lang],
//       progressHandler: (p) => {
//         if (onProgress && typeof p?.progress === "number") {
//           onProgress(`Scribe.js: ${Math.round(p.progress * 100)}%`);
//         }
//       }
//     });

//     if (mode === "text") {
//       const text = await scribe.exportData("txt");
//       await scribe.terminate();
//       return formatTextResult(text, 1);
//     }

//     if (onProgress) await onProgress("Exportando PDF pesquisável via Scribe.js...");
//     const pdfArrayBuffer = await scribe.exportData("pdf");
//     await scribe.terminate();

//     const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Scribe.pdf"), "pdf");
//     triggerDownload(new Blob([pdfArrayBuffer], { type: "application/pdf" }), filename);
//     return pdfArrayBuffer.byteLength;
//   }

//   // =========================================================================
//   // MOTOR 3: PADDLEOCR VIA ONNX RUNTIME WEB (@gutenye/ocr-browser)
//   // =========================================================================
//   // async function getPaddleInstance(onProgress) {
//   //   if (cachedPaddleInstance) return cachedPaddleInstance;

//   //   const OcrLib = window.Ocr || window.PaddleOCR || window.paddlejs?.ocr;
//   //   if (!OcrLib || typeof OcrLib.create !== "function") {
//   //     throw new Error("PaddleOCR (@gutenye/ocr-browser) não carregado. Verifique libs/ocr/paddle-ocr.min.js.");
//   //   }

//   //   const base = getBaseOcrUrl();
//   //   if (window.ort) {
//   //     window.ort.env.wasm.wasmPaths = base;
//   //     window.ort.env.wasm.numThreads = 1;
//   //   }

//   //   if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");
//   //   cachedPaddleInstance = await OcrLib.create({
//   //     models: {
//   //       detectionPath: base + "paddle_models/det.onnx",
//   //       recognitionPath: base + "paddle_models/rec.onnx",
//   //       dictionaryPath: base + "paddle_models/dict.txt"
//   //     }
//   //   });

//   //   return cachedPaddleInstance;
//   // }

//   // async function runPaddleOcr(file, { mode, includePageMarkers, stripMeta, customName }, onProgress) {
//   //   const ocrInstance = await getPaddleInstance(onProgress);
//   //   const pdfjs = getPdfJs();
//   //   if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

//   //   const ab = await readFileAsArrayBuffer(file);
//   //   const pdf = await pdfjs.getDocument({ data: ab }).promise;

//   //   if (mode === "text") {
//   //     let fullText = "";
//   //     for (let i = 1; i <= pdf.numPages; i++) {
//   //       if (onProgress) await onProgress(`PaddleOCR: lendo página ${i}/${pdf.numPages}...`);
//   //       const canvas = await renderPageToCanvas(pdf, i, 2.0);
//   //       const detections = await ocrInstance.detect(canvas);
//   //       const lines = (detections || []).map((item) => item.text || "").filter(Boolean);
//   //       const txt = lines.join("\n").trim();
//   //       fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
//   //     }
//   //     return formatTextResult(fullText, pdf.numPages);
//   //   }

//   //   // Modo PDF Pesquisável: injeta camada de texto invisível nas coordenadas exatas do PaddleOCR
//   //   const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
//   //   const font = await srcDoc.embedFont(PDFLib.StandardFonts.Helvetica);
//   //   const pages = srcDoc.getPages();

//   //   for (let i = 1; i <= pdf.numPages; i++) {
//   //     if (onProgress) await onProgress(`PaddleOCR: gerando PDF pesquisável (${i}/${pdf.numPages})...`);
//   //     const canvas = await renderPageToCanvas(pdf, i, 2.0);
//   //     const detections = await ocrInstance.detect(canvas);

//   //     const pdfPage = pages[i - 1];
//   //     const { width: pdfW, height: pdfH } = pdfPage.getSize();
//   //     const scaleX = pdfW / canvas.width;
//   //     const scaleY = pdfH / canvas.height;

//   //     for (const item of detections || []) {
//   //       const clean = (item.text || "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
//   //       const box = item.box; // [[x0,y0], [x1,y0], [x1,y1], [x0,y1]]
//   //       if (!clean || !Array.isArray(box) || box.length < 3) continue;

//   //       const x0 = box[0][0] * scaleX;
//   //       const y1 = pdfH - box[2][1] * scaleY;
//   //       const boxH = Math.abs(box[2][1] - box[0][1]) * scaleY;

//   //       pdfPage.drawText(clean, {
//   //         x: x0,
//   //         y: y1,
//   //         size: Math.max(5, Math.min(boxH * 0.85, 32)),
//   //         font,
//   //         opacity: 0
//   //       });
//   //     }
//   //   }

//   //   applyMetadataCleanup(srcDoc, stripMeta);
//   //   const bytes = await srcDoc.save({ useObjectStreams: true });
//   //   const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Paddle.pdf"), "pdf");
//   //   triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
//   //   return bytes.byteLength;
//   // }
//   // =========================================================================
//   // MOTOR 3: PADDLEOCR VIA ONNX RUNTIME WEB (@gutenye/ocr-browser)
//   // =========================================================================
//   async function getPaddleInstance(onProgress) {
//     if (cachedPaddleInstance) return cachedPaddleInstance;

//     const OcrLib = window.Ocr || window.PaddleOCR || window.paddlejs?.ocr;
//     if (!OcrLib || typeof OcrLib.create !== "function") {
//       throw new Error("PaddleOCR (@gutenye/ocr-browser) não carregado. Verifique libs/ocr/paddle/paddle-ocr.min.js.");
//     }

//     const base = getOcrSubfolder("paddle");
//     if (window.ort) {
//       window.ort.env.wasm.wasmPaths = base;
//       window.ort.env.wasm.numThreads = 1;
//     }

//     if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");
//     cachedPaddleInstance = await OcrLib.create({
//       models: {
//         detectionPath: base + "paddle_models/det.onnx",
//         recognitionPath: base + "paddle_models/rec.onnx",
//         dictionaryPath: base + "paddle_models/dict.txt"
//       }
//     });

//     return cachedPaddleInstance;
//   }

//   async function runPaddleOcr(file, { mode, includePageMarkers, stripMeta, customName }, onProgress) {
//     const ocrInstance = await getPaddleInstance(onProgress);
//     const pdfjs = getPdfJs();
//     if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

//     const ab = await readFileAsArrayBuffer(file);
//     const pdf = await pdfjs.getDocument({ data: ab }).promise;

//     if (mode === "text") {
//       let fullText = "";
//       for (let i = 1; i <= pdf.numPages; i++) {
//         if (onProgress) await onProgress(`PaddleOCR: lendo página ${i}/${pdf.numPages}...`);
//         const canvas = await renderPageToCanvas(pdf, i, 2.0);
//         const detections = await ocrInstance.detect(canvas);
//         const lines = (detections || []).map((item) => item.text || "").filter(Boolean);
//         const txt = lines.join("\n").trim();
//         fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
//       }
//       return formatTextResult(fullText, pdf.numPages);
//     }

//     // Modo PDF Pesquisável: injeta camada de texto invisível nas coordenadas exatas do PaddleOCR
//     const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
//     const font = await srcDoc.embedFont(PDFLib.StandardFonts.Helvetica);
//     const pages = srcDoc.getPages();

//     for (let i = 1; i <= pdf.numPages; i++) {
//       if (onProgress) await onProgress(`PaddleOCR: gerando PDF pesquisável (${i}/${pdf.numPages})...`);
//       const canvas = await renderPageToCanvas(pdf, i, 2.0);
//       const detections = await ocrInstance.detect(canvas);

//       const pdfPage = pages[i - 1];
//       const { width: pdfW, height: pdfH } = pdfPage.getSize();
//       const scaleX = pdfW / canvas.width;
//       const scaleY = pdfH / canvas.height;

//       for (const item of detections || []) {
//         const clean = (item.text || "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
//         const box = item.box; // [[x0,y0], [x1,y0], [x1,y1], [x0,y1]]
//         if (!clean || !Array.isArray(box) || box.length < 3) continue;

//         const x0 = box[0][0] * scaleX;
//         const y1 = pdfH - box[2][1] * scaleY;
//         const boxH = Math.abs(box[2][1] - box[0][1]) * scaleY;

//         pdfPage.drawText(clean, {
//           x: x0,
//           y: y1,
//           size: Math.max(5, Math.min(boxH * 0.85, 32)),
//           font,
//           opacity: 0
//         });
//       }
//     }

//     applyMetadataCleanup(srcDoc, stripMeta);
//     const bytes = await srcDoc.save({ useObjectStreams: true });
//     const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Paddle.pdf"), "pdf");
//     triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
//     return bytes.byteLength;
//   }

//   // =========================================================================
//   // UTILITÁRIOS E ROTEADOR PÚBLICO
//   // =========================================================================
//   async function renderPageToCanvas(pdf, pageNum, scale) {
//     const page = await pdf.getPage(pageNum);
//     const viewport = page.getViewport({ scale });
//     const canvas = document.createElement("canvas");
//     canvas.width = viewport.width;
//     canvas.height = viewport.height;
//     await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
//     return canvas;
//   }

//   function formatTextResult(rawText, pageCount) {
//     const cleaned = (rawText || "").trim();
//     if (!cleaned) throw new Error("Nenhum texto legível foi detectado nas imagens.");
//     return {
//       text: cleaned,
//       charCount: cleaned.length,
//       wordCount: cleaned.split(/\s+/).filter(Boolean).length,
//       pageCount
//     };
//   }

//   async function runOcr(file, options, onProgress) {
//     const engine = options.engine || document.getElementById("ocrEngineSelect")?.value || "tesseract";
//     if (engine === "scribe") return runScribe(file, options, onProgress);
//     if (engine === "paddle") return runPaddleOcr(file, options, onProgress);
//     return runTesseract(file, options, onProgress);
//   }

//   function extractTextViaOcr(file, { includePageMarkers, lang = "por", engine }, onProgress) {
//     return runOcr(file, { mode: "text", includePageMarkers, lang, engine }, onProgress);
//   }

//   function makeSearchablePdf(file, { lang = "por", engine, stripMeta, customName }, onProgress) {
//     return runOcr(file, { mode: "pdf", lang, engine, stripMeta, customName }, onProgress);
//   }

//   return {
//     extractTextViaOcr,
//     makeSearchablePdf
//   };
// })();

window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfOcr = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  let cachedPaddleInstance = null;

  function getOcrSubfolder(sub) {
    return new URL(`lib/ocr/${sub}/`, window.location.href).href;
  }

  // =========================================================================
  // MOTOR 1: TESSERACT.JS v6 (SIMD + Geração Nativa de PDF)
  // =========================================================================
  // async function runTesseract(file, { lang, mode, includePageMarkers, stripMeta, customName }, onProgress) {
  //   if (!window.Tesseract) {
  //     throw new Error("Tesseract.js v6 não encontrado em libs/ocr/tesseract/tesseract.min.js.");
  //   }

  //   const base = getOcrSubfolder("tesseract");
  //   if (onProgress) await onProgress("Iniciando Tesseract.js v6 (SIMD)...");

  //   const worker = await Tesseract.createWorker(lang, 1, {
  //     workerPath: base + "worker.min.js",
  //     corePath: base + "tesseract-core-simd.wasm.js",
  //     langPath: base.replace(/\/$/, ""),
  //     gzip: true,
  //     logger: (m) => {
  //       if (onProgress && m.status === "recognizing text") {
  //         onProgress(`Tesseract v6: ${Math.round((m.progress || 0) * 100)}%`);
  //       }
  //     }
  //   });

  //   try {
  //     const pdfjs = getPdfJs();
  //     const ab = await readFileAsArrayBuffer(file);
  //     const pdf = await pdfjs.getDocument({ data: ab }).promise;

  //     if (mode === "text") {
  //       let fullText = "";
  //       for (let i = 1; i <= pdf.numPages; i++) {
  //         if (onProgress) await onProgress(`Tesseract: lendo página ${i}/${pdf.numPages}...`);
  //         const canvas = await renderPageToCanvas(pdf, i, 2.0);
  //         const { data } = await worker.recognize(canvas);
  //         const txt = (data.text || "").trim();
  //         fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
  //       }
  //       return formatTextResult(fullText, pdf.numPages);
  //     }

  //     const mergedDoc = await PDFLib.PDFDocument.create();
  //     for (let i = 1; i <= pdf.numPages; i++) {
  //       if (onProgress) await onProgress(`Gerando camada pesquisável (${i}/${pdf.numPages})...`);
  //       const canvas = await renderPageToCanvas(pdf, i, 2.0);
  //       const res = await worker.recognize(canvas, {}, { pdf: true });
  //       const pagePdfDoc = await PDFLib.PDFDocument.load(new Uint8Array(res.data.pdf));
  //       const [copied] = await mergedDoc.copyPages(pagePdfDoc, [0]);
  //       mergedDoc.addPage(copied);
  //     }

  //     applyMetadataCleanup(mergedDoc, stripMeta);
  //     const bytes = await mergedDoc.save({ useObjectStreams: true });
  //     const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Tesseract.pdf"), "pdf");
  //     triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
  //     return bytes.byteLength;
  //   } finally {
  //     await worker.terminate();
  //   }
  // }

  async function runTesseract(file, { lang, mode, includePageMarkers, stripMeta, customName }, onProgress) {
    if (!window.Tesseract) {
      throw new Error("Tesseract.js não encontrado em lib/ocr/tesseract/tesseract.min.js.");
    }

    const base = getOcrSubfolder("tesseract");
    if (onProgress) await onProgress("Iniciando Tesseract.js...");

    const workerPromise = Tesseract.createWorker(lang, 1, {
      workerPath: base + "worker.min.js",
      corePath: base,
      langPath: base.replace(/\/$/, ""),
      workerBlobURL: false,
      gzip: false,
      logger: (m) => {
        if (onProgress && m.status) {
          const pct = m.progress ? ` (${Math.round(m.progress * 100)}%)` : "";
          onProgress(`Tesseract: ${m.status}${pct}`);
        }
      },
      errorHandler: (err) => {
        console.error("Erro interno Tesseract Worker:", err);
      }
    });

    // Evita travamento infinito caso algum arquivo da pasta libs/ocr/tesseract/ esteja faltando
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Tempo esgotado ao iniciar o Tesseract. Verifique no Console (F12) se worker.min.js, tesseract-core*.wasm.js e por.traineddata.gz estão em libs/ocr/tesseract/.")),
        15000
      )
    );

    const worker = await Promise.race([workerPromise, timeoutPromise]);

    try {
      const pdfjs = getPdfJs();
      const ab = await readFileAsArrayBuffer(file);
      const pdf = await pdfjs.getDocument({ data: ab }).promise;

      if (mode === "text") {
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          if (onProgress) await onProgress(`Tesseract: lendo página ${i}/${pdf.numPages}...`);
          const canvas = await renderPageToCanvas(pdf, i, 2.0);
          const { data } = await worker.recognize(canvas);
          const txt = (data.text || "").trim();
          fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
        }
        return formatTextResult(fullText, pdf.numPages);
      }

      const mergedDoc = await PDFLib.PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i++) {
        if (onProgress) await onProgress(`Gerando camada pesquisável (${i}/${pdf.numPages})...`);
        const canvas = await renderPageToCanvas(pdf, i, 2.0);
        const res = await worker.recognize(canvas, {}, { pdf: true });
        const pagePdfDoc = await PDFLib.PDFDocument.load(new Uint8Array(res.data.pdf));
        const [copied] = await mergedDoc.copyPages(pagePdfDoc, [0]);
        mergedDoc.addPage(copied);
      }

      applyMetadataCleanup(mergedDoc, stripMeta);
      const bytes = await mergedDoc.save({ useObjectStreams: true });
      const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Tesseract.pdf"), "pdf");
      triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
      return bytes.byteLength;
    } finally {
      await worker.terminate();
    }
  }

  // =========================================================================
  // MOTOR 2: SCRIBE.JS (Especializado em PDFs e Documentos)
  // =========================================================================
  async function runScribe(file, { lang, mode, customName }, onProgress) {
    const scribe = window.scribe || window.Scribe;
    if (!scribe) {
      throw new Error("Scribe.js não encontrado. Adicione lib/ocr/scribe/scribe.js ao index.html.");
    }

    if (onProgress) await onProgress("Iniciando Scribe.js...");
    await scribe.init({ pdf: true, ocr: true });
    await scribe.importFiles([file]);
    await scribe.recognize({
      langs: [lang],
      progressHandler: (p) => {
        if (onProgress && typeof p?.progress === "number") {
          onProgress(`Scribe.js: ${Math.round(p.progress * 100)}%`);
        }
      }
    });

    if (mode === "text") {
      const text = await scribe.exportData("txt");
      await scribe.terminate();
      return formatTextResult(text, 1);
    }

    if (onProgress) await onProgress("Exportando PDF pesquisável via Scribe.js...");
    const pdfArrayBuffer = await scribe.exportData("pdf");
    await scribe.terminate();

    const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Scribe.pdf"), "pdf");
    triggerDownload(new Blob([pdfArrayBuffer], { type: "application/pdf" }), filename);
    return pdfArrayBuffer.byteLength;
  }

  // =========================================================================
  // MOTOR 3: PADDLEOCR VIA ONNX RUNTIME WEB (@gutenye/ocr-browser)
  // =========================================================================
  //   async function getPaddleInstance(onProgress) {
  //   if (cachedPaddleInstance) return cachedPaddleInstance;

  //   const rawLib = window.Ocr || window.PaddleOCR || window.paddlejs?.ocr;
  //   const OcrLib = rawLib?.default || rawLib;

  //   if (!OcrLib || typeof OcrLib.create !== "function") {
  //     throw new Error(
  //       "PaddleOCR não carregado. Verifique se lib/ocr/paddle/paddle-ocr.min.js está no index.html."
  //     );
  //   }

  //   const base = getOcrSubfolder("paddle");
  //   if (window.ort) {
  //     window.ort.env.wasm.wasmPaths = base;
  //     window.ort.env.wasm.numThreads = 1;
  //   }

  //   if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");
  //   cachedPaddleInstance = await OcrLib.create({
  //     models: {
  //       detectionPath: base + "paddle_models/det.onnx",
  //       recognitionPath: base + "paddle_models/rec.onnx",
  //       dictionaryPath: base + "paddle_models/dict.txt"
  //     }
  //   });

  //   return cachedPaddleInstance;
  // }

  // // async function getPaddleInstance(onProgress) {
  // //   if (cachedPaddleInstance) return cachedPaddleInstance;

  // //   const OcrLib = window.Ocr || window.PaddleOCR || window.paddlejs?.ocr;
  // //   if (!OcrLib || typeof OcrLib.create !== "function") {
  // //     throw new Error("PaddleOCR (@gutenye/ocr-browser) não carregado. Verifique lib/ocr/paddle/paddle-ocr.min.js.");
  // //   }

  // //   const base = getOcrSubfolder("paddle");
  // //   if (window.ort) {
  // //     window.ort.env.wasm.wasmPaths = base;
  // //     window.ort.env.wasm.numThreads = 1;
  // //   }

  // //   if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");
  // //   cachedPaddleInstance = await OcrLib.create({
  // //     models: {
  // //       detectionPath: base + "paddle_models/det.onnx",
  // //       recognitionPath: base + "paddle_models/rec.onnx",
  // //       dictionaryPath: base + "paddle_models/dict.txt"
  // //     }
  // //   });

  // //   return cachedPaddleInstance;
  // // }

  // async function runPaddleOcr(file, { mode, includePageMarkers, stripMeta, customName }, onProgress) {
  //   const ocrInstance = await getPaddleInstance(onProgress);
  //   const pdfjs = getPdfJs();
  //   if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

  //   const ab = await readFileAsArrayBuffer(file);
  //   const pdf = await pdfjs.getDocument({ data: ab }).promise;

  //   if (mode === "text") {
  //     let fullText = "";
  //     for (let i = 1; i <= pdf.numPages; i++) {
  //       if (onProgress) await onProgress(`PaddleOCR: lendo página ${i}/${pdf.numPages}...`);
  //       const canvas = await renderPageToCanvas(pdf, i, 2.0);
  //       const detections = await ocrInstance.detect(canvas);
  //       const lines = (detections || []).map((item) => item.text || "").filter(Boolean);
  //       const txt = lines.join("\n").trim();
  //       fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
  //     }
  //     return formatTextResult(fullText, pdf.numPages);
  //   }

  //   // Modo PDF Pesquisável: injeta camada de texto invisível nas coordenadas exatas do PaddleOCR
  //   const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
  //   const font = await srcDoc.embedFont(PDFLib.StandardFonts.Helvetica);
  //   const pages = srcDoc.getPages();

  //   for (let i = 1; i <= pdf.numPages; i++) {
  //     if (onProgress) await onProgress(`PaddleOCR: gerando PDF pesquisável (${i}/${pdf.numPages})...`);
  //     const canvas = await renderPageToCanvas(pdf, i, 2.0);
  //     const detections = await ocrInstance.detect(canvas);

  //     const pdfPage = pages[i - 1];
  //     const { width: pdfW, height: pdfH } = pdfPage.getSize();
  //     const scaleX = pdfW / canvas.width;
  //     const scaleY = pdfH / canvas.height;

  //     for (const item of detections || []) {
  //       const clean = (item.text || "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
  //       const box = item.box; // [[x0,y0], [x1,y0], [x1,y1], [x0,y1]]
  //       if (!clean || !Array.isArray(box) || box.length < 3) continue;

  //       const x0 = box[0][0] * scaleX;
  //       const y1 = pdfH - box[2][1] * scaleY;
  //       const boxH = Math.abs(box[2][1] - box[0][1]) * scaleY;

  //       pdfPage.drawText(clean, {
  //         x: x0,
  //         y: y1,
  //         size: Math.max(5, Math.min(boxH * 0.85, 32)),
  //         font,
  //         opacity: 0
  //       });
  //     }
  //   }

  //   applyMetadataCleanup(srcDoc, stripMeta);
  //   const bytes = await srcDoc.save({ useObjectStreams: true });
  //   const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Paddle.pdf"), "pdf");
  //   triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
  //   return bytes.byteLength;
  // }
  // =========================================================================
  // MOTOR 3: PADDLEOCR VIA ONNX RUNTIME WEB (@paddleocr/paddleocr-js)
  // =========================================================================
  // async function getPaddleInstance(onProgress) {
  //   if (cachedPaddleInstance) return cachedPaddleInstance;

  //   const mod = window.PaddleOcrModule || window.PaddleOCR || window.Ocr;
  //   if (!mod) {
  //     throw new Error(
  //       "Módulo @paddleocr/paddleocr-js não carregou. Verifique no Console (F12) se lib/ocr/paddle/index.min.js existe."
  //     );
  //   }

  //   const base = getOcrSubfolder("paddle");
  //   if (window.ort) {
  //     window.ort.env.wasm.wasmPaths = base;
  //     window.ort.env.wasm.numThreads = 1;
  //   }

  //   const modelConfig = {
  //     detModelPath: base + "paddle_models/det.onnx",
  //     recModelPath: base + "paddle_models/rec.onnx",
  //     dictPath: base + "paddle_models/dict.txt",
  //     models: {
  //       detectionPath: base + "paddle_models/det.onnx",
  //       recognitionPath: base + "paddle_models/rec.onnx",
  //       dictionaryPath: base + "paddle_models/dict.txt"
  //     }
  //   };

  //   if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");

  //   // Tenta inicializar conforme o padrão exportado pelo pacote
  //   const Target = mod.PaddleOCR || mod.Ocr || mod.default || mod;

  //   if (typeof Target?.create === "function") {
  //     cachedPaddleInstance = await Target.create(modelConfig);
  //   } else if (typeof Target === "function") {
  //     try {
  //       cachedPaddleInstance = new Target(modelConfig);
  //       if (typeof cachedPaddleInstance.init === "function") {
  //         await cachedPaddleInstance.init(modelConfig);
  //       }
  //     } catch {
  //       cachedPaddleInstance = await Target(modelConfig);
  //     }
  //   } else if (typeof Target?.init === "function") {
  //     await Target.init(modelConfig);
  //     cachedPaddleInstance = Target;
  //   } else {
  //     throw new Error(`Formato não reconhecido. Chaves exportadas: [${Object.keys(mod).join(", ")}]`);
  //   }

  //   return cachedPaddleInstance;
  // }
async function getPaddleInstance(onProgress) {
    if (cachedPaddleInstance) return cachedPaddleInstance;

    const mod = window.PaddleOcrModule || window.PaddleOCR || window.Ocr;
    if (!mod) {
      throw new Error(
        "Módulo @paddleocr/paddleocr-js não carregou. Verifique no Console (F12) se lib/ocr/paddle/index.min.js existe."
      );
    }

    const base = getOcrSubfolder("paddle");
    if (window.ort) {
      window.ort.env.wasm.wasmPaths = base + "onnxruntime-web/dist/" ;
      window.ort.env.wasm.numThreads = 1;
    }

    const modelConfig = {
      ort: window.ort,
      detModelPath: base + "paddle_models/det.onnx",
      recModelPath: base + "paddle_models/rec.onnx",
      dictPath: base + "paddle_models/dict.txt",
      detPath: base + "paddle_models/det.onnx",
      recPath: base + "paddle_models/rec.onnx",
      models: {
        
        detectionPath: base + "paddle_models/det.onnx",
        recognitionPath: base + "paddle_models/rec.onnx",
        dictionaryPath: base + "paddle_models/dict.txt"
      }
    };

    if (onProgress) await onProgress("Carregando modelos neurais PaddleOCR (ONNX)...");

    const Target = mod.PaddleOCR || mod.Ocr || mod.default || mod;

    if (typeof Target?.create === "function") {
      cachedPaddleInstance = await Target.create(modelConfig);
    } else if (typeof Target === "function") {
      // Instancia diretamente com 'new' (sem cair no catch sem 'new')
      const instance = new Target(modelConfig);
      if (typeof instance.init === "function") {
        await instance.init(modelConfig);
      } else if (typeof instance.load === "function") {
        await instance.load(modelConfig);
      }
      cachedPaddleInstance = instance;
    } else if (typeof Target?.init === "function") {
      await Target.init(modelConfig);
      cachedPaddleInstance = Target;
    } else {
      throw new Error(`Formato não reconhecido. Chaves exportadas: [${Object.keys(mod).join(", ")}]`);
    }

    return cachedPaddleInstance;
  }
  async function detectWithPaddle(instance, canvas) {
    if (typeof instance.detect === "function") return await instance.detect(canvas);
    if (typeof instance.recognize === "function") return await instance.recognize(canvas);
    if (typeof instance.ocr === "function") return await instance.ocr(canvas);
    if (typeof instance.predict === "function") return await instance.predict(canvas);
    if (typeof instance === "function") return await instance(canvas);
    throw new Error(`Método de leitura não encontrado. Métodos disponíveis: [${Object.keys(instance).join(", ")}]`);
  }

  async function runPaddleOcr(file, { mode, includePageMarkers, stripMeta, customName }, onProgress) {
    const ocrInstance = await getPaddleInstance(onProgress);
    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

    const ab = await readFileAsArrayBuffer(file);
    const pdf = await pdfjs.getDocument({ data: ab }).promise;

    if (mode === "text") {
      let fullText = "";
      for (let i = 1; i <= pdf.numPages; i++) {
        if (onProgress) await onProgress(`PaddleOCR: lendo página ${i}/${pdf.numPages}...`);
        const canvas = await renderPageToCanvas(pdf, i, 2.0);
        const rawRes = await detectWithPaddle(ocrInstance, canvas);
        const detections = Array.isArray(rawRes) ? rawRes : rawRes?.results || rawRes?.lines || [];
        const lines = detections.map((item) => (typeof item === "string" ? item : item.text || "")).filter(Boolean);
        const txt = lines.join("\n").trim();
        fullText += includePageMarkers ? `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${txt}\n\n` : `${txt}\n\n`;
      }
      return formatTextResult(fullText, pdf.numPages);
    }

    // Modo PDF Pesquisável
    const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
    const font = await srcDoc.embedFont(PDFLib.StandardFonts.Helvetica);
    const pages = srcDoc.getPages();

    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) await onProgress(`PaddleOCR: gerando PDF pesquisável (${i}/${pdf.numPages})...`);
      const canvas = await renderPageToCanvas(pdf, i, 2.0);
      const rawRes = await detectWithPaddle(ocrInstance, canvas);
      const detections = Array.isArray(rawRes) ? rawRes : rawRes?.results || rawRes?.lines || [];

      const pdfPage = pages[i - 1];
      const { width: pdfW, height: pdfH } = pdfPage.getSize();
      const scaleX = pdfW / canvas.width;
      const scaleY = pdfH / canvas.height;

      for (const item of detections) {
        const clean = (item.text || "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
        const box = item.box || item.points || item.bbox;
        if (!clean || !box) continue;

        const x0 = (Array.isArray(box[0]) ? box[0][0] : box.x0 || 0) * scaleX;
        const y1 = pdfH - (Array.isArray(box[2]) ? box[2][1] : box.y1 || 0) * scaleY;
        const boxH = Math.abs(
          (Array.isArray(box[2]) ? box[2][1] - box[0][1] : (box.y1 || 0) - (box.y0 || 0))
        ) * scaleY;

        pdfPage.drawText(clean, {
          x: x0,
          y: y1,
          size: Math.max(5, Math.min(boxH * 0.85, 32)),
          font,
          opacity: 0
        });
      }
    }

    applyMetadataCleanup(srcDoc, stripMeta);
    const bytes = await srcDoc.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_OCR_Paddle.pdf"), "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  // =========================================================================
  // UTILITÁRIOS E ROTEADOR PÚBLICO
  // =========================================================================
  async function renderPageToCanvas(pdf, pageNum, scale) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    return canvas;
  }

  function formatTextResult(rawText, pageCount) {
    const cleaned = (rawText || "").trim();
    if (!cleaned) throw new Error("Nenhum texto legível foi detectado nas imagens.");
    return {
      text: cleaned,
      charCount: cleaned.length,
      wordCount: cleaned.split(/\s+/).filter(Boolean).length,
      pageCount
    };
  }

  async function runOcr(file, options, onProgress) {
    const engine = options.engine || document.getElementById("ocrEngineSelect")?.value || "tesseract";
    if (engine === "scribe") return runScribe(file, options, onProgress);
    if (engine === "paddle") return runPaddleOcr(file, options, onProgress);
    return runTesseract(file, options, onProgress);
  }

  function extractTextViaOcr(file, { includePageMarkers, lang = "por", engine }, onProgress) {
    return runOcr(file, { mode: "text", includePageMarkers, lang, engine }, onProgress);
  }

  function makeSearchablePdf(file, { lang = "por", engine, stripMeta, customName }, onProgress) {
    return runOcr(file, { mode: "pdf", lang, engine, stripMeta, customName }, onProgress);
  }

  return {
    extractTextViaOcr,
    makeSearchablePdf
  };
})();
window.PdfOcr = window.SuitePDF.PdfOcr;