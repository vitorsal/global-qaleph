
(function () {
    if (localStorage.getItem('daf-theme') === 'dark') {
        document.documentElement.classList.add('darkmode');
    }
    // Sidebar recolhida antes da 1ª pintura (o nav.js só monta a sidebar no DOMContentLoaded):
    // evita o layout shift do <main> quando a largura muda depois. Mantido em sincronia pelo
    // toggle de ui/nav.js.
    try {
        if (localStorage.getItem('cg-sidebar-collapsed') === '1') {
            document.documentElement.classList.add('cg-sidebar-collapsed');
        }
    } catch (_) {}
})();

function _updateThemeIcon() {
    const icon = document.getElementById('theme-icon');
    if (!icon) return;
    const isDark = document.documentElement.classList.contains('darkmode');
    icon.innerHTML = isDark
        ? '<i class="fi fi-rr-sun" aria-hidden="true"></i>'
        : '<i class="fi fi-rr-moon" aria-hidden="true"></i>';
}

window.toggleTheme = function () {
    document.documentElement.classList.toggle('darkmode');
    const isDark = document.documentElement.classList.contains('darkmode');
    localStorage.setItem('daf-theme', isDark ? 'dark' : 'light');
    _updateThemeIcon();
};

document.addEventListener('DOMContentLoaded', _updateThemeIcon);
