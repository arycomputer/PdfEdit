window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiRedact = (() => {
  let currentFile = null;
  let currentPage = 1;
  let totalPages = 0;
  let redactionsMap = {}; // { pageNum: [{ x, y, w, h }] }
  let baseImage = null;
  let isDrawing = false;
  let startX = 0;
  let startY = 0;

  function getEls() {
    return {
      panel: document.getElementById("panel-redact"),
      canvas: document.getElementById("redactCanvas"),
      emptyMsg: document.getElementById("redactEmptyMsg"),
      pageLabel: document.getElementById("redactPageLabel"),
      countLabel: document.getElementById("redactCountLabel")
    };
  }

  function redrawCanvas(tempBox = null) {
    const { canvas, countLabel } = getEls();
    if (!canvas || !baseImage) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);

    const boxes = redactionsMap[currentPage] || [];
    ctx.fillStyle = "#000000";
    for (const b of boxes) {
      ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
    }

    if (tempBox) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillRect(tempBox.x, tempBox.y, tempBox.w, tempBox.h);
      ctx.strokeStyle = "#ff3b30";
      ctx.lineWidth = 2;
      ctx.strokeRect(tempBox.x, tempBox.y, tempBox.w, tempBox.h);
    }

    if (countLabel) {
      countLabel.textContent = `${boxes.length} tarja(s) nesta página`;
    }
  }

  function getCanvasCoords(e, canvas) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  document.addEventListener("mousedown", (e) => {
    if (e.target?.id !== "redactCanvas" || !baseImage) return;
    isDrawing = true;
    const pos = getCanvasCoords(e, e.target);
    startX = pos.x;
    startY = pos.y;
  });

  document.addEventListener("mousemove", (e) => {
    if (!isDrawing) return;
    const { canvas } = getEls();
    if (!canvas) return;
    const pos = getCanvasCoords(e, canvas);
    redrawCanvas({
      x: Math.min(startX, pos.x),
      y: Math.min(startY, pos.y),
      w: Math.abs(pos.x - startX),
      h: Math.abs(pos.y - startY)
    });
  });

  document.addEventListener("mouseup", (e) => {
    if (!isDrawing) return;
    isDrawing = false;
    const { canvas } = getEls();
    if (!canvas) return;
    const pos = getCanvasCoords(e, canvas);
    const w = Math.abs(pos.x - startX);
    const h = Math.abs(pos.y - startY);

    if (w > 5 && h > 5) {
      if (!redactionsMap[currentPage]) redactionsMap[currentPage] = [];
      redactionsMap[currentPage].push({
        x: Math.min(startX, pos.x) / canvas.width,
        y: Math.min(startY, pos.y) / canvas.height,
        w: w / canvas.width,
        h: h / canvas.height
      });
    }
    redrawCanvas();
  });

  document.addEventListener("click", (e) => {
    const id = e.target?.id;
    if (id === "btnRedactPrev" && currentPage > 1) {
      currentPage--;
      renderPage();
    } else if (id === "btnRedactNext" && currentPage < totalPages) {
      currentPage++;
      renderPage();
    } else if (id === "btnRedactUndo") {
      if (redactionsMap[currentPage]?.length) {
        redactionsMap[currentPage].pop();
        redrawCanvas();
      }
    } else if (id === "btnRedactClearPage") {
      redactionsMap[currentPage] = [];
      redrawCanvas();
    } else if (id === "btnClear") {
      reset();
    }
  });

  async function renderPage() {
    const { canvas, emptyMsg, pageLabel } = getEls();
    if (!canvas || !currentFile) return;

    const { getPdfJs, readFileAsArrayBuffer } = window.SuitePDF.PdfUtils || window.PdfUtils;
    const pdfjs = getPdfJs();
    const ab = await readFileAsArrayBuffer(currentFile);
    const pdf = await pdfjs.getDocument({ data: ab }).promise;
    totalPages = pdf.numPages;

    const page = await pdf.getPage(currentPage);
    const viewport = page.getViewport({ scale: 1.1 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.style.display = "block";
    if (emptyMsg) emptyMsg.style.display = "none";

    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;

    const img = new Image();
    img.onload = () => {
      baseImage = img;
      redrawCanvas();
    };
    img.src = canvas.toDataURL();

    if (pageLabel) pageLabel.textContent = `Página ${currentPage} de ${totalPages}`;
  }

  function reset() {
    currentFile = null;
    currentPage = 1;
    totalPages = 0;
    redactionsMap = {};
    baseImage = null;
    const { canvas, emptyMsg, pageLabel, countLabel } = getEls();
    if (canvas) canvas.style.display = "none";
    if (emptyMsg) emptyMsg.style.display = "block";
    if (pageLabel) pageLabel.textContent = "Página 0 de 0";
    if (countLabel) countLabel.textContent = "";
  }

  function loadFile(file) {
    if (!file) return reset();
    if (currentFile !== file) {
      reset();
      currentFile = file;
    }
    renderPage();
  }

  function getRedactionsMap() {
    return redactionsMap;
  }

  // Suporte a toque (Mobile / Tablet) para desenhar tarjas com o dedo
  function forwardRedactTouch(touchEvent, mouseType) {
    const touch = touchEvent.touches[0] || touchEvent.changedTouches[0];
    if (!touch) return;
    touchEvent.target.dispatchEvent(
      new MouseEvent(mouseType, {
        bubbles: true,
        cancelable: true,
        clientX: touch.clientX,
        clientY: touch.clientY
      })
    );
  }

  document.addEventListener("touchstart", (e) => {
    if (e.target?.id !== "redactCanvas") return;
    e.preventDefault();
    forwardRedactTouch(e, "mousedown");
  }, { passive: false });

  document.addEventListener("touchmove", (e) => {
    if (e.target?.id !== "redactCanvas") return;
    e.preventDefault();
    forwardRedactTouch(e, "mousemove");
  }, { passive: false });

  document.addEventListener("touchend", (e) => {
    if (e.target?.id !== "redactCanvas") return;
    e.preventDefault();
    forwardRedactTouch(e, "mouseup");
  }, { passive: false });


  return { reset, loadFile, getRedactionsMap };
})();

window.UiRedact = window.SuitePDF.UiRedact;
