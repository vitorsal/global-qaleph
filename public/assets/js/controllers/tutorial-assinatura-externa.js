
document.addEventListener('DOMContentLoaded', () => {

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

  const printBtn = document.getElementById('btn-imprimir-tutorial');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  const externalLinks = document.querySelectorAll('a[target="_blank"]');
  externalLinks.forEach((a) => {
    if (!a.getAttribute('rel')) {
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });
});
