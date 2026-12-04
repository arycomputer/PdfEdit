window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfPages = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  async function generateThumbnails(file) {
    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada. Verifique a pasta lib.");

    const ab = await readFileAsArrayBuffer(file);
    const pdf = await pdfjs.getDocument({ data: ab }).promise;
    const thumbs = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 0.35 });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: ctx, viewport }).promise;
      thumbs.push({
        originalIndex: i - 1,
        pageNumber: i,
        canvas,
        excluded: false
      });
    }
    return thumbs;
  }

  async function rebuildPdfFromPageOrder(file, keptOriginalIndices, { stripMeta, customName }, onProgress) {
    if (!keptOriginalIndices || keptOriginalIndices.length === 0) {
      throw new Error("Todas as páginas foram marcadas para exclusão. Mantenha pelo menos uma.");
    }
    if (onProgress) onProgress("Gerando PDF reorganizado...");

    const ab = await readFileAsArrayBuffer(file);
    const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
    const outDoc = await PDFLib.PDFDocument.create();

    const copied = await outDoc.copyPages(srcDoc, keptOriginalIndices);
    copied.forEach((p) => outDoc.addPage(p));

    applyMetadataCleanup(outDoc, stripMeta);

    const bytes = await outDoc.save({ useObjectStreams: true });
    const filename = resolveFilename(
      customName,
      file.name.replace(/\.pdf$/i, "_organizado.pdf"),
      "pdf"
    );
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return {
    generateThumbnails,
    rebuildPdfFromPageOrder
  };
})();

window.PdfPages = window.SuitePDF.PdfPages;
