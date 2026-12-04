window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfText = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  async function extractText(file, { includePageMarkers, customName, autoDownload }, onProgress) {
    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada. Verifique a pasta libs.");

    if (onProgress) onProgress("Lendo texto do PDF...");
    const ab = await readFileAsArrayBuffer(file);
    const pdf = await pdfjs.getDocument({ data: ab }).promise;

    let fullText = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress(`Extraindo página (${i}/${pdf.numPages})...`);
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();

      // Reconstrói quebras de linha com base na coordenada vertical (transform[5])
      let lastY = null;
      let pageLines = [];
      let currentLine = "";

      for (const item of textContent.items) {
        if (!item.str) continue;
        const y = item.transform ? Math.round(item.transform[5]) : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          pageLines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && !currentLine.endsWith(" ") && !item.str.startsWith(" ") ? " " : "") + item.str;
        }
        lastY = y;
      }
      if (currentLine.trim()) pageLines.push(currentLine.trim());

      const pageText = pageLines.join("\n");
      if (includePageMarkers) {
        fullText += `--- PÁGINA ${i} DE ${pdf.numPages} ---\n${pageText}\n\n`;
      } else {
        fullText += `${pageText}\n\n`;
      }
    }

    const cleanedText = fullText.trim();
    if (!cleanedText) {
      throw new Error("Nenhum texto selecionável foi encontrado neste PDF (pode ser um documento apenas digitalizado/imagem).");
    }

    if (autoDownload) {
      const blob = new Blob([cleanedText], { type: "text/plain;charset=utf-8" });
      const filename = resolveFilename(
        customName,
        file.name.replace(/\.pdf$/i, "_texto.txt"),
        "txt"
      );
      triggerDownload(blob, filename);
    }

    return {
      text: cleanedText,
      charCount: cleanedText.length,
      wordCount: cleanedText.split(/\s+/).filter(Boolean).length,
      pageCount: pdf.numPages
    };
  }

  return { extractText };
})();

window.PdfText = window.SuitePDF.PdfText;
