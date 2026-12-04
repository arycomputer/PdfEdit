const ferramentas = [
  { id: 'optimize', icone: '🗜️', nome: 'Otimizar PDF / Lote', ativo: true },
  { id: 'merge', icone: '📑', nome: 'Juntar Documentos' },
  { id: 'extract', icone: '✂️', nome: 'Organizar / Excluir Páginas' },
  { id: 'split', icone: '🗂️', nome: 'Dividir por Página (ZIP)' },
  { id: 'splitsize', icone: '⚖️', nome: 'Dividir por Tamanho (MB)' },
  { id: 'img2pdf', icone: '🖼️', nome: 'Imagens (JPG/PNG) → PDF' },
  { id: 'pdf2img', icone: '📸', nome: 'PDF → Imagens (ZIP)' },
  { id: 'rotate', icone: '🔄', nome: 'Girar Páginas' },
  { id: 'stamp', icone: '💧', nome: "Marca d'Água & Nº Pág." },
  { id: 'sign', icone: '✍️', nome: 'Assinar PDF' },
  { id: 'validate', icone: '🛡️', nome: 'Validar Assinatura' },
  { id:'extracttext', icone:"", nome: ''}
];

const menuContainer = document.getElementById('toolMenu');

ferramentas.forEach((item) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = item.ativo ? 'tool-btn active' : 'tool-btn';
  btn.dataset.tool = item.id; // Equivalente ao data-tool="..."

  btn.innerHTML = `
    <span class="icon">${item.icone}</span>
    <span>${item.nome}</span>
  `;

  menuContainer.appendChild(btn);
});