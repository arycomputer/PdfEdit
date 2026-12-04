window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfServices = (() => {
    const {
        getPdfJs,
        readFileAsArrayBuffer,
        resolveFilename,
        triggerDownload,
        applyMetadataCleanup
    } = window.SuitePDF.PdfUtils || window.PdfUtils;

    const PRESETS = {
        lossless: { mode: "lossless" },
        high: { mode: "raster", scale: 2.08, quality: 0.85 }, // ~150 DPI
        medium: { mode: "raster", scale: 1.66, quality: 0.70 }, // ~120 DPI
        low: { mode: "raster", scale: 1.33, quality: 0.50 }, // ~96 DPI
        extreme: { mode: "raster", scale: 1.00, quality: 0.35 }  // ~72 DPI
    };

    function parsePageRanges(rangeStr, totalPages) {
        const indices = new Set();
        if (!rangeStr || !rangeStr.trim()) {
            for (let i = 0; i < totalPages; i++) indices.add(i);
            return Array.from(indices);
        }

        const parts = rangeStr.split(",");
        for (const part of parts) {
            const trimmed = part.trim();
            if (trimmed.includes("-")) {
                const [startStr, endStr] = trimmed.split("-");
                const start = Math.max(1, parseInt(startStr, 10));
                const end = Math.min(totalPages, parseInt(endStr, 10));
                if (!isNaN(start) && !isNaN(end)) {
                    for (let p = start; p <= end; p++) indices.add(p - 1);
                }
            } else {
                const pageNum = parseInt(trimmed, 10);
                if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
                    indices.add(pageNum - 1);
                }
            }
        }
        return Array.from(indices).sort((a, b) => a - b);
    }

    async function renderRasterizedPdf(arrayBuffer, preset, grayscale) {
        const pdfjs = getPdfJs();
        if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada. Verifique a pasta libs.");

        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        const newPdf = await PDFLib.PDFDocument.create();

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: preset.scale });
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            await page.render({ canvasContext: ctx, viewport }).promise;

            if (grayscale) {
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imgData.data;
                for (let p = 0; p < data.length; p += 4) {
                    const avg = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
                    data[p] = data[p + 1] = data[p + 2] = avg;
                }
                ctx.putImageData(imgData, 0, 0);
            }

            const imgDataUrl = canvas.toDataURL("image/jpeg", preset.quality);
            const jpgImage = await newPdf.embedJpg(imgDataUrl);

            const origViewport = page.getViewport({ scale: 1.0 });
            const newPage = newPdf.addPage([origViewport.width, origViewport.height]);
            newPage.drawImage(jpgImage, {
                x: 0,
                y: 0,
                width: origViewport.width,
                height: origViewport.height,
            });
        }
        return newPdf;
    }

    async function buildOptimizedDoc(file, presetKey, grayscale = false, stripMeta = true) {
        const arrayBuffer = await PdfUtils.readFileAsArrayBuffer(file);
        const preset = PRESETS[presetKey];

        let doc;
        if (preset.mode === "lossless" && !grayscale) {
            doc = await PDFLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        } else {
            const activePreset = preset.mode === "lossless" ? PRESETS.high : preset;
            doc = await renderRasterizedPdf(arrayBuffer, activePreset, grayscale);
        }
        applyMetadataCleanup(doc, stripMeta);
        return doc;
    }

    async function optimizeFiles(files, { presetKey, grayscale, stripMeta, customName }, onProgress) {
        if (files.length === 1) {
            if (onProgress) onProgress("Otimizando PDF...");
            const [file] = files;
            const doc = await buildOptimizedDoc(file, presetKey, grayscale, stripMeta);
            const bytes = await doc.save({ useObjectStreams: true });
            const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_otimizado.pdf"), "pdf");
            triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
            return bytes.byteLength;
        }

        if (!window.JSZip) throw new Error("Biblioteca JSZip não carregada.");
        const zip = new JSZip();
        let totalBytes = 0;

        for (let i = 0; i < files.length; i++) {
            if (onProgress) onProgress(`Otimizando (${i + 1}/${files.length})...`);
            const file = files[i];
            const doc = await buildOptimizedDoc(file, presetKey, grayscale, stripMeta);
            const bytes = await doc.save({ useObjectStreams: true });
            totalBytes += bytes.byteLength;
            zip.file(file.name.replace(/\.pdf$/i, "_otimizado.pdf"), bytes);
        }

        if (onProgress) onProgress("Compactando ZIP...");
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const filename = resolveFilename(customName, "pdfs_otimizados.zip", "zip");
        triggerDownload(zipBlob, filename);
        return totalBytes;
    }

    async function mergeFiles(files, { presetKey, stripMeta, customName }, onProgress) {
        const mergedPdf = await PDFLib.PDFDocument.create();

        for (let i = 0; i < files.length; i++) {
            if (onProgress) onProgress(`Unindo (${i + 1}/${files.length})...`);
            const doc = await buildOptimizedDoc(files[i], presetKey, false, stripMeta);
            const pages = await mergedPdf.copyPages(doc, doc.getPageIndices());
            pages.forEach((p) => mergedPdf.addPage(p));
        }

        applyMetadataCleanup(mergedPdf, stripMeta);
        const bytes = await mergedPdf.save({ useObjectStreams: true });
        const filename = resolveFilename(customName, "documentos_unidos.pdf", "pdf");
        triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
        return bytes.byteLength;
    }

    async function extractOrRemovePages(file, { mode, rangeStr, stripMeta, customName }, onProgress) {
        if (!rangeStr || !rangeStr.trim()) throw new Error("Informe o intervalo de páginas (ex: 1-3, 5).");
        if (onProgress) onProgress("Processando páginas...");

        const ab = await readFileAsArrayBuffer(file);
        const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
        const total = srcDoc.getPageCount();
        const targetIndices = parsePageRanges(rangeStr, total);

        let finalIndices = [];
        if (mode === "keep") {
            finalIndices = targetIndices;
        } else {
            const removeSet = new Set(targetIndices);
            for (let i = 0; i < total; i++) {
                if (!removeSet.has(i)) finalIndices.push(i);
            }
        }

        if (finalIndices.length === 0) throw new Error("Nenhuma página restou após o filtro.");

        const outDoc = await PDFLib.PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, finalIndices);
        copied.forEach((p) => outDoc.addPage(p));
        applyMetadataCleanup(outDoc, stripMeta);

        const bytes = await outDoc.save({ useObjectStreams: true });
        const filename = resolveFilename(customName, file.name.replace(/\.pdf$/i, "_paginas.pdf"), "pdf");
        triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
        return bytes.byteLength;
    }

    async function splitPagesToZip(file, { stripMeta, customName }, onProgress) {
        if (!window.JSZip) throw new Error("Biblioteca JSZip não carregada.");
        if (onProgress) onProgress("Dividindo páginas...");

        const ab = await readFileAsArrayBuffer(file);
        const srcDoc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
        const total = srcDoc.getPageCount();
        const zip = new JSZip();
        const baseName = file.name.replace(/\.pdf$/i, "");
        let totalBytes = 0;

        for (let i = 0; i < total; i++) {
            const singleDoc = await PDFLib.PDFDocument.create();
            const [page] = await singleDoc.copyPages(srcDoc, [i]);
            singleDoc.addPage(page);
            applyMetadataCleanup(singleDoc, stripMeta);
            const bytes = await singleDoc.save({ useObjectStreams: true });
            totalBytes += bytes.byteLength;
            zip.file(`${baseName}_pag_${String(i + 1).padStart(3, "0")}.pdf`, bytes);
        }

        if (onProgress) onProgress("Compactando ZIP...");
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const filename = resolveFilename(customName, `${baseName}_dividido.zip`, "zip");
        triggerDownload(zipBlob, filename);
        return totalBytes;
    }

    async function renderPagePreview(file, pageNum, extraRotation, canvas) {
        const pdfjs = getPdfJs();
        if (!pdfjs) throw new Error("Biblioteca PDF.js não carregada. Verifique a pasta libs.");

        const ab = await readFileAsArrayBuffer(file);
        const pdf = await pdfjs.getDocument({ data: ab }).promise;
        const safePage = Math.min(Math.max(1, pageNum), pdf.numPages);
        const page = await pdf.getPage(safePage);

        const totalRotation = (page.rotate + extraRotation + 360) % 360;
        const viewport = page.getViewport({ scale: 0.9, rotation: totalRotation });
        const ctx = canvas.getContext("2d");

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.display = "block";

        await page.render({ canvasContext: ctx, viewport }).promise;
        return pdf.numPages;
    }

    async function rotatePagesWithMap(file, { rotationsMap, stripMeta, customName }, onProgress) {
        if (onProgress) onProgress("Aplicando rotações...");
        const ab = await readFileAsArrayBuffer(file);
        const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
        const total = doc.getPageCount();
        for (let i = 0; i < total; i++) {
            const extraAngle = rotationsMap[i + 1] || 0;
            if (extraAngle !== 0) {
                const page = doc.getPage(i);
                const currentRot = page.getRotation().angle;
                page.setRotation(PDFLib.degrees((currentRot + extraAngle + 360) % 360));
            }
        }
        applyMetadataCleanup(doc, stripMeta);
        const bytes = await doc.save({ useObjectStreams: true });
        const filename = resolveFilename(customName, file.name.replace(/.pdf$/i, "_girado.pdf"), "pdf");
        triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
        return bytes.byteLength;
    }
    async function stampPages(file, { wmText, addNumbers, stripMeta, customName }, onProgress) {
        if (onProgress) onProgress("Aplicando marcações...");
        const ab = await readFileAsArrayBuffer(file);
        const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
        const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const pages = doc.getPages();
        pages.forEach((page, idx) => {
            const { width, height } = page.getSize();
            if (wmText) {
                page.drawText(wmText, {
                    x: width * 0.15,
                    y: height * 0.45,
                    size: Math.min(width, height) * 0.06,
                    font,
                    color: PDFLib.rgb(0.6, 0.6, 0.6),
                    opacity: 0.3,
                    rotate: PDFLib.degrees(35),
                });
            }
            if (addNumbers) {
                const label = `Página ${idx + 1} de ${pages.length}`;
                page.drawText(label, {
                    x: width - 110,
                    y: 20,
                    size: 10,
                    font,
                    color: PDFLib.rgb(0.3, 0.3, 0.3),
                });
            }
        });
        applyMetadataCleanup(doc, stripMeta);
        const bytes = await doc.save({ useObjectStreams: true });
        const filename = resolveFilename(customName, file.name.replace(/.pdf$/i, "_marcado.pdf"), "pdf");
        triggerDownload(new Blob([bytes], { type: "application/pdf" }), filename);
        return bytes.byteLength;
    }

        return {
        optimizeFiles,
        mergeFiles,
        extractOrRemovePages,
        splitPagesToZip,
        renderPagePreview,
        rotatePagesWithMap,
        stampPages
    };
})();

window.PdfServices = window.SuitePDF.PdfServices;
