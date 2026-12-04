window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.UiSign = (() => {
  let sigPad = null;
  let processedImageDataUrl = null;

  function init() {
    const sigCanvas = document.getElementById("sigCanvas");
    const btnClearSig = document.getElementById("btnClearSig");
    const PdfSign = window.SuitePDF.PdfSign || window.PdfSign;
    if (PdfSign && sigCanvas) {
      sigPad = PdfSign.initSignaturePad(sigCanvas, btnClearSig);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Delegação de eventos para alternar entre Desenhar / Imagem / Certificado
  document.addEventListener("change", (e) => {
    if (e.target && e.target.name === "sigMode") {
      const mode = e.target.value;
      const drawWrap = document.getElementById("sigDrawWrap");
      const imgWrap = document.getElementById("sigImageWrap");
      const certWrap = document.getElementById("sigCertWrap");
      const signerRow = document.getElementById("signerNameRow");

      if (drawWrap) drawWrap.style.display = mode === "draw" ? "flex" : "none";
      if (imgWrap) imgWrap.style.display = mode === "image" ? "block" : "none";
      if (certWrap) certWrap.style.display = mode === "cert" ? "block" : "none";
      // No modo certificado, o nome vem direto do titular do .pfx
      if (signerRow) signerRow.style.display = mode === "cert" ? "block" : "grid";
    }

    if (e.target && (e.target.id === "sigImageInput" || e.target.id === "sigRemoveBgCheck")) {
      updateSignatureImagePreview();
    }
  });

  document.addEventListener("click", (e) => {
    if (e.target && e.target.id === "btnRemoveSigImage") {
      const input = document.getElementById("sigImageInput");
      const box = document.getElementById("sigImagePreviewBox");
      const img = document.getElementById("sigImagePreview");
      if (input) input.value = "";
      processedImageDataUrl = null;
      if (img) img.src = "";
      if (box) box.style.display = "none";
    }
  });

  async function updateSignatureImagePreview() {
    const input = document.getElementById("sigImageInput");
    const box = document.getElementById("sigImagePreviewBox");
    const img = document.getElementById("sigImagePreview");
    const removeBgCheck = document.getElementById("sigRemoveBgCheck");

    const [imgFile] = input ? input.files : [];
    if (!imgFile) {
      processedImageDataUrl = null;
      if (box) box.style.display = "none";
      return;
    }

    const removeBg = removeBgCheck ? removeBgCheck.checked : false;
    processedImageDataUrl = await processSignatureImage(imgFile, removeBg);

    if (img && box) {
      img.src = processedImageDataUrl;
      box.style.display = "block";
    }
  }

  function processSignatureImage(file, removeWhiteBg) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);

        if (removeWhiteBg) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;
          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            if (lum > 215) data[i + 3] = 0;
            else if (lum > 175) data[i + 3] = Math.round(((215 - lum) / 40) * 255);
          }
          ctx.putImageData(imgData, 0, 0);
        }
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Falha ao processar imagem da assinatura."));
      };
      img.src = url;
    });
  }

  function getSignatureData() {
    const modeEl = document.querySelector('input[name="sigMode"]:checked');
    const sigMode = modeEl ? modeEl.value : "draw";
    const imgInput = document.getElementById("sigImageInput");
    const pfxInput = document.getElementById("pfxFileInput");

    return {
      sigMode,
      sigPad,
      sigImageFile: imgInput?.files?.[0] || null,
      sigProcessedDataUrl: processedImageDataUrl,
      pfxFile: pfxInput?.files?.[0] || null,
      password: document.getElementById("pfxPasswordInput")?.value || "",
      reason: document.getElementById("certReasonInput")?.value || "Assinado digitalmente",
      location: document.getElementById("certLocationInput")?.value || "Brasil",
      signerName: document.getElementById("signerName")?.value || "",
      pageTarget: document.getElementById("signPageTarget")?.value || "last",
      position: document.getElementById("signPosition")?.value || "bottom-center",
    };
  }

  return { getSignatureData };
})();

window.UiSign = window.SuitePDF.UiSign;
