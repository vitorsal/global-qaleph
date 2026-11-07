/**
 * theme.js — Toggle claro/escuro (padrão Connected Papers)
 *
 * Aplica filter: invert(90%) no elemento <html> para dark mode sem
 * reescrever variáveis de cor. Carregado no <head> para evitar FOUC.
 *
 * Ícone: ☾ (modo claro → oferta de escuro) | ☀ (modo escuro → oferta de claro)
 */

// O original tinha aqui um redirect que mandava para `pos-ufg.com` qualquer
// hostname que não fosse ele — feito para recolher domínios antigos do portal
// da UFG. Saiu na separação: este código passou a servir `global.qaleph.com`, e
// o redirect jogaria o produto inteiro de volta no portal a cada carregamento.
// Não se troca o alvo por `global.qaleph.com`: um domínio próprio de cliente
// (white-label) tem de continuar servindo, e é justamente o que um redirect de
// hostname impede.

// ─── Aplica o tema IMEDIATAMENTE ao carregar (anti-FOUC) ─────────────────────
// document.documentElement existe antes do <body> ser parseado.
(function () {
    if (localStorage.getItem('daf-theme') === 'dark') {
        document.documentElement.classList.add('darkmode');
    }
})();

// ─── Atualiza o ícone conforme o tema atual ───────────────────────────────────
function _updateThemeIcon() {
    const icon = document.getElementById('theme-icon');
    if (!icon) return;
    const isDark = document.documentElement.classList.contains('darkmode');
    icon.innerHTML = isDark
        ? '<i class="fi fi-rr-sun" aria-hidden="true"></i>'
        : '<i class="fi fi-rr-moon" aria-hidden="true"></i>';
}

// ─── Função global chamada pelo botão no header ───────────────────────────────
window.toggleTheme = function () {
    document.documentElement.classList.toggle('darkmode');
    const isDark = document.documentElement.classList.contains('darkmode');
    localStorage.setItem('daf-theme', isDark ? 'dark' : 'light');
    _updateThemeIcon();
};

// Atualiza o ícone assim que o DOM estiver pronto
document.addEventListener('DOMContentLoaded', _updateThemeIcon);
