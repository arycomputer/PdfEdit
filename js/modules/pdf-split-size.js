window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfSplitSize = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  const QUALITY_TIERS = [
    { name: "Original", mode: "lossless" },
    { name: "Alta (150 DPI)", mode: "raster", scale: 2.08, quality: 0.85 },
    { name: "Média (120 DPI)", mode: "raster", scale: 1.66, quality: 0.70 },
    { name: "Baixa (96 DPI)", mode: "raster", scale: 1.33, quality: 0.52 },
    { name: "Compacta (72 DPI)", mode: "raster", scale: 1.00, quality: 0.38 }
  ];

  // Divide um PDF em partes menores que maxMB na maior qualidade possível
  async function splitByMaxSize(file, { maxMB, stripMeta, customName }, onProgress) {
    if (!window.JSZip) throw new Error("Biblioteca JSZip não carregada.");
    const maxBytes = maxMB * 1024 * 1024;
    const ab = await readFileAsArrayBuffer(file);
    const baseName = file.name.replace(/\.pdf$/i, "");

    let chosenDoc = null;

    // Testa do maior nível de qualidade para o menor até a média por página caber confortavelmente
    for (const tier of QUALITY_TIERS) {
      if (onProgress) onProgress(`Testando qualidade: ${tier.name}...`);
      const candidateDoc = await buildTierDocument(ab, tier, stripMeta);
      const testBytes = await candidateDoc.save({ useObjectStreams: true });
      const pageCount = candidateDoc.getPageCount();

      // Se o arquivo inteiro já couber no limite, baixa direto sem precisar dividir
      if (testBytes.byteLength <= maxBytes) {
        const outName = resolveFilename(customName, `${baseName}_otimizado.pdf`, "pdf");
        triggerDownload(new Blob([testBytes], { type: "application/pdf" }), outName);
        return testBytes.byteLength;
      }

      // Verifica se uma página média cabe no limite
      if (testBytes.byteLength / pageCount <= maxBytes * 0.92 || tier === QUALITY_TIERS[QUALITY_TIERS.length - 1]) {
        chosenDoc = candidateDoc;
        break;
      }
    }

    // Fatia o documento escolhido em volumes respeitando maxBytes
    const zip = new JSZip();
    const totalPages = chosenDoc.getPageCount();
    let partIndex = 1;
    let currentPart = await PDFLib.PDFDocument.create();
    let totalZipBytes = 0;

    for (let i = 0; i < totalPages; i++) {
      if (onProgress) onProgress(`Fatiando página ${i + 1}/${totalPages} (Parte ${partIndex})...`);
      const [copiedPage] = await currentPart.copyPages(chosenDoc, [i]);
      currentPart.addPage(copiedPage);

      const currentBytes = await currentPart.save({ useObjectStreams: true });

      if (currentBytes.byteLength > maxBytes && currentPart.getPageCount() > 1) {
        // Remove a última página que estourou o limite e salva o volume anterior
        currentPart.removePage(currentPart.getPageCount() - 1);
        applyMetadataCleanup(currentPart, stripMeta);
        const validBytes = await currentPart.save({ useObjectStreams: true });
        totalZipBytes += validBytes.byteLength;

        zip.file(`${baseName}_parte_${String(partIndex).padStart(2, "0")}.pdf`, validBytes);
        partIndex++;

        // Inicia novo volume com a página que havia excedido
        currentPart = await PDFLib.PDFDocument.create();
        const [retryPage] = await currentPart.copyPages(chosenDoc, [i]);
        currentPart.addPage(retryPage);
      }
    }

    if (currentPart.getPageCount() > 0) {
      applyMetadataCleanup(currentPart, stripMeta);
      const lastBytes = await currentPart.save({ useObjectStreams: true });
      totalZipBytes += lastBytes.byteLength;
      zip.file(`${baseName}_parte_${String(partIndex).padStart(2, "0")}.pdf`, lastBytes);
    }

    if (onProgress) onProgress("Compactando volumes em ZIP...");
    const zipBlob = await zip.generateAsync({ type: "blob" });
    const zipName = resolveFilename(customName, `${baseName}_partes_${maxMB}MB.zip`, "zip");
    triggerDownload(zipBlob, zipName);
    return totalZipBytes;
  }

  async function buildTierDocument(arrayBuffer, tier, stripMeta) {
    if (tier.mode === "lossless") {
      const doc = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      applyMetadataCleanup(doc, stripMeta);
      return doc;
    }

    const pdfjs = getPdfJs();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    const newPdf = await PDFLib.PDFDocument.create();

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: tier.scale });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: ctx, viewport }).promise;
      const imgDataUrl = canvas.toDataURL("image/jpeg", tier.quality);
      const jpgImage = await newPdf.embedJpg(imgDataUrl);

      const origViewport = page.getViewport({ scale: 1.0 });
      const newPage = newPdf.addPage([origViewport.width, origViewport.height]);
      newPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height,
      });
    }
    applyMetadataCleanup(newPdf, stripMeta);
    return newPdf;
  }

  // Juntar documentos inserindo página em branco ou folha de rosto separadora
  async function mergeWithSeparators(files, { separatorMode, coverTitlePrefix, stripMeta, customName }, onProgress) {
    const mergedPdf = await PDFLib.PDFDocument.create();
    const fontBold = await mergedPdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const fontRegular = await mergedPdf.embedFont(PDFLib.StandardFonts.Helvetica);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (onProgress) onProgress(`Unindo documento (${i + 1}/${files.length})...`);

      // Insere separador antes de cada documento (ou a partir do segundo)
      if (separatorMode === "blank" && i > 0) {
        mergedPdf.addPage([595.28, 841.89]);
      } else if (separatorMode === "cover") {
        const cover = mergedPdf.addPage([595.28, 841.89]);
        const { width, height } = cover.getSize();
        const docTitle = file.name.replace(/\.pdf$/i, "");
        const header = (coverTitlePrefix || "DOCUMENTO").trim().toUpperCase();

        cover.drawText(`${header} ${i + 1}`, {
          x: 60,
          y: height / 2 + 30,
          size: 16,
          font: fontRegular,
          color: PDFLib.rgb(0.4, 0.4, 0.4),
        });
        cover.drawText(docTitle.slice(0, 55), {
          x: 60,
          y: height / 2 - 5,
          size: 22,
          font: fontBold,
          color: PDFLib.rgb(0.1, 0.1, 0.1),
        });
      }

      const ab = await readFileAsArrayBuffer(file);
      const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
      const pages = await mergedPdf.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => mergedPdf.addPage(p));
    }

    applyMetadataCleanup(mergedPdf, stripMeta);
    const bytes = await mergedPdf.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, "documentos_unidos.pdf", "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return {
    splitByMaxSize,
    mergeWithSeparators
  };
})();

window.PdfSplitSize = window.SuitePDF.PdfSplitSize;
