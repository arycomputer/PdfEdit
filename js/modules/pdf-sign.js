window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfSign = (() => {
  const {
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  function initSignaturePad(canvas, clearBtn) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0a2540";

    let drawing = false;
    let hasStrokes = false;

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    function start(e) {
      e.preventDefault();
      drawing = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }

    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      hasStrokes = true;
    }

    function end() {
      drawing = false;
    }

    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);

    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", end);

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        hasStrokes = false;
      });
    }

    return {
      isEmpty: () => !hasStrokes,
      toDataURL: () => canvas.toDataURL("image/png")
    };
  }

  async function computeSha256(arrayBuffer) {
    if (!window.crypto || !window.crypto.subtle) {
      return "Indisponível neste contexto (file://)";
    }
    const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function convertImageToPngBytes(file) {
    const pngDataUrl = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        c.getContext("2d").drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/png"));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Imagem de assinatura inválida."));
      };
      img.src = url;
    });
    return await fetch(pngDataUrl).then((r) => r.arrayBuffer());
  }

  async function signPdf(file, { sigMode, sigPad, sigImageFile, sigProcessedDataUrl, signerName, pageTarget, position, customName }, onProgress) {
    if (sigMode === "draw" && (!sigPad || sigPad.isEmpty())) {
      throw new Error("Desenhe sua assinatura no quadro antes de assinar.");
    }
    if (sigMode === "image" && !sigImageFile && !sigProcessedDataUrl) {
      throw new Error("Selecione uma imagem (PNG ou JPG) da sua assinatura.");
    }
    if (onProgress) onProgress("Aplicando assinatura eletrônica...");

    const ab = await readFileAsArrayBuffer(file);
    const docHash = await computeSha256(ab);
    const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });

    let sigImage;
    if (sigMode === "image") {
      if (sigProcessedDataUrl) {
        const pngBytes = await fetch(sigProcessedDataUrl).then((r) => r.arrayBuffer());
        sigImage = await doc.embedPng(pngBytes);
      } else {
        const imgBytes = await readFileAsArrayBuffer(sigImageFile);
        const isPng = sigImageFile.type === "image/png" || sigImageFile.name.toLowerCase().endsWith(".png");
        try {
          sigImage = isPng ? await doc.embedPng(imgBytes) : await doc.embedJpg(imgBytes);
        } catch {
          const fallbackBytes = await convertImageToPngBytes(sigImageFile);
          sigImage = await doc.embedPng(fallbackBytes);
        }
      }
    } else {
      const sigPngBytes = await fetch(sigPad.toDataURL()).then((r) => r.arrayBuffer());
      sigImage = await doc.embedPng(sigPngBytes);
    }

    const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    const pages = doc.getPages();

    let targetIndices = [];
    if (pageTarget === "first") targetIndices =[0];
    else if (pageTarget === "last") targetIndices = [pages.length - 1];
    else targetIndices = pages.map((_, idx) => idx);

    const nowStr = new Date().toLocaleString("pt-BR");
    const nameLabel = (signerName || "").trim() || "Assinado eletronicamente";
    const metaStamp = `${nameLabel} • ${nowStr}`;
    const hashStamp = `SHA-256 orig: ${docHash.slice(0, 24)}...`;

    // Mantém a proporção original da assinatura dentro de uma caixa de 160x48
    const maxW = 160;
    const maxH = 48;
    const ratio = Math.min(maxW / sigImage.width, maxH / sigImage.height, 1);
    const drawW = sigImage.width * ratio;
    const drawH = sigImage.height * ratio;
    const blockW = Math.max(drawW, 145);

    targetIndices.forEach((idx) => {
      const page = pages[idx];
      const { width } = page.getSize();

      let blockX = (width - blockW) / 2;
      if (position === "bottom-left") blockX = 36;
      else if (position === "bottom-right") blockX = width - blockW - 36;

      const imgX = blockX + (blockW - drawW) / 2;
      const y = 38;

      page.drawImage(sigImage, { x: imgX, y: y + 14, width: drawW, height: drawH });
      page.drawLine({
        start: { x: blockX, y: y + 13 },
        end: { x: blockX + blockW, y: y + 13 },
        thickness: 0.7,
        color: PDFLib.rgb(0.4, 0.4, 0.4),
      });
      page.drawText(metaStamp, {
        x: blockX,
        y: y + 4,
        size: 6.5,
        font,
        color: PDFLib.rgb(0.25, 0.25, 0.25),
      });
      page.drawText(hashStamp, {
        x: blockX,
        y: y - 4,
        size: 5.5,
        font,
        color: PDFLib.rgb(0.45, 0.45, 0.45),
      });
    });

    doc.setSubject(`Assinado eletronicamente por ${nameLabel} em ${nowStr} | SHA256:${docHash}`);

    const bytes = await doc.save({ useObjectStreams: true });
    const filename = resolveFilename(
      customName,
      file.name.replace(/\.pdf$/i, "_assinado.pdf"),
      "pdf"
    );
    triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
    return bytes.byteLength;
  }

  async function inspectSignatures(file) {
    const ab = await readFileAsArrayBuffer(file);
    const sha256 = await computeSha256(ab);

    const rawText = new TextDecoder("latin1").decode(new Uint8Array(ab));
    const hasSigDict = /\/Type\s*\/Sig\b/.test(rawText);
    const hasByteRange = /\/ByteRange\s*\[/.test(rawText);
    const subFilters = [...rawText.matchAll(/\/SubFilter\s*\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]);
    const names = [...rawText.matchAll(/\/Name\s*\(([^)]+)\)/g)].map((m) => m[1]);
    const reasons = [...rawText.matchAll(/\/Reason\s*\(([^)]+)\)/g)].map((m) => m[1]);

    const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
    const subject = doc.getSubject() || "";
    const hasVisualStamp = subject.includes("Assinado eletronicamente por");

    return {
      fileName: file.name,
      fileSizeKB: (file.size / 1024).toFixed(1),
      pageCount: doc.getPageCount(),
      hasDigitalSig: hasSigDict || hasByteRange,
      subFilters: [...new Set(subFilters)],
      signers: [...new Set(names)],
      reasons: [...new Set(reasons)],
      hasVisualStamp,
      visualStampInfo: hasVisualStamp ? subject : null,
      sha256
    };
  }

  return {
    initSignaturePad,
    signPdf,
    inspectSignatures
  };
})();

window.PdfSign = window.SuitePDF.PdfSign;
