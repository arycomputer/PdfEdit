window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiCompare = (() => {
  let filesRef = [];
  let currentPage = 1;
  let totalPages = 0;

  function getEls() {
    return {
      canvas: document.getElementById("compareCanvas"),
      msg: document.getElementById("compareEmptyMsg"),
      pageLabel: document.getElementById("comparePageLabel"),
      statusBadge: document.getElementById("compareStatusBadge")
    };
  }

  document.addEventListener("click", (e) => {
    if (e.target?.id === "btnComparePrev" && currentPage > 1) {
      currentPage--;
      render();
    } else if (e.target?.id === "btnCompareNext" && currentPage < totalPages) {
      currentPage++;
      render();
    }
  });

  async function render() {
    const { canvas, msg, pageLabel, statusBadge } = getEls();
    if (!canvas) return;

    if (filesRef.length < 2) {
      canvas.style.display = "none";
      if (msg) {
        msg.textContent = "Adicione 2 arquivos PDF na lista acima (Original e Modificado) para comparar.";
        msg.style.display = "block";
      }
      if (pageLabel) pageLabel.textContent = "Página 0 de 0";
      if (statusBadge) statusBadge.innerHTML = "";
      return;
    }

    if (msg) msg.style.display = "none";
    if (statusBadge) statusBadge.innerHTML = `<span class="loading-pulse">⏳ Comparando página ${currentPage}...</span>`;

    try {
      const res = await PdfCompare.renderDiffPage(filesRef[0], filesRef[1], currentPage, canvas);
      totalPages = res.totalPages;
      if (pageLabel) pageLabel.textContent = `Página ${currentPage} de ${totalPages}`;
      if (statusBadge) {
        statusBadge.innerHTML = res.hasDifferences
          ? `<span class="sig-badge-warn" style="margin:0;">⚠️ Diferenças detectadas em vermelho</span>`
          : `<span class="sig-badge-ok" style="margin:0;">✅ Páginas idênticas</span>`;
      }
    } catch (err) {
      if (statusBadge) statusBadge.innerHTML = `<span style="color:#ff3b30;">Erro: ${err.message}</span>`;
    }
  }

  function updateFiles(files) {
    filesRef = files || [];
    currentPage = 1;
    render();
  }

  function reset() {
    filesRef = [];
    currentPage = 1;
    totalPages = 0;
    render();
  }

  return { updateFiles, reset };
})();

window.UiCompare = window.SuitePDF.UiCompare;
