window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiNavigation = (() => {
  const menuContainer = document.getElementById("toolMenu");
  const titleEl = document.getElementById("toolTitle");
  const descEl = document.getElementById("toolDesc");
  const fileInput = document.getElementById("fileInput");

  function init(onToolChange) {
    renderizarMenu();
    configurarCliques(onToolChange);
  }

  function renderizarMenu() {
    if (!menuContainer) return;
    menuContainer.innerHTML = window.SuitePDF.TOOLS.map((item) => `
      <button type="button" class="tool-btn ${item.ativo ? 'active' : ''}" data-tool="${item.id}">
        <span class="icon">${item.icone}</span>
        <span>${item.nome}</span>
      </button>
    `).join('');
  }

  function configurarCliques(onToolChange) {
    if (!menuContainer) return;

    menuContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".tool-btn");
      if (!btn) return;

      const toolId = btn.dataset.tool;

      // 1. Atualiza botão ativo
      menuContainer.querySelectorAll(".tool-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      // 2. Atualiza filtro do input de arquivo
      if (fileInput) {
        fileInput.setAttribute("accept", toolId === "img2pdf" ? "image/*" : ".pdf,application/pdf");
      }

      // 3. Atualiza título e descrição
      const toolConfig = window.SuitePDF.TOOLS.find((t) => t.id === toolId);
      if (titleEl) titleEl.textContent = toolConfig ? toolConfig.titulo : "Suíte PDF";
      if (descEl) descEl.textContent = toolConfig ? toolConfig.descricao : "";

      // 4. Alterna os painéis visíveis
      document.querySelectorAll(".tool-panel").forEach((p) => (p.style.display = "none"));
      const activePanel = document.getElementById(`panel-${toolId}`);
      if (activePanel) activePanel.style.display = "block";

      // 5. Avisa o app.js que a ferramenta mudou
      if (typeof onToolChange === "function") {
        onToolChange(toolId);
      }
    });
  }

  return { init };
})();
