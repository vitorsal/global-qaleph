/**
 * tutorial-assinatura-externa.js
 * Interatividades para a página de tutorial de assinatura como usuário externo no SEI-UFG.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Toast de notificação para ações na tela
  const toast = document.createElement('div');
  toast.className = 'mail-copy-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);

  let toastTimer = null;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  // 2. Facilitador de cópia de e-mail de suporte ao clicar segurando Shift ou clicando duas vezes
  const mailLinks = document.querySelectorAll('.card a.mail');
  mailLinks.forEach((link) => {
    link.setAttribute('title', 'Clique para abrir o cliente de e-mail ou dê dois cliques para copiar');
    link.addEventListener('dblclick', (e) => {
      e.preventDefault();
      const email = link.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(() => {
          showToast(`E-mail copiado: ${email}`);
        }).catch(() => {
          showToast(email);
        });
      }
    });
  });

  // 3. Botão de impressão do tutorial no topo
  const printBtn = document.getElementById('btn-imprimir-tutorial');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // 4. Marcação de links externos com atributos de segurança e acessibilidade
  const externalLinks = document.querySelectorAll('a[target="_blank"]');
  externalLinks.forEach((a) => {
    if (!a.getAttribute('rel')) {
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });
});

