# PdfEdit

# 📄 Suíte PDF Portátil (100% Offline)

Aplicação web portátil e modular para edição, otimização, conversão, comparação e assinatura de arquivos PDF diretamente no navegador — **sem envio de arquivos para servidores externos**, garantindo total privacidade e conformidade com a LGPD.

---

## ✨ Funcionalidades

| Ferramenta | Descrição |
| :--- | :--- |
| **🗜️ Otimizar PDF / Lote** | Reduz o tamanho de um ou vários PDFs (gerando `.zip` em lote), com níveis de DPI/compressão, modo sem perda e conversão opcional para **Escala de Cinza (Preto e Branco)**. |
| **📑 Juntar Documentos** | Une vários PDFs na ordem desejada (com setas `↑`/`↓`) e permite inserir **páginas em branco** ou **folhas de rosto** automáticas entre cada documento. |
| **✂️ Organizar / Excluir Páginas** | Exibe miniaturas (*thumbnails*) de todas as páginas com suporte a **arrastar e soltar** para reordenar e seletor individual para excluir páginas indesejadas. |
| **🗂️ Dividir por Página (ZIP)** | Separa cada página do PDF em um arquivo individual compactado em um único pacote `.zip`. |
| **⚖️ Dividir por Tamanho (MB)** | Fatia documentos grandes em volumes menores que o limite escolhido (ex.: **1,5 MB, 3 MB, 5 MB** para PJe/e-SAJ ou valor personalizado), ajustando a qualidade automaticamente para manter a maior nitidez possível. |
| **🖼️ Imagens (JPG/PNG) → PDF** | Converte várias fotos, recibos ou comprovantes em um único arquivo PDF, com ajuste automático ao padrão **A4** ou mantendo o tamanho original. |
| **📸 PDF → Imagens (ZIP)** | Exporta todas as páginas de um PDF como imagens **JPEG** ou **PNG** (100, 150 ou 216 DPI) dentro de um `.zip`. |
| **📐 Padronizar para A4** | Redimensiona e centraliza páginas de tamanhos variados para o padrão A4 (retrato, paisagem ou automático). |
| **🔄 Girar Páginas** | Prévia visual página a página com botões de rotação individual (`-90°` / `+90°`) ou global (`Todas`). |
| **💧 Marca d'Água & Nº Pág.** | Insere texto diagonal translúcido (ex.: *CONFIDENCIAL*) e numeração automática no rodapé (`Página X de Y`). |
| **⬛ Tarjar Dados (LGPD)** | Permite desenhar tarjas pretas sobre informações sensíveis e achata o documento (*rasterização*), impedindo que os dados sejam copiados ou extraídos por baixo. |
| **✏️ Editar / Anotar PDF** | Editor visual interativo para inserir e arrastar textos (duplo clique para editar), inserir e redimensionar imagens, aplicar corretivo branco, marca-texto, caixas e desenho livre. |
| **🔍 Comparar PDFs** | Compara dois documentos página a página, destaca em **vermelho** qualquer alteração visual/textual e permite exportar um **Relatório Comparativo em PDF**. |
| **📝 Extrair Texto (.txt)** | Extrai automaticamente em segundo plano todo o texto selecionável do PDF para copiar ou baixar em `.txt`. |
| **✍️ Assinar PDF** | Suporta 3 modos de assinatura: **Desenhar na tela**, **Enviar imagem** (com remoção automática de fundo branco) e **Certificado Digital A1 (`.pfx` / `.p12`)** no padrão `adbe.pkcs7.detached`. |
| **🛡️ Validar Assinatura** | Inspeciona dicionários de assinatura digital (`/Type /Sig`, `/ByteRange`, `/SubFilter`), carimbos eletrônicos e calcula o **Hash SHA-256** de integridade do arquivo. |

### Recursos Globais
* **Limpeza de Metadados:** Remove automaticamente informações ocultas de autor, software criador e datas ao salvar.
* **Renomeação Rápida:** Campo opcional para definir o nome do arquivo final antes do download.

---

## 📁 Estrutura de Arquivos

```text
pdfedit/
├── index.html               # Estrutura principal e barra lateral (Sidebar)
├── style.css                # Estilos responsivos (layout desktop)
├── manifest.json            # Configuração PWA (instalação como Web App)
├── Iniciar Suite PDF.bat    # Atalho clicável para Windows
├── Iniciar Suite PDF.command # Atalho clicável para macOS
├── README.md                # Documentação do projeto
│
├── libs/                    # Bibliotecas de terceiros (100% locais/offline)
│   ├── pdf-lib.min.js       # Criação e manipulação estrutural de PDF
│   ├── pdf.min.js           # Renderização e leitura de texto (PDF.js)
│   ├── pdf.worker.min.js    # Worker complementar do PDF.js
│   ├── jszip.min.js         # Compactação de arquivos .zip em lote
│   └── forge.min.js         # Criptografia PKCS#7 e leitura de certificados A1
│
├── panels/                  # Fragmentos HTML carregados dinamicamente
│   ├── optimize.html
│   ├── merge.html
│   ├── extract.html
│   ├── split.html
│   ├── splitsize.html
│   ├── img2pdf.html
│   ├── pdf2img.html
│   ├── a4.html
│   ├── rotate.html
│   ├── stamp.html
│   ├── redact.html
│   ├── editor.html
│   ├── compare.html
│   ├── extracttext.html
│   ├── sign.html
│   └── validate.html
│
└── js/ (ou raiz)            # Módulos sob o namespace window.SuitePDF
    ├── pdf-utils.js         # Utilitários compartilhados (leitura, download, metadados)
    ├── pdf-services.js      # Otimização, divisão por página, rotação e marca d'água
    ├── pdf-pages.js         # Miniaturas e reconstrução por ordem de páginas
    ├── pdf-images.js        # Conversão Imagens <-> PDF
    ├── pdf-split-size.js    # Divisão inteligente por tamanho (MB) e separadores
    ├── pdf-a4.js            # Padronização de dimensões para A4
    ├── pdf-redact.js        # Aplicação permanente de tarjas LGPD
    ├── pdf-editor.js        # Gravação vetorial de textos, imagens e formas
    ├── pdf-compare.js       # Comparação pixel a pixel e relatório PDF
    ├── pdf-text.js          # Extração de texto selecionável
    ├── pdf-sign.js          # Assinatura visual e validação estrutural/SHA-256
    ├── pdf-cert-sign.js     # Assinatura digital criptográfica A1 (.pfx/.p12)
    ├── ui-thumbs.js         # Interface drag-and-drop de miniaturas
    ├── ui-rotate.js         # Interface de prévia de rotação
    ├── ui-redact.js         # Interface de desenho de tarjas
    ├── ui-editor.js         # Interface interativa do editor (arraste/redimensionamento)
    ├── ui-compare.js        # Interface de comparação visual
    ├── ui-text.js           # Interface automática de extração de texto
    ├── ui-sign.js           # Interface de assinatura (canvas, imagem transparente e A1)
    ├── tool-runner.js       # Roteador central de execução das ferramentas
    └── app.js               # Orquestrador principal da aplicação
```

---

## 🚀 Como Executar

Como a aplicação carrega os painéis da pasta `panels/` dinamicamente, ela deve ser aberta através de um servidor HTTP local (`localhost`):

### No Windows
1. Dê um duplo clique no arquivo **`Iniciar Suite PDF.bat`**.
2. O navegador abrirá automaticamente em `http://localhost:8765`.
*(Requer Python 3 instalado ou a extensão **Live Server** no VS Code).*

### No macOS
1. Na primeira vez, abra o Terminal na pasta do projeto e dê permissão ao atalho:
   ```bash
   chmod +x "Iniciar Suite PDF.command"
   ```
2. Dê um duplo clique em **`Iniciar Suite PDF.command`** no Finder (você pode arrastá-lo para a Dock).
3. O Safari ou Chrome abrirá automaticamente em `http://localhost:8765`.

---

## 📱 Instalar como Aplicativo Desktop (Sem Barra de Endereços)

Com o endereço `http://localhost:8765` aberto:
* **Google Chrome / Microsoft Edge:** Clique no ícone **Instalar Aplicativo** no canto direito da barra de endereços e confirme em **Instalar**.
* **Safari (macOS Sonoma ou superior):** No menu superior, acesse **Arquivo > Adicionar à Dock...**.

---

## 🔒 Observações Técnicas e de Segurança

* **Privacidade:** Todo o processamento ocorre na memória RAM do navegador. Nenhum documento, imagem, senha ou certificado `.pfx` é enviado pela internet.
* **Certificados Digitais:** O módulo de assinatura digital suporta certificados **A1 (arquivo `.pfx` ou `.p12`)**. Certificados **A3** (token USB/cartão inteligente) exigem assinadores nativos do sistema operacional (como PJeOffice ou Assinador Serpro) devido às restrições de hardware dos navegadores.
* **PDFs Digitalizados (Imagem):** A ferramenta *Extrair Texto* lê camadas de texto selecionável existentes no PDF; documentos escaneados sem camada OCR prévia não possuem texto selecionável embutido.
