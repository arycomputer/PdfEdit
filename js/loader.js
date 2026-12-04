const scripts = [
  'lib/pdf-lib.min.js',
  'lib/pdf.min.js',
  'lib/jszip.min.js',
  'js/pdf-utils.js',
  'js/pdf-services.js',
  'js/pdf-pages.js',
  'js/pdf-images.js',
  'js/pdf-split-size.js',
  'js/pdf-sign.js',
  'js/ui-thumbs.js',
  'js/ui-rotate.js',
  'js/menu.js',
  'js/app.js'
];

// Carrega um script individual e retorna uma Promise
function carregarScript(caminho) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = caminho;
    script.async = false; // Mantém a ordem de execução

    script.onload = () => resolve(caminho);
    script.onerror = () => reject(new Error(`Falha ao carregar: ${caminho}`));

    document.head.appendChild(script);
  });
}

async function iniciarAplicacao() {
  const loaderEl = document.getElementById('appLoader');
  const spinnerEl = document.getElementById('loaderSpinner');
  const statusEl = document.getElementById('loaderStatus');

  try {
    await Promise.all(scripts.map(carregarScript));

    if (typeof PDFLib === 'undefined') {
      throw new Error('Biblioteca PDFLib não foi inicializada.');
    }

    // Efeito suave ao sumir
    if (loaderEl) {
      loaderEl.style.opacity = '0';
      setTimeout(() => loaderEl.remove(), 300); // Remove do HTML após a transição
    }

    if (typeof iniciarApp === 'function') {
      iniciarApp();
    }

  } catch (erro) {
    console.error(erro);
    if (spinnerEl) spinnerEl.style.display = 'none'; // Esconde o spinner se falhar
    if (statusEl) {
      statusEl.textContent = `Erro ao iniciar: ${erro.message}`;
      statusEl.style.color = '#ff6b6b';
    }
  }
}

iniciarAplicacao();
