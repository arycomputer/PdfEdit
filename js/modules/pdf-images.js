window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfImages = (() => {

  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = PdfUtils;

  // 1. Converter várias imagens (JPG/PNG) em um único PDF
  async function imagesToPdf(imageFiles, { pageSizeMode, margin, stripMeta, customName }, onProgress) {
    const doc = await PDFLib.PDFDocument.create();
    const A4_W = 595.28;
    const A4_H = 841.89;

    for (let i = 0; i < imageFiles.length; i++) {
      if (onProgress) onProgress(`Convertendo imagem (${i + 1}/${imageFiles.length})...`);
      const file = imageFiles[i];
      const ab = await readFileAsArrayBuffer(file);
      const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");

      let img;
      try {
        img = isPng ? await doc.embedPng(ab) : await doc.embedJpg(ab);
      } catch {
        // Fallback: se o arquivo tiver extensão errada, converte via canvas
        const convertedJpg = await convertImageFileToJpegBuffer(file);
        img = await doc.embedJpg(convertedJpg);
      }

      if (pageSizeMode === "fit") {
        const page = doc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      } else {
        // Modo A4 (retrato ou paisagem automático conforme a foto)
        const isLandscape = img.width > img.height;
        const pageW = isLandscape ? A4_H : A4_W;
        const pageH = isLandscape ? A4_W : A4_H;
        const page = doc.addPage([pageW, pageH]);

        const availW = pageW - margin * 2;
        const availH = pageH - margin * 2;
        const scale = Math.min(availW / img.width, availH / img.height, 1);

        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;

        page.drawImage(img, { x, y, width: drawW, height: drawH });
      }
    }

    applyMetadataCleanup(doc, stripMeta);
    const bytes = await doc.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, "imagens_convertidas.pdf", "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  function convertImageFileToJpegBuffer(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error("Falha ao converter imagem."));
          blob.arrayBuffer().then(resolve).catch(reject);
        }, "image/jpeg", 0.9);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Arquivo de imagem inválido."));
      };
      image.src = url;
    });
  }

  // 2. Exportar páginas de um PDF como imagens (PNG ou JPG) em ZIP
  async function pdfToImagesZip(file, { format, dpiScale, customName }, onProgress) {
    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");
    if (!window.JSZip) throw new Error("Biblioteca JSZip não carregada.");

    const ab = await readFileAsArrayBuffer(file);
    const pdf = await pdfjs.getDocument({ data: ab }).promise;
    const zip = new JSZip();
    const baseName = file.name.replace(/\.pdf$/i, "");
    const mime = format === "png" ? "image/png" : "image/jpeg";
    const ext = format === "png" ? "png" : "jpg";
    let totalBytes = 0;

    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress(`Exportando página (${i}/${pdf.numPages})...`);
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: dpiScale });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: ctx, viewport }).promise;

      const blob = await new Promise((res) => canvas.toBlob(res, mime, 0.9));
      const buf = await blob.arrayBuffer();
      totalBytes += buf.byteLength;

      zip.file(`${baseName}_pag_${String(i).padStart(3, "0")}.${ext}`, buf);
    }

    if (onProgress) onProgress("Compactando ZIP...");
    const zipBlob = await zip.generateAsync({ type: "blob" });
    const filename = resolveFilename(customName, `${baseName}_imagens.zip`, "zip");
    triggerDownload(zipBlob, filename);
    return totalBytes;
  }

  return {
    imagesToPdf,
    pdfToImagesZip
  };
})();

window.PdfImages = window.SuitePDF.PdfImages;