// (() => {
//   const { UiNavigation, UiFiles, UiResults, ToolRunner } = window.SuitePDF;

//   // Estado central da aplicação
//   let selectedFiles = [];
//   let currentTool = "optimize";

//   // Elementos principais
//   const btnClear = document.getElementById("btnClear");
//   const btnRun = document.getElementById("btnRun");
//   const outputNameInput = document.getElementById("outputName");

//   function init() {
//     // Inicializa o canvas de assinatura e guarda no namespace para o ToolRunner usar
//     window.SuitePDF.sigPad = window.PdfSign
//       ? PdfSign.initSignaturePad(document.getElementById("sigCanvas"), document.getElementById("btnClearSig"))
//       : null;

//     carregarPaineis()
//     configurarNavegacao();
//     configurarArquivos();
//     configurarCamposCondicionais();
//     configurarBotoesPrincipais();
//     esconderLoader();
//   }

//   async function carregarPaineis() {
//     const container = document.getElementById('panels-container');
//     const arquivos = [
//       'panels/optimize.html',
//       'panels/merge.html',
//       'panels/extract.html',
//       'panels/split.html',
//       'panels/img2pdf.html',
//       'panels/pdf2img.html',
//       'panels/rotate.html',
//       'panels/stamp.html',
//       'panels/optimize.html',
//       'panels/sign.html',
//       'panels/validate.html',
//       'panels/extracttext.html'

//     ];

//     // Baixa todos os HTMLs em paralelo mantendo a ordem exata
//     const conteudos = await Promise.all(
//       arquivos.map(url => fetch(url).then(res => res.text()))
//     );

//     // Injeta tudo de uma vez no container
//     container.innerHTML = conteudos.join('');
//   }

//   // // Inicia a aplicação SOMENTE após os painéis estarem prontos na tela
//   // document.addEventListener('DOMContentLoaded', async () => {
//   //     await carregarPaineis();

//   //     // Coloque aqui a inicialização do seu código atual!
//   //     // Ex: configurarEventos(), document.getElementById('qualityPreset')...
//   //     iniciarApp(); 
//   // });

//   function configurarNavegacao() {
//     UiNavigation.init((novaFerramenta) => {
//       currentTool = novaFerramenta;
//       UiResults.limpar();
//       UiFiles.atualizarBotoesAcao(currentTool, selectedFiles.length > 0);
//       atualizarSubModulos();
//     });
//   }

//   function configurarArquivos() {
//     UiFiles.init({
//       getCurrentTool: () => currentTool,
//       onFilesChanged: (novosArquivos) => {
//         const wasEmpty = selectedFiles.length === 0;
//         selectedFiles = selectedFiles.concat(novosArquivos);
//         if (wasEmpty) resetSubModules();
//         updateUI();
//       }
//     });
//   }

//   function configurarCamposCondicionais() {
//     const mergeSeparator = document.getElementById("mergeSeparator");
//     if (mergeSeparator) {
//       mergeSeparator.addEventListener("change", () => {
//         document.getElementById("coverPrefixWrap").style.display =
//           mergeSeparator.value === "cover" ? "block" : "none";
//       });
//     }

//     const maxSizePreset = document.getElementById("maxSizePreset");
//     if (maxSizePreset) {
//       maxSizePreset.addEventListener("change", () => {
//         document.getElementById("customMaxSizeWrap").style.display =
//           maxSizePreset.value === "custom" ? "block" : "none";
//       });
//     }
//   }

//   function configurarBotoesPrincipais() {
//     btnClear.addEventListener("click", () => {
//       selectedFiles = [];
//       outputNameInput.value = "";
//       resetSubModules();
//       updateUI();
//     });

//     btnRun.addEventListener("click", executeCurrentTool);
//   }

//   function moveFile(index, direction) {
//     const target = index + direction;
//     if (target < 0 || target >= selectedFiles.length) return;
//     [selectedFiles[index], selectedFiles[target]] = [selectedFiles[target], selectedFiles[index]];
//     if (index === 0 || target === 0) resetSubModules();
//     updateUI();
//   }

//   function removeFile(index) {
//     selectedFiles.splice(index, 1);
//     if (index === 0) resetSubModules();
//     updateUI();
//   }

//   function resetSubModules() {
//     if (window.UiRotate) UiRotate.reset();
//     if (window.UiThumbs) UiThumbs.reset();
//     if (window.UiText) UiText.reset();
//     UiResults.limpar();
//   }

//   function atualizarSubModulos() {
//     if (selectedFiles.length === 0) return;
//     const [firstFile] = selectedFiles;
//     if (currentTool === "rotate" && window.UiRotate) UiRotate.refresh(firstFile);
//     if (currentTool === "extract" && window.UiThumbs) UiThumbs.load(firstFile);
//     if (currentTool === "extracttext" && window.UiText) UiText.runAutoExtract(firstFile);

//   }

//   function updateUI() {
//     UiResults.limpar();
//     btnRun.disabled = selectedFiles.length === 0;

//     UiFiles.atualizarBotoesAcao(currentTool, selectedFiles.length > 0);
//     UiFiles.renderizarLista(selectedFiles, moveFile, removeFile);
//     atualizarSubModulos();
//   }

//   async function executeCurrentTool() {
//     if (selectedFiles.length === 0) return;
//     if (!window.PDFLib) return alert("Biblioteca PDFLib não carregou. Verifique a pasta lib.");

//     btnRun.disabled = true;
//     const totalBefore = selectedFiles.reduce((acc, f) => acc + f.size, 0);
//     const baseOptions = {
//       stripMeta: document.getElementById("stripMetaCheck").checked,
//       customName: outputNameInput.value
//     };

//     try {
//       const result = await ToolRunner.execute(
//         currentTool,
//         selectedFiles,
//         baseOptions,
//         (msg) => (btnRun.textContent = msg)
//       );

//       if (result?.isValidation) {
//         UiResults.mostrarValidacao(result.report);
//       } else {
//         UiResults.mostrarEstatisticas(currentTool, totalBefore, result);
//       }
//     } catch (err) {
//       alert("Erro: " + err.message);
//     } finally {
//       btnRun.disabled = false;
//       UiFiles.atualizarBotoesAcao(currentTool, selectedFiles.length > 0);
//     }

//     if (result?.isValidation) {
//       UiResults.mostrarValidacao(result.report);
//     } else if (!result?.isTextExtraction) {
//       UiResults.mostrarEstatisticas(currentTool, totalBefore, result);
//     }
//   }

//   function esconderLoader() {
//     const loader = document.getElementById("appLoader");
//     if (loader) {
//       loader.style.opacity = "0";
//       setTimeout(() => loader.remove(), 300);
//     }
//   }

//   // Inicia o app imediatamente (pois o <script> usa defer)
//   init();
// })();


(() => {
  const { UiNavigation, UiFiles, UiResults, ToolRunner } = window.SuitePDF;

  // Estado central da aplicação
  let selectedFiles = [];
  window.SuitePDF.getSelectedFiles = () => selectedFiles;
  let currentTool = "optimize";

  // Elementos principais
  const btnClear = document.getElementById("btnClear");
  const btnRun = document.getElementById("btnRun");
  const outputNameInput = document.getElementById("outputName");

  async function init() {
    // 1. Aguarda carregar todos os HTMLs da pasta panels/ antes de ligar os eventos
    await carregarPaineis();

    // 2. Inicializa o canvas de assinatura agora que o panel-sign já existe no DOM
    window.SuitePDF.sigPad = window.PdfSign
      ? PdfSign.initSignaturePad(document.getElementById("sigCanvas"), document.getElementById("btnClearSig"))
      : null;

    configurarNavegacao();
    configurarArquivos();
    configurarCamposCondicionais();
    configurarBotoesPrincipais();
    esconderLoader();
    configurarMenuMobile();
  }

  async function carregarPaineis() {
    const container = document.getElementById("panels-container");
    if (!container) return;

    const arquivos = [
      "panels/optimize.html",
      "panels/merge.html",
      "panels/extract.html",
      "panels/split.html",
      "panels/hint.html",
      "panels/img2pdf.html",
      "panels/pdf2img.html",
      "panels/rotate.html",
      "panels/stamp.html",
      "panels/sign.html",
      "panels/validate.html",
      "panels/extracttext.html",
      'panels/a4.html',
      'panels/redact.html',
      'panels/compare.html',
      'panels/editor.html',
      'panels/ocr.html',
      'panels/unlock.html',
      'panels/unsign.html'
    ];

    const conteudos = await Promise.all(
      arquivos.map((url) =>
        fetch(url)
          .then((res) => (res.ok ? res.text() : ""))
          .catch(() => "")
      )
    );

    container.innerHTML = conteudos.join("");
  }

  function configurarNavegacao() {
    UiNavigation.init((novaFerramenta) => {
      currentTool = novaFerramenta;
      UiResults.limpar();
      UiFiles.atualizarBotoesAcao(currentTool, selectedFiles.length > 0);
      atualizarSubModulos();
    });
  }

  function configurarArquivos() {
    UiFiles.init({
      getCurrentTool: () => currentTool,
      onFilesChanged: (novosArquivos) => {
        const wasEmpty = selectedFiles.length === 0;
        selectedFiles = selectedFiles.concat(novosArquivos);
        if (wasEmpty) resetSubModules();
        updateUI();
      }
    });
  }

  function configurarMenuMobile() {
    const btnToggle = document.getElementById("btnToggleMenu");
    const sidebar = document.querySelector(".sidebar");
    const backdrop = document.getElementById("sidebarBackdrop");

    if (!btnToggle || !sidebar) return;

    const closeMenu = () => {
      sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("active");
    };

    btnToggle.addEventListener("click", () => {
      sidebar.classList.toggle("open");
      if (backdrop) backdrop.classList.toggle("active");
    });

    if (backdrop) {
      backdrop.addEventListener("click", closeMenu);
    }

    // Fecha o menu automaticamente ao clicar em qualquer ferramenta no celular
    sidebar.addEventListener("click", (e) => {
      if (e.target.closest(".tool-btn")) {
        closeMenu();
      }
    });
  }


  function configurarCamposCondicionais() {
    const mergeSeparator = document.getElementById("mergeSeparator");
    if (mergeSeparator) {
      mergeSeparator.addEventListener("change", () => {
        const wrap = document.getElementById("coverPrefixWrap");
        if (wrap) wrap.style.display = mergeSeparator.value === "cover" ? "block" : "none";
      });
    }

    const maxSizePreset = document.getElementById("maxSizePreset");
    if (maxSizePreset) {
      maxSizePreset.addEventListener("change", () => {
        const wrap = document.getElementById("customMaxSizeWrap");
        if (wrap) wrap.style.display = maxSizePreset.value === "custom" ? "block" : "none";
      });
    }

    const ocrEngineSelect = document.getElementById("ocrEngineSelect");
    if (ocrEngineSelect) {
      const HINTS = {
        tesseract: "<strong>Tesseract.js v6:</strong> Gera a camada de texto pesquisável (<code>Ctrl + F</code>) nativamente usando WebAssembly SIMD local.",
        scribe: "<strong>Scribe.js:</strong> Otimizado para documentos digitalizados com correção automática de contraste e layout.",
        paddle: "<strong>PaddleOCR ONNX:</strong> Rede neural de alta precisão para fotos de celular, tabelas e carimbos."
      };
      ocrEngineSelect.addEventListener("change", () => {
        const hintEl = document.getElementById("ocrEngineHint");
        if (hintEl) hintEl.innerHTML = HINTS[ocrEngineSelect.value] || "";
      });
    }
  }

  function configurarBotoesPrincipais() {
    if (btnClear) {
      btnClear.addEventListener("click", () => {
        selectedFiles = [];
        if (outputNameInput) outputNameInput.value = "";
        resetSubModules();
        updateUI();
      });
    }

    if (btnRun) {
      btnRun.addEventListener("click", executeCurrentTool);
    }
  }

  function moveFile(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= selectedFiles.length) return;
    [selectedFiles[index], selectedFiles[target]] = [selectedFiles[target], selectedFiles[index]];
    if (index === 0 || target === 0) resetSubModules();
    updateUI();
  }

  function removeFile(index) {
    selectedFiles.splice(index, 1);
    if (index === 0) resetSubModules();
    updateUI();
  }

  function resetSubModules() {
    if (window.UiRotate) UiRotate.reset();
    if (window.UiThumbs) UiThumbs.reset();
    if (window.UiText) UiText.reset();
    UiResults.limpar();
  }

  function atualizarSubModulos() {
  if (selectedFiles.length === 0) return;
    const [firstFile] = selectedFiles;
    if (currentTool === "rotate" && window.UiRotate) UiRotate.refresh(firstFile);
    if (currentTool === "extract" && window.UiThumbs) UiThumbs.load(firstFile);
    if (currentTool === "redact" && window.UiRedact) UiRedact.loadFile(firstFile);
    if (currentTool === "compare" && window.UiCompare) UiCompare.updateFiles(selectedFiles);
    if (currentTool === "editor" && window.UiEditor) UiEditor.loadFile(firstFile);


    if (currentTool === "extracttext") {if (window.UiText) { UiText.runAutoExtract(firstFile);
      } else {
        const area = document.getElementById("extractedTextArea");
        if (area) area.placeholder = "⚠️ Erro: ui-text.js não foi carregado no index.html.";
      }
    } if (currentTool === "extracttext") {
      if (window.UiText) {
        UiText.runAutoExtract(firstFile);
      } else {
        const area = document.getElementById("extractedTextArea");
        if (area) area.placeholder = "⚠️ Erro: ui-text.js não foi carregado no index.html.";
      }
    }
  }

  function updateUI() {
    UiResults.limpar();
    if (btnRun) btnRun.disabled = selectedFiles.length === 0;

    UiFiles.atualizarBotoesAcao(currentTool, selectedFiles.length > 0);
    UiFiles.renderizarLista(selectedFiles, moveFile, removeFile);
    atualizarSubModulos();
  }

  async function executeCurrentTool() {
    if (selectedFiles.length === 0) return;
    if (!window.PDFLib) return alert("Biblioteca PDFLib não carregou. Verifique a pasta libs.");

    btnRun.disabled = true;
    const totalBefore = selectedFiles.reduce((acc, f) => acc + f.size, 0);
    const baseOptions = {
      stripMeta: document.getElementById("stripMetaCheck")?.checked ?? true,
      customName: outputNameInput ? outputNameInput.value : ""
    };

    try {
      const result = await ToolRunner.execute(
        currentTool,
        selectedFiles,
        baseOptions,
        (msg) => (btnRun.textContent = msg)
      );

      if (result?.isValidation) {
        UiResults.mostrarValidacao(result.report);
      } else if (!result?.isTextExtraction) {
        UiResults.mostrarEstatisticas(currentTool, totalBefore, result);
      }
    } catch (err) {
      alert("Erro: " + err.message);
    } finally {
      btnRun.disabled = false;
      UiFiles.atualizarBotoesAcao(currentTool, selectedFiles.length > 0);
    }
  }

  function esconderLoader() {
    const loader = document.getElementById("appLoader");
    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => loader.remove(), 300);
    }
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => { });
  }

  init();
})();
