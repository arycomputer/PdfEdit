window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfA4 = (() => {
  const {
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  const A4_W = 595.28;
  const A4_H = 841.89;

  async function normalizeToA4(file, { orientationMode, margin, stripMeta, customName }, onProgress) {
    if (onProgress) onProgress("Carregando documento...");
    const ab = await readFileAsArrayBuffer(file);
    const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
    const outDoc = await PDFLib.PDFDocument.create();

    const total = srcDoc.getPageCount();
    const embeddedPages = await outDoc.embedPages(srcDoc.getPages());

    for (let i = 0; i < total; i++) {
      if (onProgress) onProgress(`Padronizando página (${i + 1}/${total})...`);
      const embPage = embeddedPages[i];
      const { width: origW, height: origH } = embPage;

      let targetW = A4_W;
      let targetH = A4_H;

      if (orientationMode === "landscape") {
        targetW = A4_H;
        targetH = A4_W;
      } else if (orientationMode === "auto" && origW > origH) {
        targetW = A4_H;
        targetH = A4_W;
      }

      const page = outDoc.addPage([targetW, targetH]);
      const availW = targetW - margin * 2;
      const availH = targetH - margin * 2;

      const scale = Math.min(availW / origW, availH / origH);
      const drawW = origW * scale;
      const drawH = origH * scale;
      const x = (targetW - drawW) / 2;
      const y = (targetH - drawH) / 2;

      page.drawPage(embPage, { x, y, width: drawW, height: drawH });
    }

    applyMetadataCleanup(outDoc, stripMeta);
    const bytes = await outDoc.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_A4.pdf"), "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return { normalizeToA4 };
})();

window.PdfA4 = window.SuitePDF.PdfA4;
