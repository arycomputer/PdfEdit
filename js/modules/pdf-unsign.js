window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfUnsign = (() => {
  const {
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  async function removeDigitalSignatures(file, { stripMeta, customName }, onProgress) {
    if (onProgress) onProgress("Removendo assinaturas digitais do PDF...");
    const ab = await readFileAsArrayBuffer(file);
    const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });

    // Cria um novo documento limpo e copia apenas o conteúdo das páginas
    const cleanDoc = await PDFLib.PDFDocument.create();
    const copiedPages = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices());

    for (const page of copiedPages) {
      // Remove anotações do tipo Widget de assinatura (/FT /Sig) caso tenham sido copiadas
      const annots = page.node.lookupMaybe(PDFLib.PDFName.of("Annots"), PDFLib.PDFArray);
      if (annots) {
        const keptRefs = [];
        for (let i = 0; i < annots.size(); i++) {
          const ref = annots.get(i);
          const dict = cleanDoc.context.lookupMaybe(ref, PDFLib.PDFDict);
          const ft = dict?.lookupMaybe(PDFLib.PDFName.of("FT"), PDFLib.PDFName);
          if (!ft || ft.toString() !== "/Sig") {
            keptRefs.push(ref);
          }
        }
        if (keptRefs.length === 0) {
          page.node.delete(PDFLib.PDFName.of("Annots"));
        } else {
          const newAnnots = cleanDoc.context.obj(keptRefs);
          page.node.set(PDFLib.PDFName.of("Annots"), newAnnots);
        }
      }
      cleanDoc.addPage(page);
    }

    // Garante que o catálogo final não tenha AcroForm ou SigFlags residuais
    cleanDoc.catalog.delete(PDFLib.PDFName.of("AcroForm"));
    cleanDoc.catalog.delete(PDFLib.PDFName.of("Perms"));

    applyMetadataCleanup(cleanDoc, stripMeta);
    const bytes = await cleanDoc.save({ useObjectStreams: true });
    const filename = resolveFilename(
      customName,
      file.name.replace(/\.pdf$/i, "_sem_assinatura.pdf"),
      "pdf"
    );
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  return { removeDigitalSignatures };
})();

window.PdfUnsign = window.SuitePDF.PdfUnsign;
