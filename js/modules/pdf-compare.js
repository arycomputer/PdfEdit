// window.SuitePDF = window.SuitePDF || {};

// window.SuitePDF.PdfCompare = (() => {
//   const { getPdfJs, readFileAsArrayBuffer } = window.SuitePDF.PdfUtils || window.PdfUtils;

//   async function renderDiffPage(fileA, fileB, pageNum, diffCanvas) {
//     const pdfjs = getPdfJs();
//     if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

//     const [abA, abB] = await Promise.all([
//       readFileAsArrayBuffer(fileA),
//       readFileAsArrayBuffer(fileB)
//     ]);

//     const [pdfA, pdfB] = await Promise.all([
//       pdfjs.getDocument({ data: abA }).promise,
//       pdfjs.getDocument({ data: abB }).promise
//     ]);

//     const maxPages = Math.max(pdfA.numPages, pdfB.numPages);
//     const safePage = Math.min(Math.max(1, pageNum), maxPages);

//     const scale = 1.2;
//     const cA = document.createElement("canvas");
//     const cB = document.createElement("canvas");

//     let w = 600;
//     let h = 800;

//     if (safePage <= pdfA.numPages) {
//       const pA = await pdfA.getPage(safePage);
//       const vpA = pA.getViewport({ scale });
//       w = vpA.width;
//       h = vpA.height;
//       cA.width = w;
//       cA.height = h;
//       await pA.render({ canvasContext: cA.getContext("2d"), viewport: vpA }).promise;
//     }

//     if (safePage <= pdfB.numPages) {
//       const pB = await pdfB.getPage(safePage);
//       const vpB = pB.getViewport({ scale });
//       w = Math.max(w, vpB.width);
//       h = Math.max(h, vpB.height);
//       cB.width = w;
//       cB.height = h;
//       await pB.render({ canvasContext: cB.getContext("2d"), viewport: vpB }).promise;
//     }

//     diffCanvas.width = w;
//     diffCanvas.height = h;
//     diffCanvas.style.display = "block";
//     const ctxOut = diffCanvas.getContext("2d");

//     const dataA = cA.width ? cA.getContext("2d").getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
//     const dataB = cB.width ? cB.getContext("2d").getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
//     const outImg = ctxOut.createImageData(w, h);
//     const out = outImg.data;

//     let diffPixels = 0;

//     for (let i = 0; i < out.length; i += 4) {
//       const dr = Math.abs(dataA[i] - dataB[i]);
//       const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
//       const db = Math.abs(dataA[i + 2] - dataB[i + 2]);

//       if (dr + dg + db > 45) {
//         // Destaca diferença em vermelho vivo
//         out[i] = 235;
//         out[i + 1] = 30;
//         out[i + 2] = 50;
//         out[i + 3] = 255;
//         diffPixels++;
//       } else {
//         // Mantém conteúdo igual em cinza suave para contexto
//         const lum = 0.299 * dataB[i] + 0.587 * dataB[i + 1] + 0.114 * dataB[i + 2];
//         const faded = Math.min(255, lum + 70);
//         out[i] = faded;
//         out[i + 1] = faded;
//         out[i + 2] = faded;
//         out[i + 3] = 255;
//       }
//     }

//     ctxOut.putImageData(outImg, 0, 0);

//     return {
//       totalPages: maxPages,
//       diffPixels,
//       hasDifferences: diffPixels > 25
//     };
//   }

//   return { renderDiffPage };
// })();

// window.PdfCompare = window.SuitePDF.PdfCompare;

window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfCompare = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  async function computePageDiffCanvas(pdfA, pdfB, pageNum, scale = 1.2) {
    const cA = document.createElement("canvas");
    const cB = document.createElement("canvas");

    let w = 600;
    let h = 800;

    if (pageNum <= pdfA.numPages) {
      const pA = await pdfA.getPage(pageNum);
      const vpA = pA.getViewport({ scale });
      w = vpA.width;
      h = vpA.height;
      cA.width = w;
      cA.height = h;
      await pA.render({ canvasContext: cA.getContext("2d"), viewport: vpA }).promise;
    }

    if (pageNum <= pdfB.numPages) {
      const pB = await pdfB.getPage(pageNum);
      const vpB = pB.getViewport({ scale });
      w = Math.max(w, vpB.width);
      h = Math.max(h, vpB.height);
      cB.width = w;
      cB.height = h;
      await pB.render({ canvasContext: cB.getContext("2d"), viewport: vpB }).promise;
    }

    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const ctxOut = outCanvas.getContext("2d");

    const dataA = cA.width ? cA.getContext("2d").getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
    const dataB = cB.width ? cB.getContext("2d").getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
    const outImg = ctxOut.createImageData(w, h);
    const out = outImg.data;

    let diffPixels = 0;

    for (let i = 0; i < out.length; i += 4) {
      const dr = Math.abs(dataA[i] - dataB[i]);
      const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
      const db = Math.abs(dataA[i + 2] - dataB[i + 2]);

      if (dr + dg + db > 45) {
        out[i] = 235;
        out[i + 1] = 30;
        out[i + 2] = 50;
        out[i + 3] = 255;
        diffPixels++;
      } else {
        const lum = 0.299 * dataB[i] + 0.587 * dataB[i + 1] + 0.114 * dataB[i + 2];
        const faded = Math.min(255, lum + 70);
        out[i] = faded;
        out[i + 1] = faded;
        out[i + 2] = faded;
        out[i + 3] = 255;
      }
    }

    ctxOut.putImageData(outImg, 0, 0);

    return {
      canvas: outCanvas,
      diffPixels,
      hasDifferences: diffPixels > 25
    };
  }

  async function renderDiffPage(fileA, fileB, pageNum, targetCanvas) {
    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

    const [abA, abB] = await Promise.all([
      readFileAsArrayBuffer(fileA),
      readFileAsArrayBuffer(fileB)
    ]);

    const [pdfA, pdfB] = await Promise.all([
      pdfjs.getDocument({ data: abA }).promise,
      pdfjs.getDocument({ data: abB }).promise
    ]);

    const maxPages = Math.max(pdfA.numPages, pdfB.numPages);
    const safePage = Math.min(Math.max(1, pageNum), maxPages);

    const res = await computePageDiffCanvas(pdfA, pdfB, safePage, 1.2);
    targetCanvas.width = res.canvas.width;
    targetCanvas.height = res.canvas.height;
    targetCanvas.style.display = "block";
    targetCanvas.getContext("2d").drawImage(res.canvas, 0, 0);

    return {
      totalPages: maxPages,
      diffPixels: res.diffPixels,
      hasDifferences: res.hasDifferences
    };
  }

  async function exportDiffReportPdf(files, { customName }, onProgress) {
    if (!files || files.length < 2) {
      throw new Error("Adicione 2 arquivos PDF na lista acima para exportar o relatório comparativo.");
    }

    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

    const [fileA, fileB] = files;
    if (onProgress) onProgress("Carregando documentos para comparação...");

    const [abA, abB] = await Promise.all([
      readFileAsArrayBuffer(fileA),
      readFileAsArrayBuffer(fileB)
    ]);

    const [pdfA, pdfB] = await Promise.all([
      pdfjs.getDocument({ data: abA }).promise,
      pdfjs.getDocument({ data: abB }).promise
    ]);

    const maxPages = Math.max(pdfA.numPages, pdfB.numPages);
    const reportDoc = await PDFLib.PDFDocument.create();
    const fontBold = await reportDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const fontReg = await reportDoc.embedFont(PDFLib.StandardFonts.Helvetica);

    // Página 1: Resumo Executivo da Comparação
    const summaryPage = reportDoc.addPage([595.28, 841.89]);
    const pageResults = [];

    for (let p = 1; p <= maxPages; p++) {
      if (onProgress) onProgress(`Comparando e gerando página ${p} de ${maxPages}...`);
      const res = await computePageDiffCanvas(pdfA, pdfB, p, 1.5);
      pageResults.push({ page: p, hasDifferences: res.hasDifferences, diffPixels: res.diffPixels });

      const jpgDataUrl = res.canvas.toDataURL("image/jpeg", 0.85);
      const jpgImage = await reportDoc.embedJpg(jpgDataUrl);

      const page = reportDoc.addPage([res.canvas.width * 0.65, res.canvas.height * 0.65 + 28]);
      const { width, height } = page.getSize();

      // Cabeçalho de status no topo de cada página comparada
      const statusText = res.hasDifferences
        ? `PÁGINA ${p} DE ${maxPages} — DIFERENÇAS DETECTADAS (DESTACADAS EM VERMELHO)`
        : `PÁGINA ${p} DE ${maxPages} — IDÊNTICA`;

      page.drawRectangle({
        x: 0,
        y: height - 24,
        width,
        height: 24,
        color: res.hasDifferences ? PDFLib.rgb(0.95, 0.2, 0.25) : PDFLib.rgb(0.18, 0.6, 0.32),
      });

      page.drawText(statusText, {
        x: 12,
        y: height - 16,
        size: 8.5,
        font: fontBold,
        color: PDFLib.rgb(1, 1, 1),
      });

      page.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width,
        height: height - 26,
      });
    }

    // Preenche a folha de resumo inicial
    const modifiedPages = pageResults.filter((r) => r.hasDifferences).map((r) => r.page);
    const { height: sumH } = summaryPage.getSize();
    let curY = sumH - 60;

    summaryPage.drawText("RELATÓRIO DE COMPARAÇÃO VISUAL DE DOCUMENTOS", {
      x: 50,
      y: curY,
      size: 15,
      font: fontBold,
      color: PDFLib.rgb(0.1, 0.1, 0.12),
    });
    curY -= 24;

    summaryPage.drawText(`Data da análise: ${new Date().toLocaleString("pt-BR")}`, {
      x: 50,
      y: curY,
      size: 9.5,
      font: fontReg,
      color: PDFLib.rgb(0.4, 0.4, 0.4),
    });
    curY -= 32;

    summaryPage.drawText(`Documento 1 (Base): ${fileA.name} (${pdfA.numPages} pág.)`, {
      x: 50,
      y: curY,
      size: 10.5,
      font: fontBold,
    });
    curY -= 18;

    summaryPage.drawText(`Documento 2 (Comparado): ${fileB.name} (${pdfB.numPages} pág.)`, {
      x: 50,
      y: curY,
      size: 10.5,
      font: fontBold,
    });
    curY -= 34;

    const summaryHeadline = modifiedPages.length > 0
      ? `RESULTADO: Foram encontradas alterações em ${modifiedPages.length} página(s): Pág. ${modifiedPages.join(", ")}.`
      : "RESULTADO: Os documentos são visualmente idênticos em todas as páginas.";

    summaryPage.drawText(summaryHeadline, {
      x: 50,
      y: curY,
      size: 11,
      font: fontBold,
      color: modifiedPages.length > 0 ? PDFLib.rgb(0.85, 0.15, 0.2) : PDFLib.rgb(0.12, 0.55, 0.28),
    });
    curY -= 28;

    for (const item of pageResults) {
      if (curY < 60) break;
      const line = item.hasDifferences
        ? `• Página ${item.page}: ALTERADA (${item.diffPixels} pixels divergentes)`
        : `• Página ${item.page}: Sem alterações`;

      summaryPage.drawText(line, {
        x: 60,
        y: curY,
        size: 9.5,
        font: item.hasDifferences ? fontBold : fontReg,
        color: item.hasDifferences ? PDFLib.rgb(0.8, 0.15, 0.2) : PDFLib.rgb(0.3, 0.3, 0.3),
      });
      curY -= 16;
    }

    const bytes = await reportDoc.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, "relatorio_comparacao_PDFs.pdf", "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return { renderDiffPage, exportDiffReportPdf };
})();

window.PdfCompare = window.SuitePDF.PdfCompare;
