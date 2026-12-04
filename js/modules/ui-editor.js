window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiEditor = (() => {
  let currentFile = null;
  let currentPage = 1;
  let totalPages = 0;
  let annotationsMap = {};
  let baseImage = null;

  let activeMode = "text"; // "text" | "whiteout" | "highlight" | "rect" | "draw"
  let isDrawingShape = false;
  let startX = 0;
  let startY = 0;
  let currentStroke = [];

  // Estado de seleção/arraste de texto ou imagem
  let selectedItem = null;
  let dragAction = null; // "move" | "resize"
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  function getEls() {
    return {
      canvas: document.getElementById("editorCanvas"),
      emptyMsg: document.getElementById("editorEmptyMsg"),
      pageLabel: document.getElementById("editorPageLabel"),
      colorInput: document.getElementById("editorColor"),
      sizeInput: document.getElementById("editorFontSize"),
      imgInput: document.getElementById("editorImageInput")
    };
  }

  function getTextBounds(item, canvas) {
    const ctx = canvas.getContext("2d");
    const visualSize = (item.fontSize || 14) * (canvas.width / 595);
    ctx.font = `${visualSize}px Helvetica, Arial, sans-serif`;
    const metrics = ctx.measureText(item.text);
    return {
      x: item.x,
      y: item.y,
      w: metrics.width / canvas.width,
      h: (visualSize * 1.2) / canvas.height
    };
  }

  function hitTest(pos, canvas) {
    const items = annotationsMap[currentPage] || [];
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (item.type === "image") {
        // Verifica alça de redimensionamento no canto inferior direito
        const handleSizeX = 14 / canvas.width;
        const handleSizeY = 14 / canvas.height;
        if (
          pos.x >= item.x + item.w - handleSizeX &&
          pos.x <= item.x + item.w + handleSizeX &&
          pos.y >= item.y + item.h - handleSizeY &&
          pos.y <= item.y + item.h + handleSizeY
        ) {
          return { item, action: "resize" };
        }
        if (pos.x >= item.x && pos.x <= item.x + item.w && pos.y >= item.y && pos.y <= item.y + item.h) {
          return { item, action: "move" };
        }
      } else if (item.type === "text") {
        const b = getTextBounds(item, canvas);
        if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
          return { item, action: "move" };
        }
      }
    }
    return null;
  }

  function redraw(tempItem = null) {
    const { canvas } = getEls();
    if (!canvas || !baseImage) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);

    const items = [...(annotationsMap[currentPage] || [])];
    if (tempItem) items.push(tempItem);

    for (const item of items) {
      ctx.save();
      if (item.type === "text") {
        const visualSize = (item.fontSize || 14) * (canvas.width / 595);
        ctx.font = `${visualSize}px Helvetica, Arial, sans-serif`;
        ctx.fillStyle = item.color || "#000000";
        ctx.textBaseline = "top";
        ctx.fillText(item.text, item.x * canvas.width, item.y * canvas.height);

        if (item === selectedItem) {
          const b = getTextBounds(item, canvas);
          ctx.strokeStyle = "#0071e3";
          ctx.setLineDash([4, 2]);
          ctx.strokeRect(b.x * canvas.width - 2, b.y * canvas.height - 2, b.w * canvas.width + 4, b.h * canvas.height + 4);
        }
      } else if (item.type === "image" && item.imgObj) {
        const px = item.x * canvas.width;
        const py = item.y * canvas.height;
        const pw = item.w * canvas.width;
        const ph = item.h * canvas.height;
        ctx.drawImage(item.imgObj, px, py, pw, ph);

        if (item === selectedItem) {
          ctx.strokeStyle = "#0071e3";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 2]);
          ctx.strokeRect(px, py, pw, ph);
          ctx.setLineDash([]);
          // Quadrado azul no canto inferior direito para redimensionar
          ctx.fillStyle = "#0071e3";
          ctx.fillRect(px + pw - 6, py + ph - 6, 12, 12);
        }
      } else if (item.type === "whiteout") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(item.x * canvas.width, item.y * canvas.height, item.w * canvas.width, item.h * canvas.height);
        ctx.strokeStyle = "#d1d1d6";
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(item.x * canvas.width, item.y * canvas.height, item.w * canvas.width, item.h * canvas.height);
      } else if (item.type === "highlight") {
        ctx.fillStyle = item.color || "#ffe600";
        ctx.globalAlpha = 0.35;
        ctx.fillRect(item.x * canvas.width, item.y * canvas.height, item.w * canvas.width, item.h * canvas.height);
      } else if (item.type === "rect") {
        ctx.strokeStyle = item.color || "#ff3b30";
        ctx.lineWidth = 2;
        ctx.strokeRect(item.x * canvas.width, item.y * canvas.height, item.w * canvas.width, item.h * canvas.height);
      } else if (item.type === "draw" && item.points?.length > 1) {
        ctx.strokeStyle = item.color || "#0071e3";
        ctx.lineWidth = item.lineWidth || 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(item.points[0].x * canvas.width, item.points[0].y * canvas.height);
        for (let p = 1; p < item.points.length; p++) {
          ctx.lineTo(item.points[p].x * canvas.width, item.points[p].y * canvas.height);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function getCoords(e, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height
    };
  }

  // Duplo clique para editar um texto já inserido
  document.addEventListener("dblclick", (e) => {
    if (e.target?.id !== "editorCanvas" || !baseImage) return;
    const hit = hitTest(getCoords(e, e.target), e.target);
    if (hit && hit.item.type === "text") {
      const updated = prompt("Editar texto:", hit.item.text);
      if (updated !== null && updated.trim()) {
        hit.item.text = updated.trim();
        redraw();
      }
    }
  });

  document.addEventListener("mousedown", (e) => {
    if (e.target?.id !== "editorCanvas" || !baseImage) return;
    const canvas = e.target;
    const pos = getCoords(e, canvas);

    // 1. Verifica primeiro se clicou em um texto ou imagem existente para arrastar/redimensionar
    const hit = hitTest(pos, canvas);
    if (hit) {
      selectedItem = hit.item;
      dragAction = hit.action;
      dragOffsetX = pos.x - hit.item.x;
      dragOffsetY = pos.y - hit.item.y;
      redraw();
      return;
    }

    selectedItem = null;
    dragAction = null;

    const { colorInput, sizeInput } = getEls();
    const color = colorInput?.value || "#000000";

    // 2. Se estiver no modo Texto e clicou em área livre, cria novo texto
    if (activeMode === "text") {
      const txt = prompt("Digite o texto para inserir neste local:");
      if (txt && txt.trim()) {
        if (!annotationsMap[currentPage]) annotationsMap[currentPage] = [];
        const newItem = {
          type: "text",
          text: txt.trim(),
          x: pos.x,
          y: pos.y,
          fontSize: parseInt(sizeInput?.value, 10) || 14,
          color
        };
        annotationsMap[currentPage].push(newItem);
        selectedItem = newItem;
      }
      redraw();
      return;
    }

    // 3. Caso contrário, inicia desenho de forma ou caneta
    isDrawingShape = true;
    startX = pos.x;
    startY = pos.y;
    if (activeMode === "draw") currentStroke = [pos];
  });

  document.addEventListener("mousemove", (e) => {
    const { canvas, colorInput } = getEls();
    if (!canvas || !baseImage) return;
    const pos = getCoords(e, canvas);

    // Atualiza cursor ao passar sobre texto/imagem
    if (!dragAction && !isDrawingShape && e.target?.id === "editorCanvas") {
      const hit = hitTest(pos, canvas);
      if (hit?.action === "resize") canvas.style.cursor = "nwse-resize";
      else if (hit?.action === "move") canvas.style.cursor = "move";
      else canvas.style.cursor = "crosshair";
    }

    // Arrastando ou redimensionando item selecionado
    if (dragAction && selectedItem) {
      if (dragAction === "move") {
        selectedItem.x = Math.max(0, Math.min(0.95, pos.x - dragOffsetX));
        selectedItem.y = Math.max(0, Math.min(0.95, pos.y - dragOffsetY));
      } else if (dragAction === "resize" && selectedItem.type === "image") {
        const newW = Math.max(0.03, pos.x - selectedItem.x);
        selectedItem.w = newW;
        selectedItem.h = newW / selectedItem.aspect;
      }
      redraw();
      return;
    }

    if (!isDrawingShape) return;
    const color = colorInput?.value || "#000000";

    if (activeMode === "draw") {
      currentStroke.push(pos);
      redraw({ type: "draw", points: currentStroke, color, lineWidth: 2 });
    } else {
      redraw({
        type: activeMode,
        x: Math.min(startX, pos.x),
        y: Math.min(startY, pos.y),
        w: Math.abs(pos.x - startX),
        h: Math.abs(pos.y - startY),
        color
      });
    }
  });

  document.addEventListener("mouseup", (e) => {
    if (dragAction) {
      dragAction = null;
      return;
    }
    if (!isDrawingShape) return;
    isDrawingShape = false;

    const { canvas, colorInput } = getEls();
    if (!canvas) return;
    const pos = getCoords(e, canvas);
    const color = colorInput?.value || "#000000";

    if (!annotationsMap[currentPage]) annotationsMap[currentPage] = [];

    if (activeMode === "draw" && currentStroke.length > 1) {
      annotationsMap[currentPage].push({ type: "draw", points: currentStroke, color, lineWidth: 2 });
    } else if (activeMode !== "draw") {
      const w = Math.abs(pos.x - startX);
      const h = Math.abs(pos.y - startY);
      if (w > 0.005 && h > 0.005) {
        annotationsMap[currentPage].push({
          type: activeMode,
          x: Math.min(startX, pos.x),
          y: Math.min(startY, pos.y),
          w,
          h,
          color
        });
      }
    }
    redraw();
  });
  // Upload de imagem para inserir na página atual
  document.addEventListener("change", (e) => {
    if (e.target?.id === "editorImageInput" && e.target.files?.length > 0) {
      const [file] = e.target.files;
      e.target.value = "";
      if (!baseImage) return alert("Selecione primeiro um PDF acima antes de inserir uma imagem.");
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        c.getContext("2d").drawImage(img, 0, 0);
        const pngDataUrl = c.toDataURL("image/png");
        URL.revokeObjectURL(url);
        const { canvas } = getEls();
        const canvasAspect = canvas.width / canvas.height;
        const imgAspect = (img.width / img.height) / canvasAspect;
        const defaultW = 0.28;
        const defaultH = defaultW / imgAspect;
        if (!annotationsMap[currentPage]) annotationsMap[currentPage] = [];
        const imgItem = {
          type: "image",
          dataUrl: pngDataUrl,
          imgObj: img,
          aspect: imgAspect,
          x: 0.35,
          y: 0.35,
          w: defaultW,
          h: defaultH
        };
        annotationsMap[currentPage].push(imgItem);
        selectedItem = imgItem;
        redraw();
      };
      img.src = url;
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target?.id === "btnEditorAddImage") {
      if (!baseImage) return alert("Selecione primeiro um PDF acima antes de inserir uma imagem.");
      getEls().imgInput?.click();
      return;
    }
    const btn = e.target.closest("[data-edit-mode]");
    if (btn) {
      document.querySelectorAll("[data-edit-mode]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeMode = btn.dataset.editMode;
      const { colorInput } = getEls();
      if (colorInput && activeMode === "highlight") colorInput.value = "#ffe600";
      if (colorInput && activeMode === "text") colorInput.value = "#000000";
      return;
    }
    const id = e.target?.id;
    if (id === "btnEditorPrev" && currentPage > 1) {
      selectedItem = null;
      currentPage--;
      renderPage();
    } else if (id === "btnEditorNext" && currentPage < totalPages) {
      selectedItem = null;
      currentPage++;
      renderPage();
    } else if (id === "btnEditorUndo") {
      if (annotationsMap[currentPage]?.length) {
        annotationsMap[currentPage].pop();
        selectedItem = null;
        redraw();
      }
    } else if (id === "btnEditorClearPage") {
      annotationsMap[currentPage] = [];
      selectedItem = null;
      redraw();
    } else if (id === "btnClear") {
      reset();
    }
  });

  // async function renderPage() {
  //   const { canvas, emptyMsg, pageLabel } = getEls();
  //   if (!canvas || !currentFile) return;
  //   const { getPdfJs, readFileAsArrayBuffer } = window.SuitePDF.PdfUtils || window.PdfUtils;
  //   const pdfjs = getPdfJs();
  //   const ab = await readFileAsArrayBuffer(currentFile);
  //   const pdf = await pdfjs.getDocument({ data: ab }).promise;
  //   totalPages = pdf.numPages;
  //   const page = await pdf.getPage(currentPage);
  //   const viewport = page.getViewport({ scale: 1.15 });
  //   canvas.width = viewport.width;
  //   canvas.height = viewport.height;
  //   canvas.style.display = "block";
  //   if (emptyMsg) emptyMsg.style.display = "none";
  //   await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  //   const img = new Image();
  //   img.onload = () => {
  //     baseImage = img;
  //     redraw();
  //   };
  //   img.src = canvas.toDataURL();
  //   if (pageLabel) pageLabel.textContent = 'Página ${currentPage} de ${totalPages}';
  // }

  // function reset() {
  //   currentFile = null;
  //   currentPage = 1;
  //   totalPages = 0;
  //   annotationsMap = {};
  //   baseImage = null;
  //   selectedItem = null;
  //   const { canvas, emptyMsg, pageLabel } = getEls();
  //   if (canvas) canvas.style.display = "none";
  //   if (emptyMsg) emptyMsg.style.display = "block";
  //   if (pageLabel) pageLabel.textContent = "Página 0 de 0";
  // }

  // function loadFile(file) {
  //   if (!file) return reset();
  //   if (currentFile !== file) {
  //     reset();
  //     currentFile = file;
  //   }
  //   renderPage();
  // }

  function getAnnotationsMap() {
    return annotationsMap;
  }
  //   return { reset, loadFile, getAnnotationsMap };
  // })();
  // window.UiEditor = window.SuitePDF.UiEditor;

  async function renderPage() {
    const { canvas, emptyMsg, pageLabel } = getEls();
    if (!canvas || !currentFile) return;

    try {
      const { getPdfJs, readFileAsArrayBuffer } = window.SuitePDF.PdfUtils || window.PdfUtils;
      const pdfjs = getPdfJs();
      if (!pdfjs) throw new Error("PDF.js não carregado.");

      const ab = await readFileAsArrayBuffer(currentFile);
      const pdf = await pdfjs.getDocument({ data: ab }).promise;
      totalPages = pdf.numPages;
      currentPage = Math.min(Math.max(1, currentPage), totalPages);

      const page = await pdf.getPage(currentPage);
      const viewport = page.getViewport({ scale: 1.15 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.display = "block";
      if (emptyMsg) emptyMsg.style.display = "none";

      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;

      // Salva cópia offscreen da página renderizada para redesenho rápido ao arrastar
      const offscreen = document.createElement("canvas");
      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      offscreen.getContext("2d").drawImage(canvas, 0, 0);
      baseImage = offscreen;

      redraw();
      if (pageLabel) pageLabel.textContent = `Página ${currentPage} de ${totalPages}`;
    } catch (err) {
      if (emptyMsg) {
        emptyMsg.textContent = "Erro ao carregar PDF: " + err.message;
        emptyMsg.style.display = "block";
      }
      canvas.style.display = "none";
    }
  }

  function reset() {
    currentFile = null;
    currentPage = 1;
    totalPages = 0;
    annotationsMap = {};
    baseImage = null;
    selectedItem = null;
    const { canvas, emptyMsg, pageLabel } = getEls();
    if (canvas) canvas.style.display = "none";
    if (emptyMsg) {
      emptyMsg.textContent = "Selecione um PDF acima para editar e anotar.";
      emptyMsg.style.display = "block";
    }
    if (pageLabel) pageLabel.textContent = "Página 0 de 0";
  }


  function loadFile(file) {
    const targetFile = file || window.SuitePDF?.getSelectedFiles?.()?.[0] || null;
    if (!targetFile) return reset();

    const isSame =
      currentFile &&
      currentFile.name === targetFile.name &&
      currentFile.size === targetFile.size &&
      baseImage !== null;

    if (!isSame) {
      currentFile = targetFile;
      currentPage = 1;
      annotationsMap = {};
      baseImage = null;
      selectedItem = null;
      renderPage();
    }
  }
  // function loadFile(file) {
  //   if (!file) return reset();
  //   const isSame = currentFile && currentFile.name === file.name && currentFile.size === file.size;
  //   if (!isSame) {
  //     reset();
  //     currentFile = file;
  //   }
  //   renderPage();
  // }

//   // Captura seleção/arraste de PDF mesmo se o app.js não chamar loadFile diretamente
//   document.addEventListener("change", (e) => {
//     if (e.target?.id === "fileInput" && e.target.files?.length > 0) {
//       const pdf = Array.from(e.target.files).find(
//         (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
//       );
//       if (pdf) {
//         currentFile = pdf;
//         const panel = document.getElementById("panel-editor");
//         if (panel && panel.style.display !== "none") loadFile(pdf);
//       }
//     }
//   });

//   document.addEventListener("drop", (e) => {
//     if (e.dataTransfer?.files?.length > 0) {
//       const pdf = Array.from(e.dataTransfer.files).find(
//         (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
//       );
//       if (pdf) {
//         currentFile = pdf;
//         const panel = document.getElementById("panel-editor");
//         if (panel && panel.style.display !== "none") loadFile(pdf);
//       }
//     }
//   });

//   const observer = new MutationObserver(() => {
//     const panel = document.getElementById("panel-editor");
//     if (panel && panel.style.display !== "none" && currentFile && !baseImage) {
//       renderPage();
//     }
//   });

//   setTimeout(() => {
//     const container = document.getElementById("panels-container") || document.body;
//     observer.observe(container, { attributes: true, subtree: true, attributeFilter: ["style", "class"] });
//   }, 500);

//   function getAnnotationsMap() {
//     return annotationsMap;
//   }

//   return { reset, loadFile, getAnnotationsMap };
// })();

// window.UiEditor = window.SuitePDF.UiEditor;
 // Escuta cliques nos botões da barra lateral para carregar o PDF já selecionado
  document.addEventListener("click", (e) => {
    const toolBtn = e.target.closest("[data-tool]");
    if (toolBtn && toolBtn.dataset.tool === "editor") {
      setTimeout(() => loadFile(), 50);
    }
  });

  // Captura seleção/arraste direto de PDF
  document.addEventListener("change", (e) => {
    if (e.target?.id === "fileInput" && e.target.files?.length > 0) {
      const pdf = Array.from(e.target.files).find(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (pdf) {
        currentFile = pdf;
        const panel = document.getElementById("panel-editor");
        if (panel && panel.style.display !== "none") loadFile(pdf);
      }
    }
  });

  document.addEventListener("drop", (e) => {
    if (e.dataTransfer?.files?.length > 0) {
      const pdf = Array.from(e.dataTransfer.files).find(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (pdf) {
        currentFile = pdf;
        const panel = document.getElementById("panel-editor");
        if (panel && panel.style.display !== "none") loadFile(pdf);
      }
    }
  });

  function getAnnotationsMap() {
    return annotationsMap;
  }

  return { reset, loadFile, getAnnotationsMap };
})();

window.UiEditor = window.SuitePDF.UiEditor;