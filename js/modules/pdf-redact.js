window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfRedact = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  async function applyRedactions(file, { redactionsMap, stripMeta, customName }, onProgress) {
    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

    const ab = await readFileAsArrayBuffer(file);
    const pdf = await pdfjs.getDocument({ data: ab }).promise;
    const newPdf = await PDFLib.PDFDocument.create();

    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress(`Aplicando tarjas (página ${i}/${pdf.numPages})...`);
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 }); // ~150 DPI alta nitidez
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: ctx, viewport }).promise;

      // Desenha os retângulos pretos usando coordenadas normalizadas (0..1)
      const boxes = redactionsMap[i] || [];
      ctx.fillStyle = "#000000";
      for (const b of boxes) {
        ctx.fillRect(
          b.x * canvas.width,
          b.y * canvas.height,
          b.w * canvas.width,
          b.h * canvas.height
        );
      }

      const imgDataUrl = canvas.toDataURL("image/jpeg", 0.88);
      const jpgImage = await newPdf.embedJpg(imgDataUrl);
      const origViewport = page.getViewport({ scale: 1.0 });
      const newPage = newPdf.addPage([origViewport.width, origViewport.height]);
      newPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height
      });
    }

    applyMetadataCleanup(newPdf, stripMeta);
    const bytes = await newPdf.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_tarjado_LGPD.pdf"), "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return { applyRedactions };
})();

window.PdfRedact = window.SuitePDF.PdfRedact;
