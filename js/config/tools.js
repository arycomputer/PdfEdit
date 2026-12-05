window.SuitePDF = window.SuitePDF || {};

window.SuitePDF.TOOLS = [
  {
    id: 'optimize',
    icone: '🗜️',
    nome: 'Otimizar PDF / Lote',
    titulo: 'Otimizar PDF / Lote',
    descricao: 'Reduza o tamanho de um ou vários arquivos PDF mantendo a legibilidade.',
    ativo: true
  },
  {
    id: 'merge',
    icone: '📑',
    nome: 'Juntar Documentos',
    titulo: 'Juntar Documentos',
    descricao: 'Combine vários PDFs em um único arquivo, com opção de página separadora.'
  },
  {
    id: 'extract',
    icone: '✂️',
    nome: 'Organizar / Excluir Páginas',
    titulo: 'Organizar / Excluir Páginas',
    descricao: 'Arraste as miniaturas para reordenar ou marque as páginas que deseja excluir.'
  },
  {
    id: 'split',
    icone: '🗂️',
    nome: 'Dividir por Página (ZIP)',
    titulo: 'Dividir por Página (ZIP)',
    descricao: 'Separe cada página do PDF em um arquivo individual compactado em ZIP.'
  },
  {
    id: 'splitsize',
    icone: '⚖️',
    nome: 'Dividir por Tamanho (MB)',
    titulo: 'Dividir por Tamanho (MB)',
    descricao: 'Fatie PDFs grandes em partes menores que o limite em MB na maior qualidade.'
  },
  {
    id: 'img2pdf',
    icone: '🖼️',
    nome: 'Imagens (JPG/PNG) → PDF',
    titulo: 'Imagens (JPG/PNG) → PDF',
    descricao: 'Converta várias fotos ou comprovantes em um único arquivo PDF.'
  },
  {
    id: 'pdf2img',
    icone: '📸',
    nome: 'PDF → Imagens (ZIP)',
    titulo: 'PDF → Imagens (ZIP)',
    descricao: 'Exporte todas as páginas do PDF como arquivos JPG ou PNG.'
  },
  {
    id: 'rotate',
    icone: '🔄',
    nome: 'Girar Páginas',
    titulo: 'Girar Páginas',
    descricao: 'Visualize cada página e ajuste a rotação antes de salvar.'
  },
  {
    id: 'stamp',
    icone: '💧',
    nome: "Marca d'Água & Nº Pág.",
    titulo: "Marca d'Água & Numeração",
    descricao: "Adicione texto diagonal de marca d'água e numeração no rodapé."
  },
  {
    id: 'sign',
    icone: '✍️',
    nome: 'Assinar PDF',
    titulo: 'Assinar PDF',
    descricao: 'Desenhe sua assinatura e aplique carimbo eletrônico com hash SHA-256.'
  },
  {
    id: 'validate',
    icone: '🛡️',
    nome: 'Validar Assinatura',
    titulo: 'Validar Assinatura',
    descricao: 'Inspecione assinaturas digitais embutidas, metadados e integridade do arquivo.'
  },
  {
    id: 'extracttext',
    icone: '📝',
    nome: 'Extrair Texto (.txt)',
    titulo: 'Extrair Texto do PDF',
    descricao: 'Extraia todo o texto selecionável do PDF para copiar ou salvar em .txt.'
  },
  {
    id: 'a4',
    icone: '📐',
    nome: 'Padronizar para A4',
    titulo: 'Padronizar Páginas para A4',
    descricao: 'Redimensiona e centraliza todas as páginas no formato A4.'
  },
  { id: 'redact', icone: '⬛', nome: 'Tarjar Dados (LGPD)', titulo: 'Tarjar Dados Sensíveis (LGPD)', descricao: 'Oculte dados confidenciais de forma irreversível.' },
  { id: 'compare', icone: '🔍', nome: 'Comparar PDFs', titulo: 'Comparar Dois PDFs', descricao: 'Destaca em vermelho qualquer diferença visual entre dois documentos.' },
  { id: 'editor', icone: '✏️', nome: 'Editar / Anotar PDF', titulo: 'Editar e Anotar PDF', descricao: 'Adicione textos, corretivo branco, marca-texto e formas diretamente nas páginas.' },
 {
    id: 'ocr',
    icone: '👁️',
    nome: 'OCR (PDF Pesquisável)',
    titulo: 'OCR — Tornar PDF Pesquisável',
    descricao: 'Reconhece texto em documentos digitalizados e cria camada selecionável para Ctrl+F e tribunais.'
  },
  {
  id: 'unlock',
  icone: '🔓',
  nome: 'Desbloquear PDF',
  titulo: 'Desbloquear / Remover Senha do PDF',
  descricao: 'Remove restrições de edição/impressão ou salva uma cópia sem senha de abertura.'
},
{
  id: 'unsign',
  icone: '✂️',
  nome: 'Remover Assinatura Digital',
  titulo: 'Remover Assinatura Digital do PDF',
  descricao: 'Remove certificados embutidos e bloqueios de assinatura para liberar o PDF.'
}

];
