window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.ToolRunner = (() => {
  const val = (id) => document.getElementById(id)?.value;
  const checked = (id) => Boolean(document.getElementById(id)?.checked);

  const HANDLERS = {
    optimize: (files, opts, setStatus) =>
      PdfServices.optimizeFiles(files, {
        presetKey: val("qualityPreset"),
        grayscale: checked("grayscaleCheck"),
        ...opts
      }, setStatus),

    merge: (files, opts, setStatus) =>
      PdfSplitSize.mergeWithSeparators(files, {
        separatorMode: val("mergeSeparator"),
        coverTitlePrefix: val("coverPrefix"),
        ...opts
      }, setStatus),

    splitsize: ([firstFile], opts, setStatus) => {
      const presetVal = val("maxSizePreset");
      const maxMB = presetVal === "custom" ? parseFloat(val("customMaxSizeInput")) || 3 : parseFloat(presetVal);
      return PdfSplitSize.splitByMaxSize(firstFile, { maxMB, ...opts }, setStatus);
    },

    img2pdf: (files, opts, setStatus) =>
      PdfImages.imagesToPdf(files, {
        pageSizeMode: val("imgPageSize"),
        margin: parseInt(val("imgMargin"), 10),
        ...opts
      }, setStatus),

    pdf2img: ([firstFile], opts, setStatus) =>
      PdfImages.pdfToImagesZip(firstFile, {
        format: val("exportImgFormat"),
        dpiScale: parseFloat(val("exportImgDpi")),
        customName: opts.customName
      }, setStatus),

    extracttext: async ([firstFile]) => {
      if (window.UiText) await UiText.runAutoExtract(firstFile, true);
      return { isTextExtraction: true };
    },

    a4: ([firstFile], opts, setStatus) =>
      PdfA4.normalizeToA4(firstFile, {
        orientationMode: val("a4Orientation"),
        margin: parseInt(val("a4Margin"), 10),
        ...opts
      }, setStatus),

    redact: ([firstFile], opts, setStatus) =>
      PdfRedact.applyRedactions(firstFile, {
        redactionsMap: UiRedact.getRedactionsMap(),
        ...opts
      }, setStatus),

    compare: (files, opts, setStatus) => {
      if (!window.PdfCompare) throw new Error("Módulo pdf-compare.js não carregado.");
      return PdfCompare.exportDiffReportPdf(files, { customName: opts.customName }, setStatus);
    },

    editor: ([firstFile], opts, setStatus) =>
      PdfEditor.saveEditedPdf(firstFile, {
        annotationsMap: UiEditor.getAnnotationsMap(),
        ...opts
      }, setStatus),

    ocr: ([firstFile], opts, setStatus) => {
      if (!window.PdfOcr) throw new Error("Módulo pdf-ocr.js não carregado.");
      return PdfOcr.makeSearchablePdf(firstFile, {
        engine: val("ocrEngineSelect") || "tesseract",
        lang: val("ocrLangSelect") || "por",
        ...opts
      }, setStatus);
    },

    unlock: ([firstFile], opts, setStatus) => {
      if (!window.PdfUnlock) throw new Error("Módulo pdf-unlock.js não carregado.");
      return PdfUnlock.unlockPdf(firstFile, {
        password: val("pdfUnlockPassword"),
        ...opts
      }, setStatus);
    },

    unsign: ([firstFile], opts, setStatus) => {
      if (!window.PdfUnsign) throw new Error("Módulo pdf-unsign.js não carregado.");
      return PdfUnsign.removeDigitalSignatures(firstFile, opts, setStatus);
    },


    extract: ([firstFile], opts, setStatus) =>
      PdfPages.rebuildPdfFromPageOrder(firstFile, UiThumbs.getKeptIndices(), opts, setStatus),

    split: ([firstFile], opts, setStatus) =>
      PdfServices.splitPagesToZip(firstFile, opts, setStatus),

    rotate: ([firstFile], opts, setStatus) =>
      PdfServices.rotatePagesWithMap(firstFile, {
        rotationsMap: UiRotate.getRotationsMap(),
        ...opts
      }, setStatus),

    stamp: ([firstFile], opts, setStatus) =>
      PdfServices.stampPages(firstFile, {
        wmText: val("watermarkText")?.trim(),
        addNumbers: checked("pageNumbersCheck"),
        ...opts
      }, setStatus),

    sign: ([firstFile], opts, setStatus) => {
      if (!window.UiSign) throw new Error("Módulo ui-sign.js não carregado.");
      const sigData = UiSign.getSignatureData();

      if (sigData.sigMode === "cert") {
        if (!window.PdfCertSign) throw new Error("Módulo pdf-cert-sign.js não carregado.");
        return PdfCertSign.signPdfWithCert(firstFile, {
          pfxFile: sigData.pfxFile,
          password: sigData.password,
          reason: sigData.reason,
          location: sigData.location,
          pageTarget: sigData.pageTarget,
          position: sigData.position,
          customName: opts.customName
        }, setStatus);
      }

      if (!window.PdfSign) throw new Error("Módulo pdf-sign.js não carregado.");
      return PdfSign.signPdf(firstFile, {
        sigMode: sigData.sigMode,
        sigPad: sigData.sigPad,
        sigImageFile: sigData.sigImageFile,
        sigProcessedDataUrl: sigData.sigProcessedDataUrl,
        signerName: sigData.signerName,
        pageTarget: sigData.pageTarget,
        position: sigData.position,
        customName: opts.customName
      }, setStatus);
    },

    // sign: ([firstFile], opts, setStatus) => {
    //   if (!window.PdfSign) throw new Error("Módulo pdf-sign.js não carregado.");
    //   if (!window.UiSign) throw new Error("Módulo ui-sign.js não carregado.");

    //   const sigData = UiSign.getSignatureData();

    //   return PdfSign.signPdf(firstFile, {
    //     sigMode: sigData.sigMode,
    //     sigPad: sigData.sigPad,
    //     sigImageFile: sigData.sigImageFile,
    //     signerName: val("signerName"),
    //     pageTarget: val("signPageTarget"),
    //     position: val("signPosition"),
    //     customName: opts.customName
    //   }, setStatus);
    // },


    // sign: ([firstFile], opts, setStatus) => {
    //   if (!window.PdfSign) throw new Error("Módulo pdf-sign.js não carregado.");
    //   return PdfSign.signPdf(firstFile, {
    //     sigPad: window.SuitePDF.sigPad, // certifique-se de passar o sigPad aqui
    //     signerName: val("signerName"),
    //     pageTarget: val("signPageTarget"),
    //     position: val("signPosition"),
    //     customName: opts.customName
    //   }, setStatus);
    // },

    validate: async ([firstFile], _opts, setStatus) => {
      if (!window.PdfSign) throw new Error("Módulo pdf-sign.js não carregado.");
      setStatus("Analisando assinaturas...");
      const report = await PdfSign.inspectSignatures(firstFile);
      return { isValidation: true, report };
    }
  };

  async function execute(toolId, files, baseOptions, setStatus) {
    const handler = HANDLERS[toolId];
    if (!handler) throw new Error(`Ferramenta desconhecida: ${toolId}`);
    return await handler(files, baseOptions, setStatus);
  }

  return { execute };
})();
