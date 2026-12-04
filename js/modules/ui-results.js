window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiResults = (() => {
  const statsEl = document.getElementById("stats");
  const validationEl = document.getElementById("validationResult");

  function mostrarValidacao(report) {
    const badgeHtml = report.hasDigitalSig
      ? `<span class="sig-badge-ok">✅ Assinatura Digital embutida detectada no PDF</span>`
      : report.hasVisualStamp
        ? `<span class="sig-badge-ok">✍️ Carimbo de Assinatura Eletrônica detectado</span>`
        : `<span class="sig-badge-warn">⚠️ Nenhuma assinatura digital ICP/PKCS#7 detectada</span>`;

    validationEl.innerHTML = `${badgeHtml}<br>
      <strong>Arquivo:</strong> ${report.fileName} (${report.fileSizeKB} KB • ${report.pageCount} pág.)<br>
      ${report.signers.length ? `<strong>Signatário(s):</strong> ${report.signers.join(", ")}<br>` : ""}
      ${report.subFilters.length ? `<strong>Padrão / SubFilter:</strong> ${report.subFilters.join(", ")}<br>` : ""}
      ${report.reasons.length ? `<strong>Motivo:</strong> ${report.reasons.join(", ")}<br>` : ""}
      ${report.visualStampInfo ? `<strong>Registro Eletrônico:</strong> ${report.visualStampInfo}<br>` : ""}
      <strong>Hash SHA-256 de Integridade:</strong> ${report.sha256 || ""}`;

    validationEl.style.display = "block";
  }

  function mostrarEstatisticas(toolId, totalBefore, totalAfter) {
    const beforeKB = totalBefore / 1024;
    const afterKB = totalAfter / 1024;
    const diff = beforeKB > 0 ? (((beforeKB - afterKB) / beforeKB) * 100).toFixed(1) : 0;

    statsEl.innerHTML = `<strong>Operação concluída com sucesso!</strong><br>
      Tamanho Original: ${beforeKB.toFixed(1)} KB<br>
      Tamanho Final: ${afterKB.toFixed(1)} KB${
        toolId === "optimize" || toolId === "merge"
          ? `<br>Variação: ${diff >= 0 ? `-${diff}% (economia)` : `+${Math.abs(diff)}%`}`
          : ""
      }`;

    statsEl.style.display = "block";
  }

  function limpar() {
    if (statsEl) statsEl.style.display = "none";
    if (validationEl) validationEl.style.display = "none";
  }

  return { mostrarValidacao, mostrarEstatisticas, limpar };
})();
