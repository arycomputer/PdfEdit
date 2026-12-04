window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiRotate = (() => {
  let currentFile = null;
  let previewPage = 1;
  let totalPages = 0;
  let rotationsMap = {};

  const btnPrev = document.getElementById("btnPrevPage");
  const btnNext = document.getElementById("btnNextPage");
  const pageInput = document.getElementById("currentPageInput");
  const totalLabel = document.getElementById("totalPagesLabel");
  const btnLeft = document.getElementById("btnRotateLeft");
  const btnRight = document.getElementById("btnRotateRight");
  const btnAllRight = document.getElementById("btnRotateAllRight");
  const canvas = document.getElementById("pdfPreviewCanvas");
  const emptyMsg = document.getElementById("previewEmptyMsg");

  if (btnPrev) {
    btnPrev.addEventListener("click", () => {
      if (previewPage > 1) {
        previewPage--;
        refresh(currentFile);
      }
    });
  }

  if (btnNext) {
    btnNext.addEventListener("click", () => {
      if (previewPage < totalPages) {
        previewPage++;
        refresh(currentFile);
      }
    });
  }

  if (pageInput) {
    pageInput.addEventListener("change", () => {
      const val = parseInt(pageInput.value, 10);
      if (!isNaN(val) && val >= 1 && val <= totalPages) {
        previewPage = val;
        refresh(currentFile);
      } else {
        pageInput.value = previewPage;
      }
    });
  }

  if (btnLeft) {
    btnLeft.addEventListener("click", () => {
      if (!currentFile) return;
      rotationsMap[previewPage] = ((rotationsMap[previewPage] || 0) - 90 + 360) % 360;
      refresh(currentFile);
    });
  }

  if (btnRight) {
    btnRight.addEventListener("click", () => {
      if (!currentFile) return;
      rotationsMap[previewPage] = ((rotationsMap[previewPage] || 0) + 90) % 360;
      refresh(currentFile);
    });
  }

  if (btnAllRight) {
    btnAllRight.addEventListener("click", () => {
      if (!currentFile || totalPages === 0) return;
      for (let p = 1; p <= totalPages; p++) {
        rotationsMap[p] = ((rotationsMap[p] || 0) + 90) % 360;
      }
      refresh(currentFile);
    });
  }

  function reset() {
    currentFile = null;
    previewPage = 1;
    totalPages = 0;
    rotationsMap = {};
    refresh(null);
  }

  async function refresh(file) {
    currentFile = file;
    if (!canvas) return;

    if (!file) {
      canvas.style.display = "none";
      emptyMsg.textContent = "Selecione um PDF acima para visualizar e girar as páginas.";
      emptyMsg.style.display = "block";
      totalLabel.textContent = "de 0";
      pageInput.value = 1;
      btnPrev.disabled = true;
      btnNext.disabled = true;
      return;
    }

    emptyMsg.style.display = "none";
    const extraRot = rotationsMap[previewPage] || 0;

    try {
      const services = window.SuitePDF.PdfServices || window.PdfServices;
      totalPages = await services.renderPagePreview(file, previewPage, extraRot, canvas);

      totalLabel.textContent = `de ${totalPages}`;
      pageInput.max = totalPages;
      pageInput.value = previewPage;
      btnPrev.disabled = previewPage <= 1;
      btnNext.disabled = previewPage >= totalPages;
    } catch (err) {
      emptyMsg.textContent = "Erro ao carregar prévia: " + err.message;
      emptyMsg.style.display = "block";
      canvas.style.display = "none";
    }
  }

  function getRotationsMap() {
    return rotationsMap;
  }

  return { reset, refresh, getRotationsMap };
})();

window.UiRotate = window.SuitePDF.UiRotate;
