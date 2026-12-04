window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiFiles = (() => {
  // Elementos do DOM
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("fileInput");
  const listHeader = document.getElementById("listHeader");
  const fileCount = document.getElementById("fileCount");
  const fileListContainer = document.getElementById("fileList");
  const btnRun = document.getElementById("btnRun");
  const globalOptions = document.getElementById("globalOptions");
  const stripMetaWrap = document.getElementById("stripMetaWrap");
  const renameWrap = document.getElementById("renameWrap");

  let callbacks = {
    getCurrentTool: () => "optimize",
    onFilesChanged: () => {}
  };

  function init(options) {
    callbacks = { ...callbacks, ...options };
    configurarEventos();
  }

  function configurarEventos() {
    if (!dropzone || !fileInput) return;

    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      processarEntrada(e.dataTransfer.files);
    });

    fileInput.addEventListener("change", (e) => {
      processarEntrada(e.target.files);
      fileInput.value = "";
    });
  }

  function processarEntrada(fileList) {
    const isImgMode = callbacks.getCurrentTool() === "img2pdf";
    const valid = Array.from(fileList).filter((f) => {
      const name = f.name.toLowerCase();
      if (isImgMode) {
        return f.type.startsWith("image/") || /\.(jpg|jpeg|png|webp|bmp)$/i.test(name);
      }
      return f.type === "application/pdf" || name.endsWith(".pdf");
    });

    if (valid.length === 0) {
      alert(isImgMode ? "Nenhuma imagem válida foi selecionada." : "Nenhum arquivo PDF válido foi selecionado.");
      return;
    }

    // Envia os arquivos válidos para o app.js gerenciar a lista
    callbacks.onFilesChanged(valid);
  }

  function atualizarBotoesAcao(currentTool, hasFiles) {
    if (!btnRun) return;

    if (currentTool === "validate") {
      btnRun.textContent = "Verificar Assinaturas e Integridade";
      if (globalOptions) globalOptions.style.display = "none";
    } else if (currentTool === "sign") {
      btnRun.textContent = "Assinar e Baixar PDF";
      if (hasFiles && globalOptions) {
        globalOptions.style.display = "block";
        if (stripMetaWrap) stripMetaWrap.style.display = "none";
        if (renameWrap) renameWrap.style.display = "block";
      }
    } else {
      btnRun.textContent = "Executar e Baixar";
      if (hasFiles && globalOptions) {
        globalOptions.style.display = "block";
        if (stripMetaWrap) stripMetaWrap.style.display = "flex";
        if (renameWrap) renameWrap.style.display = "block";
      }
    }
  }

  function renderizarLista(files, onMove, onRemove) {
    if (!listHeader || !fileListContainer) return;

    if (files.length === 0) {
      listHeader.style.display = "none";
      if (globalOptions) globalOptions.style.display = "none";
      fileListContainer.innerHTML = "";
      return;
    }

    listHeader.style.display = "flex";
    if (fileCount) fileCount.textContent = `${files.length} arquivo(s) selecionado(s)`;
    fileListContainer.innerHTML = "";

    files.forEach((f, idx) => {
      const item = document.createElement("div");
      item.className = "file-item";
      item.innerHTML = `
        <div class="file-info">
          <span class="file-name">${idx + 1}. ${f.name}</span>
          <span class="file-size">${(f.size / 1024).toFixed(1)} KB</span>
        </div>
        <div class="file-actions">
          <button type="button" class="icon-btn" title="Subir" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="icon-btn" title="Descer" ${idx === files.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="icon-btn danger" title="Remover">✕</button>
        </div>
      `;
      const [btnUp, btnDown, btnDel] = item.querySelectorAll("button");
      btnUp.addEventListener("click", () => onMove(idx, -1));
      btnDown.addEventListener("click", () => onMove(idx, 1));
      btnDel.addEventListener("click", () => onRemove(idx));
      fileListContainer.appendChild(item);
    });
  }

  return {
    init,
    atualizarBotoesAcao,
    renderizarLista
  };
})();
