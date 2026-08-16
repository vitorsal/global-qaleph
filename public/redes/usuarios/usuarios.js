/* ============================================================
 * usuarios.js — Usuários (CAPES Global · teste)
 *
 * Porte de /assets/js/usuarios-mock.js. A logica de render e a mesma;
 * o que mudou:
 *   - o bloco MEMBROS (dados ficticios) saiu; as pessoas vem da colecao
 *     Firestore `cgt_usuarios`, um documento por pessoa;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com as pilulas
 *     do #rede-host, o estado.rede e o handler de clique. O vinculo
 *     { rede, papel } vira so o papel, entao `vinculos` virou `papeis`
 *     (string[]) e o chip passa a ser colorido por papel, nao por rede;
 *   - o gate por perfil (aplicarPerfil / __USUARIOS_APLICAR_PERFIL /
 *     __CAPES_PERFIL) saiu: a pagina de teste e publica e nao tem sessao
 *     para consultar. Com isso saem tambem a trava de rede/IES do perfil,
 *     o botao "novo membro" e o badge "voce" (que dependia de saber quem
 *     esta logado);
 *   - a IES_LIST fixa do mock saiu: as opcoes do filtro de IES sao os
 *     valores distintos que vierem do banco;
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta propria.
 *
 * Schema de cgt_usuarios/{id}:
 *   nome, email, ies, papeis (string[]: 'comite_gestor' |
 *   'comite_administrativo' | 'coord_tema' | 'coord_projeto'),
 *   encerrado (boolean, opcional)
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, cor, vazio, carregando } = window.CGT;

    /* ---------- Rotulos e cores (presentacional, nao e dado) ---------- */
    const PAPEL_LABEL = {
        comite_gestor:         'CG',
        comite_administrativo: 'CA',
        coord_tema:            'Coord. Tema',
        coord_projeto:         'Coord. Projeto',
    };

    // No original a cor do chip vinha da rede (REDE_COR). Sem rede, a mesma
    // paleta passa a distinguir o papel.
    const PAPEL_COR = {
        comite_gestor:         '#7B1FA2',
        comite_administrativo: '#1565C0',
        coord_tema:            '#2E7D32',
        coord_projeto:         '#8A4B0A',
    };

    const PAPEL_COR_PADRAO = '#666666';
    const AVATAR_PALETA = ['#378ADD', '#534AB7', '#1D9E75', '#D85A30', '#8A4B0A', '#A63333', '#0F6E56', '#AD5400'];

    /* ---------- Estado ---------- */
    const estado = {
        membros: [],
        carregado: false,
        busca: '',
        papel: '',
        ies: '',
        ord: 'az',
        encerradas: false,
    };

    /* ---------- Helpers ---------- */
    function iniciais(nome) {
        return String(nome || '').split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
    }

    function corAvatar(nome) {
        let h = 0;
        for (const c of String(nome || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        return AVATAR_PALETA[h % AVATAR_PALETA.length];
    }

    /** Versao translucida da cor do chip. So faz sentido em hex de 6 digitos. */
    function fundo(c) {
        return /^#[0-9a-f]{6}$/i.test(c) ? c + '1F' : 'transparent';
    }

    /** O campo pode vir ausente ou com o tipo errado do banco. */
    function papeisDe(m) {
        return Array.isArray(m.papeis) ? m.papeis.filter(p => typeof p === 'string') : [];
    }

    function nomeDe(m) {
        return m && m.nome ? String(m.nome) : '(sem nome)';
    }

    /* ---------- Filtros ---------- */
    function aplica(m) {
        if (!estado.encerradas && m.encerrado === true) return false;
        if (estado.busca) {
            const alvo = `${m.nome || ''} ${m.email || ''} ${m.ies || ''}`.toLowerCase();
            if (!alvo.includes(estado.busca)) return false;
        }
        if (estado.papel && !papeisDe(m).includes(estado.papel)) return false;
        if (estado.ies && m.ies !== estado.ies) return false;
        return true;
    }

    /**
     * O mock tinha a lista de IES fixa no codigo. Aqui ela e derivada do que
     * existir no banco — com a colecao vazia, o select fica so com "Todas".
     */
    function popularFiltroIes() {
        const sel = document.getElementById('filtro-ies');
        if (!sel) return;
        const anterior = sel.value;
        while (sel.options.length > 1) sel.remove(1);

        const ies = [...new Set(estado.membros.map(m => m.ies).filter(Boolean).map(String))]
            .sort((a, b) => a.localeCompare(b, 'pt-BR'));

        // value/textContent: sem innerHTML, entao nao ha o que escapar.
        ies.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v;
            opt.textContent = v;
            sel.appendChild(opt);
        });

        if (anterior && ies.includes(anterior)) sel.value = anterior;
        else estado.ies = sel.value;
    }

    /* ---------- Render de uma linha ---------- */
    function renderMembro(m) {
        const nome = nomeDe(m);

        const chips = papeisDe(m).map(p => {
            const c = cor(PAPEL_COR[p], PAPEL_COR_PADRAO);
            return `<span class="chip-vinc" style="background:${fundo(c)};color:${c}">${esc(PAPEL_LABEL[p] || p)}</span>`;
        }).join('');

        // Marca visivel do que o filtro "coordenacoes encerradas" traz de volta.
        const chipEnc = m.encerrado === true
            ? `<span class="chip-vinc" style="background:${fundo(PAPEL_COR_PADRAO)};color:${PAPEL_COR_PADRAO}">encerrado</span>`
            : '';

        const meta = [m.email, m.ies].filter(Boolean).map(esc).join(' · ');

        return `
            <div class="lista-row">
                <div class="avatar" style="background:${cor(corAvatar(nome))}">${esc(iniciais(nome))}</div>
                <div class="info">
                    <div class="top">
                        <span class="nome">${esc(nome)}</span>
                    </div>
                    <div class="meta">${meta}</div>
                </div>
                <div class="chips">${chips}${chipEnc}</div>
                <button class="menu-btn" disabled title="Sem ações no ambiente de teste">⋯</button>
            </div>
        `;
    }

    /* ---------- Render da lista ---------- */
    function renderLista() {
        const host = document.getElementById('lista-host');
        if (!host) return;
        const info = document.getElementById('pag-info');

        if (!estado.carregado) {
            carregando(host, 'Carregando usuários…');
            if (info) info.textContent = '—';
            return;
        }

        const total = estado.membros.length;

        if (!total) {
            // Estado vazio do CGT: diz qual colecao popular, em vez do texto
            // "Nenhum membro" do original.
            vazio(host, 'usuarios', 'um documento por pessoa (nome, e-mail, IES, papéis)');
            if (info) info.textContent = '0 membros';
            return;
        }

        const lista = estado.membros.filter(aplica).sort((a, b) => {
            const cmp = nomeDe(a).localeCompare(nomeDe(b), 'pt-BR');
            return estado.ord === 'za' ? -cmp : cmp;
        });

        if (!lista.length) {
            host.innerHTML = '<div class="estado-vazio">Nenhum membro corresponde aos filtros.</div>';
            if (info) info.textContent = `0 de ${total} membro${total === 1 ? '' : 's'}`;
            return;
        }

        host.innerHTML = lista.map(renderMembro).join('');
        if (info) info.textContent = `${lista.length} de ${total} membro${total === 1 ? '' : 's'}`;
    }

    /* ---------- Handlers ---------- */
    function bindFiltros() {
        const busca = document.getElementById('busca-input');
        if (busca) {
            busca.addEventListener('input', () => {
                estado.busca = busca.value.trim().toLowerCase();
                renderLista();
            });
        }

        [['filtro-papel', 'papel'], ['filtro-ies', 'ies'], ['filtro-ord', 'ord']].forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => { estado[key] = el.value; renderLista(); });
        });

        const enc = document.getElementById('filtro-encerradas');
        if (enc) {
            enc.addEventListener('change', () => { estado.encerradas = enc.checked; renderLista(); });
        }
    }

    /* ---------- Init ---------- */
    async function init() {
        bindFiltros();
        renderLista();

        estado.membros = await carregar('usuarios');
        estado.carregado = true;
        popularFiltroIes();
        renderLista();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
