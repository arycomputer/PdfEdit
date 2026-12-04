window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiThumbs = (() => {
  let pageThumbnails = [];
  let draggedIndex = null;

  const grid = document.getElementById("thumbGrid");
  const btnSelectAll = document.getElementById("btnSelectAllKeep");
  const btnInvert = document.getElementById("btnInvertSelection");

  if (btnSelectAll) {
    btnSelectAll.addEventListener("click", () => {
      pageThumbnails.forEach((t) => (t.excluded = false));
      render();
    });
  }

  if (btnInvert) {
    btnInvert.addEventListener("click", () => {
      pageThumbnails.forEach((t) => (t.excluded = !t.excluded));
      render();
    });
  }

  function reset() {
    pageThumbnails = [];
    render();
  }

  async function load(file) {
    if (!file) {
      reset();
      return;
    }
    if (pageThumbnails.length > 0) {
      render();
      return;
    }

    grid.innerHTML = `<p class="hint" style="grid-column:1/-1; text-align:center; margin:20px 0;">Gerando miniaturas das páginas...</p>`;
    try {
      const pagesModule = window.SuitePDF.PdfPages || window.PdfPages;
      pageThumbnails = await pagesModule.generateThumbnails(file);
      render();
    } catch (err) {
      grid.innerHTML = `<p class="hint" style="grid-column:1/-1; color:#ff3b30;">Erro ao gerar miniaturas: ${err.message}</p>`;
    }
  }

  function render() {
    if (!grid) return;
    if (pageThumbnails.length === 0) {
      grid.innerHTML = `<p class="hint" style="grid-column:1/-1; text-align:center; margin:20px 0;">Selecione um PDF acima para visualizar e organizar as páginas.</p>`;
      return;
    }

    grid.innerHTML = "";
    pageThumbnails.forEach((thumb, idx) => {
      const card = document.createElement("div");
      card.className = `thumb-card ${thumb.excluded ? "excluded" : ""}`;
      card.draggable = true;

      card.addEventListener("dragstart", () => {
        draggedIndex = idx;
        card.classList.add("dragging");
      });
      card.addEventListener("dragend", () => {
        draggedIndex = null;
        card.classList.remove("dragging");
      });
      card.addEventListener("dragover", (e) => e.preventDefault());
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === idx) return;
        const [moved] = pageThumbnails.splice(draggedIndex, 1);
        pageThumbnails.splice(idx, 0, moved);
        render();
      });

      card.appendChild(thumb.canvas);

      const footer = document.createElement("div");
      footer.className = "thumb-footer";

      const nav = document.createElement("div");
      nav.className = "thumb-nav";

      const btnLeft = document.createElement("button");
      btnLeft.type = "button";
      btnLeft.className = "icon-btn";
      btnLeft.textContent = "←";
      btnLeft.disabled = idx === 0;
      btnLeft.addEventListener("click", (e) => {
        e.stopPropagation();
        [pageThumbnails[idx - 1], pageThumbnails[idx]] = [pageThumbnails[idx], pageThumbnails[idx - 1]];
        render();
      });

      const label = document.createElement("span");
      label.textContent = `Pág. ${thumb.pageNumber}`;

      const btnRight = document.createElement("button");
      btnRight.type = "button";
      btnRight.className = "icon-btn";
      btnRight.textContent = "→";
      btnRight.disabled = idx === pageThumbnails.length - 1;
      btnRight.addEventListener("click", (e) => {
        e.stopPropagation();
        [pageThumbnails[idx], pageThumbnails[idx + 1]] = [pageThumbnails[idx + 1], pageThumbnails[idx]];
        render();
      });

      nav.append(btnLeft, label, btnRight);

      const excludeLabel = document.createElement("label");
      excludeLabel.className = "thumb-exclude-label";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = thumb.excluded;
      checkbox.addEventListener("change", () => {
        thumb.excluded = checkbox.checked;
        card.classList.toggle("excluded", thumb.excluded);
      });

      const spanTxt = document.createElement("span");
      spanTxt.textContent = "Excluir";

      excludeLabel.append(checkbox, spanTxt);
      footer.append(nav, excludeLabel);
      card.appendChild(footer);
      grid.appendChild(card);
    });
  }

  function getKeptIndices() {
    return pageThumbnails.filter((t) => !t.excluded).map((t) => t.originalIndex);
  }

  return { reset, load, getKeptIndices };
})();

window.UiThumbs = window.SuitePDF.UiThumbs;