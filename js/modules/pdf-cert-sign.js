window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.PdfCertSign = (() => {
  const {
    readFileAsArrayBuffer,
    resolveFilename,
    triggerDownload
  } = window.SuitePDF.PdfUtils || window.PdfUtils;

  const SIGNATURE_PLACEHOLDER_LENGTH = 16384; // Espaço reservado em hex para o PKCS#7

  // Lê o arquivo .pfx / .p12 e extrai certificado, chave privada e dados do titular
  async function parsePfxCertificate(pfxFile, password) {
    if (!window.forge) {
      throw new Error("Biblioteca forge.min.js não carregada. Adicione libs/forge.min.js.");
    }
    if (!pfxFile) throw new Error("Selecione o arquivo do certificado A1 (.pfx ou .p12).");
    if (!password) throw new Error("Digite a senha do certificado.");

    const ab = await readFileAsArrayBuffer(pfxFile);
    const binaryStr = new TextDecoder("latin1").decode(new Uint8Array(ab));

    let p12;
    try {
      const p12Asn1 = forge.asn1.fromDer(binaryStr);
      p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);
    } catch {
      throw new Error("Senha incorreta ou arquivo de certificado (.pfx/.p12) inválido.");
    }

    const certBags = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
    const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] || [];

    if (!certBags.length || !keyBags.length) {
      throw new Error("Certificado ou chave privada não encontrados dentro do arquivo.");
    }

    const cert = certBags[0].cert;
    const privateKey = keyBags[0].key;
    const allCerts = certBags.map((b) => b.cert);

    // Extrai o Common Name (CN) - ex: "JOAO DA SILVA:12345678900"
    const cnAttr = cert.subject.getField("CN");
    const commonName = cnAttr ? cnAttr.value : "Titular do Certificado";
    const issuerCn = cert.issuer.getField("CN")?.value || "Autoridade Certificadora";

    return {
      cert,
      privateKey,
      allCerts,
      commonName,
      issuerCn,
      validFrom: cert.validity.notBefore,
      validTo: cert.validity.notAfter
    };
  }

  // Assina o PDF criptograficamente (PKCS#7 detached + ByteRange)
  async function signPdfWithCert(pdfFile, { pfxFile, password, reason, location, pageTarget, position, customName }, onProgress) {
    if (onProgress) onProgress("Lendo certificado digital A1...");
    const certData = await parsePfxCertificate(pfxFile, password);

    if (new Date() > certData.validTo) {
      throw new Error(`Este certificado expirou em ${certData.validTo.toLocaleDateString("pt-BR")}.`);
    }

    if (onProgress) onProgress("Preparando estrutura de assinatura no PDF...");
    const ab = await readFileAsArrayBuffer(pdfFile);
    const doc = await PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
    const pages = doc.getPages();

    let targetIdx = pages.length - 1;
    if (pageTarget === "first") targetIdx = 0;
    const page = pages[targetIdx];

    // 1. Carimba o selo visual da assinatura digital na página escolhida
    const fontBold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const fontReg = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    const nowStr = new Date().toLocaleString("pt-BR");

    const boxW = 210;
    const boxH = 44;
    const { width } = page.getSize();
    let boxX = (width - boxW) / 2;
    if (position === "bottom-left") boxX = 36;
    else if (position === "bottom-right") boxX = width - boxW - 36;
    const boxY = 34;

    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxW,
      height: boxH,
      borderColor: PDFLib.rgb(0.1, 0.45, 0.25),
      borderWidth: 1,
      color: PDFLib.rgb(0.96, 0.99, 0.97),
    });

    page.drawText("ASSINADO DIGITALMENTE (ICP/PKCS#7)", {
      x: boxX + 8,
      y: boxY + 32,
      size: 6.5,
      font: fontBold,
      color: PDFLib.rgb(0.1, 0.45, 0.25),
    });

    page.drawText(certData.commonName.slice(0, 42), {
      x: boxX + 8,
      y: boxY + 21,
      size: 7.5,
      font: fontBold,
      color: PDFLib.rgb(0.1, 0.1, 0.1),
    });

    page.drawText(`Emissor: ${certData.issuerCn.slice(0, 36)}`, {
      x: boxX + 8,
      y: boxY + 12,
      size: 6,
      font: fontReg,
      color: PDFLib.rgb(0.3, 0.3, 0.3),
    });

    page.drawText(`Data/Hora: ${nowStr}`, {
      x: boxX + 8,
      y: boxY + 4,
      size: 6,
      font: fontReg,
      color: PDFLib.rgb(0.3, 0.3, 0.3),
    });

    // 2. Cria o objeto AcroForm / Signature Dictionary com placeholder de ByteRange
     const placeholderRange = new Array(4).fill(9999999999);
    placeholderRange[0] = 0;

    const sigDict = doc.context.obj({
      Type: "Sig",
      Filter: "Adobe.PPKLite",
      SubFilter: "adbe.pkcs7.detached",
      ByteRange: placeholderRange,
      Contents: PDFLib.PDFHexString.of(placeholderHex),
      Reason: PDFLib.PDFString.of(reason || "Assinatura Digital"),
      Location: PDFLib.PDFString.of(location || "Brasil"),
      Name: PDFLib.PDFString.of(certData.commonName),
      M: PDFLib.PDFString.fromDate(new Date()),
    });
    
    

    const sigDictRef = doc.context.register(sigDict);

    const widgetDict = doc.context.obj({
      Type: "Annot",
      Subtype: "Widget",
      FT: "Sig",
      Rect: [boxX, boxY, boxX + boxW, boxY + boxH],
      V: sigDictRef,
      T: PDFLib.PDFString.of(`Signature_${Date.now()}`),
      F: 4,
      P: page.ref,
    });

    const widgetRef = doc.context.register(widgetDict);
    page.node.addAnnot(widgetRef);

    // Registra no AcroForm do catálogo
    let acroForm = doc.catalog.lookupMaybe(PDFLib.PDFName.of("AcroForm"), PDFLib.PDFDict);
    if (!acroForm) {
      acroForm = doc.context.obj({ Fields: [], SigFlags: 3 });
      doc.catalog.set(PDFLib.PDFName.of("AcroForm"), doc.context.register(acroForm));
    } else {
      acroForm.set(PDFLib.PDFName.of("SigFlags"), PDFLib.PDFNumber.of(3));
    }
    const fields = acroForm.lookup(PDFLib.PDFName.of("Fields"), PDFLib.PDFArray);
    fields.push(widgetRef);

    // Salva sem ObjectStreams para manter o ByteRange linear e compatível com validadores
    const pdfBytes = await doc.save({ useObjectStreams: false });

    if (onProgress) onProgress("Calculando assinatura criptográfica RSA-SHA256...");
    const signedBytes = injectPkcs7Signature(pdfBytes, certData);

    const filename = resolveFilename(
      customName,
      pdfFile.name.replace(/\.pdf$/i, "_assinado_digital.pdf"),
      "pdf"
    );
    triggerDownload(new Blob([signedBytes], { type: "application/pdf" }), filename);
    return signedBytes.byteLength;
  }

  // Localiza o placeholder no buffer, ajusta o ByteRange real e grava o PKCS#7 em hex
  function injectPkcs7Signature(pdfBytes, certData) {
    const decoder = new TextDecoder("latin1");
    const encoder = new TextEncoder();
    let pdfStr = decoder.decode(pdfBytes);

    const byteRangePlaceholder = "/ByteRange [ 0 9999999999 9999999999 9999999999 ]";
    const brIndex = pdfStr.indexOf(byteRangePlaceholder);
    if (brIndex === -1) {
      throw new Error("Falha ao localizar ByteRange no PDF gerado.");
    }

    const contentsTag = `<${"0".repeat(SIGNATURE_PLACEHOLDER_LENGTH)}>`;
    const contentsStart = pdfStr.indexOf(contentsTag, brIndex);
    if (contentsStart === -1) {
      throw new Error("Falha ao localizar campo Contents da assinatura.");
    }

    const contentsEnd = contentsStart + contentsTag.length;
    const byteRange = [
      0,
      contentsStart,
      contentsEnd,
      pdfBytes.length - contentsEnd
    ];

    const newByteRangeStr = `/ByteRange [ ${byteRange.join(" ")} ]`.padEnd(byteRangePlaceholder.length, " ");
    pdfStr = pdfStr.slice(0, brIndex) + newByteRangeStr + pdfStr.slice(brIndex + byteRangePlaceholder.length);

    // Extrai exatamente os bytes cobertos pelo ByteRange (antes de < e depois de >)
    const part1 = pdfStr.slice(0, contentsStart);
    const part2 = pdfStr.slice(contentsEnd);
    const signedContentBinary = part1 + part2;

    // Monta o envelope PKCS#7 detached via node-forge
    const p7 = forge.pkcs7.createSignedData();
    p7.content = forge.util.createBuffer(signedContentBinary, "binary");

    certData.allCerts.forEach((c) => p7.addCertificate(c));

    p7.addSigner({
      key: certData.privateKey,
      certificate: certData.cert,
      digestAlgorithm: forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
        { type: forge.pki.oids.messageDigest },
        { type: forge.pki.oids.signingTime, value: new Date() }
      ]
    });

    p7.sign({ detached: true });

    const derBytes = forge.asn1.toDer(p7.toAsn1()).getBytes();
    const hexSig = forge.util.bytesToHex(derBytes).toUpperCase();

    if (hexSig.length > SIGNATURE_PLACEHOLDER_LENGTH) {
      throw new Error("Cadeia do certificado excede o espaço reservado na assinatura.");
    }

    const paddedHex = hexSig.padEnd(SIGNATURE_PLACEHOLDER_LENGTH, "0");
    const finalPdfStr = part1 + `<${paddedHex}>` + part2;

    // Converte string Latin1 de volta para Uint8Array preservando cada byte exatamente
    const out = new Uint8Array(finalPdfStr.length);
    for (let i = 0; i < finalPdfStr.length; i++) {
      out[i] = finalPdfStr.charCodeAt(i) & 0xff;
    }
    return out;
  }

  return {
    parsePfxCertificate,
    signPdfWithCert
  };
})();

window.PdfCertSign = window.SuitePDF.PdfCertSign;
