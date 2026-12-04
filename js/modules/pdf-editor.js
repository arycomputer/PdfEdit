window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfEditor = (() => {
  const {
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  function hexToRgb(hex) {
    const clean = (hex || "#000000").replace("#", "");
    const num = parseInt(clean, 16);
    return PDFLib.rgb(
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    );
  }

  async function saveEditedPdf(file, { annotationsMap, stripMeta, customName }, onProgress) {
    if (onProgress) onProgress("Aplicando edições no PDF...");
    const ab = await readFileAsArrayBuffer(file);
    const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
    const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    const pages = doc.getPages();

    for (let idx = 0; idx < pages.length; idx++) {
      const page = pages[idx];
      const pageNum = idx + 1;
      const items = annotationsMap[pageNum] || [];
      const { width, height } = page.getSize();

      for (const item of items) {
        const color = hexToRgb(item.color);

        if (item.type === "text") {
          const fontSize = item.fontSize || 14;
          const x = item.x * width;
          const y = height - item.y * height - fontSize;
          page.drawText(item.text, { x, y, size: fontSize, font, color });
        } else if (item.type === "image" && item.dataUrl) {
          const pngBytes = await fetch(item.dataUrl).then((r) => r.arrayBuffer());
          const embeddedImg = await doc.embedPng(pngBytes);
          const x = item.x * width;
          const w = item.w * width;
          const h = item.h * height;
          const y = height - item.y * height - h;
          page.drawImage(embeddedImg, { x, y, width: w, height: h });
        } else if (item.type === "rect" || item.type === "highlight" || item.type === "whiteout") {
          const x = item.x * width;
          const w = item.w * width;
          const h = item.h * height;
          const y = height - item.y * height - h;

          if (item.type === "whiteout") {
            page.drawRectangle({ x, y, width: w, height: h, color: PDFLib.rgb(1, 1, 1) });
          } else if (item.type === "highlight") {
            page.drawRectangle({ x, y, width: w, height: h, color, opacity: 0.35 });
          } else {
            page.drawRectangle({
              x,
              y,
              width: w,
              height: h,
              borderColor: color,
              borderWidth: 2
            });
          }
        } else if (item.type === "draw" && item.points?.length > 1) {
          for (let p = 1; p < item.points.length; p++) {
            const p1 = item.points[p - 1];
            const p2 = item.points[p];
            page.drawLine({
              start: { x: p1.x * width, y: height - p1.y * height },
              end: { x: p2.x * width, y: height - p2.y * height },
              thickness: item.lineWidth || 2,
              color
            });
          }
        }
      }
    }

    applyMetadataCleanup(doc, stripMeta);
    const bytes = await doc.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_editado.pdf"), "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return { saveEditedPdf };
})();

window.PdfEditor = window.SuitePDF.PdfEditor;
