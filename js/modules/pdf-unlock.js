window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfUnlock = (() => {
  const {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  async function unlockPdf(file, { password, stripMeta, customName }, onProgress) {
    if (onProgress) onProgress("Verificando criptografia do PDF...");
    const ab = await readFileAsArrayBuffer(file);

    // 1. Tenta carregar diretamente (funciona quando há apenas senha de proprietário/permissões de cópia/impressão)
    try {
      const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
      // Testa se as páginas estão realmente legíveis sem senha de abertura
      const testDoc = await PDFLib.PDFDocument.create();
      const copied = await testDoc.copyPages(doc, doc.getPageIndices());
      copied.forEach((p) => testDoc.addPage(p));

      applyMetadataCleanup(testDoc, stripMeta);
      const bytes = await testDoc.save({ useObjectStreams: true });
      const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_desbloqueado.pdf"), "pdf");
      triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
      return bytes.byteLength;
    } catch {
      // Se falhar, o arquivo exige senha de abertura do usuário
    }

    // 2. Desbloqueia PDF protegido com senha de abertura usando PDF.js
    if (!password) {
      throw new Error("Este PDF possui senha de abertura. Digite a senha atual no campo acima para desbloqueá-lo.");
    }

    const pdfjs = getPdfJs();
    if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada.");

    let pdf;
    try {
      pdf = await pdfjs.getDocument({ data: ab, password }).promise;
    } catch (err) {
      if (err?.name === "PasswordException") {
        throw new Error("Senha incorreta. Verifique a senha informada e tente novamente.");
      }
      throw err;
    }

    const unlockedDoc = await PDFLib.PDFDocument.create();

    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress(`Desbloqueando página (${i}/${pdf.numPages})...`);
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.08 }); // 150 DPI
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      const jpgDataUrl = canvas.toDataURL("image/jpeg", 0.92);
      const jpgImage = await unlockedDoc.embedJpg(jpgDataUrl);

      const origViewport = page.getViewport({ scale: 1.0 });
      const newPage = unlockedDoc.addPage([origViewport.width, origViewport.height]);
      newPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height
      });
    }

    applyMetadataCleanup(unlockedDoc, stripMeta);
    const bytes = await unlockedDoc.save({ useObjectStreams: true });
    const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_desbloqueado.pdf"), "pdf");
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return { unlockPdf };
})();

window.PdfUnlock = window.SuitePDF.PdfUnlock;
