window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiText = (() => {
  let currentFile = null;
  let lastFileSignature = "";
  let isProcessing = false;

  const yieldToUI = () => new Promise((r) => setTimeout(r, 15));

  function getEls() {
    return {
      panel: document.getElementById("panel-extracttext"),
      area: document.getElementById("extractedTextArea"),
      info: document.getElementById("textStatsInfo"),
      btnCopy: document.getElementById("btnCopyExtractedText"),
      btnDownload: document.getElementById("btnDownloadExtractedTxt"),
      markersCheck: document.getElementById("includePageMarkersCheck"),
      autoDownloadCheck: document.getElementById("autoDownloadTxtCheck"),
      outputName: document.getElementById("outputName")
    };
  }

  // Delegação de cliques para Copiar e Baixar .txt
  document.addEventListener("click", async (e) => {
    if (e.target?.id === "btnCopyExtractedText") {
      const { area, btnCopy } = getEls();
      if (!area || !area.value) return;
      await navigator.clipboard.writeText(area.value);
      const orig = btnCopy.textContent;
      btnCopy.textContent = "✅ Copiado!";
      setTimeout(() => (btnCopy.textContent = orig), 1800);
    }

    if (e.target?.id === "btnDownloadExtractedTxt") {
      const { area, outputName } = getEls();
      if (!area || !area.value || !currentFile) return;
      const { resolveFilename, triggerDownload } = window.SuitePDF.PdfUtils || window.PdfUtils;
      const filename = resolveFilename(
        outputName?.value || "",
        currentFile.name.replace(/\.pdf$/i, "_texto.txt"),
        "txt"
      );
      triggerDownload(new Blob([area.value], { type: "text/plain;charset=utf-8" }), filename);
    }

    if (e.target?.id === "btnClear") {
      reset();
    }
  });

  // Captura diretamente quando um arquivo é escolhido no input ou solto no dropzone
  document.addEventListener("change", (e) => {
    if (e.target?.id === "fileInput" && e.target.files?.length > 0) {
      const pdf = Array.from(e.target.files).find(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (pdf) {
        currentFile = pdf;
        const { panel } = getEls();
        if (panel && panel.style.display !== "none") {
          runAutoExtract(pdf, true);
        }
      }
    }

    if (e.target?.id === "includePageMarkersCheck" && currentFile) {
      runAutoExtract(currentFile, true);
    }
  });

  document.addEventListener("drop", (e) => {
    if (e.dataTransfer?.files?.length > 0) {
      const pdf = Array.from(e.dataTransfer.files).find(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (pdf) {
        currentFile = pdf;
        const { panel } = getEls();
        if (panel && panel.style.display !== "none") {
          runAutoExtract(pdf, true);
        }
      }
    }
  });

  // Observa quando o painel #panel-extracttext fica visível na tela
  const observer = new MutationObserver(() => {
    const { panel } = getEls();
    if (panel && panel.style.display !== "none" && currentFile) {
      runAutoExtract(currentFile, false);
    }
  });

  setTimeout(() => {
    const container = document.getElementById("panels-container") || document.body;
    observer.observe(container, { attributes: true, subtree: true, attributeFilter: ["style", "class"] });
  }, 500);

  function reset() {
    currentFile = null;
    lastFileSignature = "";
    const { area, info, btnCopy, btnDownload } = getEls();
    if (area) {
      area.value = "";
      area.placeholder = "Selecione ou arraste um PDF acima para extrair o texto automaticamente...";
    }
    if (info) info.textContent = "";
    if (btnCopy) btnCopy.disabled = true;
    if (btnDownload) btnDownload.disabled = true;
  }

  async function runAutoExtract(file, force = false) {
    const { area, info, btnCopy, btnDownload, markersCheck, autoDownloadCheck, outputName } = getEls();
    if (!area) return;

    if (!file) {
      reset();
      return;
    }
    if (isProcessing) return;

    const sig = `${file.name}_${file.size}_${file.lastModified}`;
    if (!force && lastFileSignature === sig && area.value) return;

    currentFile = file;
    lastFileSignature = sig;
    isProcessing = true;

    area.value = "";
    area.placeholder = "⏳ Extraindo texto em segundo plano, aguarde...";
    if (info) info.innerHTML = `<span class="loading-pulse">⏳ Iniciando leitura do PDF...</span>`;
    if (btnCopy) btnCopy.disabled = true;
    if (btnDownload) btnDownload.disabled = true;

    await yieldToUI();

    try {
      const PdfText = window.SuitePDF.PdfText || window.PdfText;
      if (!PdfText) throw new Error("Arquivo pdf-text.js não foi carregado.");

      const res = await PdfText.extractText(
        file,
        {
          includePageMarkers: markersCheck?.checked ?? true,
          autoDownload: autoDownloadCheck?.checked ?? false,
          customName: outputName?.value || ""
        },
        async (statusMsg) => {
          if (info) info.innerHTML = `<span class="loading-pulse">⏳ ${statusMsg}</span>`;
          await yieldToUI();
        }
      );

      area.value = res.text;
      if (info) {
        info.textContent = `✅ Concluído: ${res.pageCount} página(s) • ${res.wordCount} palavras • ${res.charCount} caracteres`;
      }
      if (btnCopy) btnCopy.disabled = false;
      if (btnDownload) btnDownload.disabled = false;
    } catch (err) {
      area.value = "";
      area.placeholder = "Não foi possível extrair texto deste arquivo.";
      if (info) info.innerHTML = `<span style="color:#ff3b30;">⚠️ ${err.message}</span>`;
    } finally {
      isProcessing = false;
    }
  }

  return { reset, runAutoExtract };
})();

window.UiText = window.SuitePDF.UiText;
