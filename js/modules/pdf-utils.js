window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfUtils = (() => {
  function getPdfJs() {
    const lib = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
    if (lib && lib.GlobalWorkerOptions) {
      lib.GlobalWorkerOptions.workerSrc = "lib/pdf.worker.min.js";
    }
    return lib;
  }


  function readFileAsArrayBuffer(file) {
    if (file && typeof file.arrayBuffer === "function") {
      return file.arrayBuffer();
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Falha ao ler o arquivo PDF."));
      reader.readAsArrayBuffer(file);
    });
  }

  function resolveFilename(customName, defaultName, ext) {
    const clean = (customName || "").trim();
    if (!clean) return defaultName;
    return `${clean.replace(/\.(pdf|zip)$/i, "")}.${ext}`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function applyMetadataCleanup(pdfDoc, shouldClean) {
    if (!shouldClean) return;
    pdfDoc.setTitle("");
    pdfDoc.setAuthor("");
    pdfDoc.setSubject("");
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer("");
    pdfDoc.setCreator("");
  }

  return {
    getPdfJs,
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload,
    applyMetadataCleanup
  };
})();

window.PdfUtils = window.SuitePDF.PdfUtils;
