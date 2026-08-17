/**
 * form-cadastro.js — cadastro manual de um documento de coleção.
 *
 * Vinte das trinta e oito coleções não têm tela de entrada. Escrever um
 * formulário à mão para cada uma seria escrever o mesmo bug vinte vezes; e a
 * planilha de referência já descreve cada campo com tipo e explicação, então
 * o formulário é derivável da mesma descrição.
 *
 * Aqui a escrita vai DIRETO ao Firestore, sem callable — e pode: essas
 * coleções são dado da rede, e a regra já decide quem escreve (`membro com
 * papel`, mais a faixa e o escopo). O que exige callable é o que precisa de
 * validação transacional ou de identidade: membro, rede, projeto.
 *
 *     CGT_FORM.render(host, {
 *       colecao: 'plano_acao',
 *       titulo: 'Novo tema estratégico',
 *       campos: [{ nome:'nome', label:'Nome do tema', obrigatorio:true }],
 *       aoSalvar: recarregar,
 *     });
 *
 * Tipos: texto (padrão), numero, moeda, data, area, select, multi, lista,
 * chips, booleano.
 *
 * `campos` costuma vir de CGT_CAMPOS (assets/cadastro-campos.js), derivado da
 * planilha de schema. `principais` diz quais abrem à vista; os demais ficam
 * numa gaveta — coleção do edital tem até 43 campos manuais, e mostrar todos
 * de uma vez é o mesmo que não mostrar nenhum.
 */
(function () {
  'use strict';

  const { esc } = window.CGT;

  function campoHTML(c) {
    const req = c.obrigatorio ? '<span class="mb-req">*</span>' : '';
    const dica = c.dica ? '<span class="fc-dica">' + esc(c.dica) + '</span>' : '';
    let controle;

    switch (c.tipo) {
      case 'numero':
      case 'moeda':
        controle = '<input type="number" name="' + c.nome + '"'
          + (c.tipo === 'moeda' ? ' step="0.01"' : '')
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '>';
        break;
      case 'data':
        controle = '<input type="date" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '') + '>';
        break;
      case 'booleano':
        // Tres estados, e nao uma caixa de marcar: "nao respondido" e' diferente
        // de "nao". A checkbox so' sabe dizer marcada ou desmarcada, e gravaria
        // `false` em todo campo que a pessoa nem leu — mentira que depois conta
        // como resposta no relatorio.
        controle = '<select name="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + '>'
          + '<option value="">não informado</option>'
          + '<option value="sim">sim</option>'
          + '<option value="nao">não</option>'
          + '</select>';
        break;
      case 'area':
        controle = '<textarea name="' + c.nome + '" rows="3"'
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '></textarea>';
        break;
      case 'select':
        controle = '<select name="' + c.nome + '"' + (c.obrigatorio ? ' required' : '') + '>'
          + '<option value="">selecione…</option>'
          + (c.opcoes || []).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const t = typeof o === 'string' ? o : o.label;
              return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
            }).join('')
          + '</select>';
        break;
      case 'multi':
        controle = '<select name="' + c.nome + '" multiple size="4">'
          + (c.opcoes || []).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const t = typeof o === 'string' ? o : o.label;
              return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
            }).join('')
          + '</select>';
        break;
      case 'chips':
        // Escolher tem a mesma forma de ler: o chip aqui e' o mesmo chip que
        // aparece no cartao do tema depois de salvo. `select multiple` seria
        // mais curto de escrever e pior de usar — com 17 ODS e 30 politicas,
        // ninguem acha nada numa caixa de quatro linhas.
        controle = '<div class="fc-chips" data-campo="' + c.nome + '" role="group">'
          + (c.opcoes || []).map(o => {
              const v = typeof o === 'string' ? o : o.valor;
              const t = typeof o === 'string' ? o : o.label;
              const titulo = (typeof o === 'object' && o.titulo) ? o.titulo : t;
              return '<button type="button" class="fc-chip ' + (c.chipClasse || '') + '"'
                + ' data-valor="' + esc(v) + '" aria-pressed="false"'
                + ' title="' + esc(titulo) + '">' + esc(t) + '</button>';
            }).join('')
          + '</div>';
        break;
      case 'lista':
        controle = '<input type="text" name="' + c.nome + '"'
          + ' placeholder="' + esc(c.placeholder || 'separe por vírgula') + '">';
        break;
      default:
        controle = '<input type="text" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '>';
    }

    return '<label class="' + (c.largo ? 'fc-largo' : '') + '">'
      + esc(c.label) + req + dica + controle + '</label>';
  }

  /** Converte o que veio do formulário para o tipo que a coleção espera. */
  function valorDe(form, c) {
    if (c.tipo === 'chips') {
      const marcados = [...form.querySelectorAll(
        '.fc-chips[data-campo="' + c.nome + '"] .fc-chip[aria-pressed="true"]')];
      const vals = marcados.map(b => b.dataset.valor);
      return vals.map(v => (c.numerico ? Number(v) : v));
    }
    const el = form.elements[c.nome];
    if (!el) return undefined;

    if (c.tipo === 'multi') {
      const vals = [...el.selectedOptions].map(o => o.value);
      return vals.map(v => (c.numerico ? Number(v) : v));
    }
    const bruto = String(el.value || '').trim();
    if (!bruto) return undefined;

    if (c.tipo === 'booleano') return bruto === 'sim';
    if (c.tipo === 'numero' || c.tipo === 'moeda') {
      const n = Number(bruto);
      return isFinite(n) ? n : undefined;
    }
    if (c.tipo === 'lista') {
      return bruto.split(',').map(s => s.trim()).filter(Boolean)
        .map(v => (c.numerico ? Number(v) : v));
    }
    return bruto;
  }

  /**
   * Sem `id`, cria. Com `id`, atualiza o que existe, preservando o resto.
   *
   * `apagar` lista os campos que a pessoa esvaziou: com merge, não mandar o
   * campo significa "não mexa nele", e não "apague" — a diferença tem de ser
   * dita explicitamente, com deleteField().
   */
  async function gravar(colecao, dados, id, apagar) {
    const { db } = await import('/assets/js/firebase-config.js');
    const { collection, addDoc, doc, setDoc, serverTimestamp, deleteField } =
      await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    const rede = window.CGT.REDE;
    if (!rede) throw new Error('Sem rede na URL.');
    if (id) {
      const patch = Object.assign({}, dados, { atualizado_em: serverTimestamp() });
      (apagar || []).forEach(nome => { patch[nome] = deleteField(); });
      return setDoc(doc(db, 'redes', rede, colecao, id), patch, { merge: true });
    }
    return addDoc(collection(db, 'redes', rede, colecao), Object.assign({}, dados, {
      criado_em: serverTimestamp(),
    }));
  }

  /**
   * Separa o que a tela ja' mostra do que ela nao mostra.
   *
   * As colecoes do edital tem de 10 a 43 campos manuais. Abrir os 43 de uma vez
   * transforma "cadastrar um convenio" numa parede, e quem preenche desiste no
   * meio — ou pior, preenche errado com pressa. As colunas que a tabela exibe
   * ja' sao a resposta de qual campo identifica o registro; o resto continua
   * ali, a um clique, porque tambem e' exigido em algum momento.
   */
  function separar(campos, principais) {
    if (!principais || !principais.length) return [campos, []];
    // `c.frente` vem do catálogo e marca o que a TELA usa para classificar o
    // registro — a chave de escopo (`ies`, `tema`, `projeto_id`), a região que
    // agrupa, o `escopo` que decide em qual tabela a linha entra. Enterrar
    // esses campos atrás de "Outros campos" produz registro gravado que não
    // aparece em lugar nenhum, e ninguém entende por quê.
    const chave = new Set(principais);
    const naFrente = c => chave.has(c.nome) || c.obrigatorio || c.frente;
    const frente = campos.filter(naFrente);
    const resto = campos.filter(c => !naFrente(c));
    // Todo campo secundario nao e' separacao, e' so' uma gaveta a mais.
    return frente.length ? [frente, resto] : [campos, []];
  }

  function render(host, cfg) {
    if (!host) return;

    const [frente, resto] = separar(cfg.campos || [], cfg.principais);

    host.innerHTML = ''
      + '<details class="fc-bloco"' + (cfg.aberto ? ' open' : '') + '>'
        + '<summary>' + esc(cfg.titulo || ('Novo em ' + cfg.colecao)) + '</summary>'
        + (cfg.ajuda ? '<p class="mb-ajuda">' + esc(cfg.ajuda) + '</p>' : '')
        + '<form class="mb-form fc-form">'
          + '<div class="fc-grade">' + frente.map(campoHTML).join('') + '</div>'
          + (resto.length
              ? '<details class="fc-mais">'
                + '<summary>Outros campos (' + resto.length + ')</summary>'
                + '<div class="fc-grade">' + resto.map(campoHTML).join('') + '</div>'
                + '</details>'
              : '')
          + '<div class="mb-acoes">'
            + '<button type="submit" class="mb-btn mb-btn-primario">Salvar</button>'
            + '<span class="mb-status"></span>'
          + '</div>'
        + '</form>'
      + '</details>';

    const form = host.querySelector('form');
    const status = host.querySelector('.mb-status');

    // Edicao: o formulario abre com o que ja esta la. Sem isso a pessoa
    // reescreveria tudo para mudar uma coisa — e o `merge` esconderia o
    // engano, deixando o campo antigo intacto sem ela perceber.
    if (cfg.valores) {
      for (const c of cfg.campos || []) {
        const v = cfg.valores[c.nome];
        if (v === undefined || v === null) continue;
        if (c.tipo === 'chips') {
          const marcar = new Set((Array.isArray(v) ? v : [v]).map(String));
          form.querySelectorAll('.fc-chips[data-campo="' + c.nome + '"] .fc-chip')
            .forEach(b => {
              if (marcar.has(b.dataset.valor)) b.setAttribute('aria-pressed', 'true');
            });
          continue;
        }
        const el = form.elements[c.nome];
        if (!el) continue;
        if (c.tipo === 'booleano') { el.value = v ? 'sim' : 'nao'; continue; }
        el.value = Array.isArray(v) ? v.join(', ') : String(v);
      }
    }

    form.addEventListener('click', (ev) => {
      const chip = ev.target.closest('.fc-chip');
      if (!chip) return;
      const marcado = chip.getAttribute('aria-pressed') === 'true';
      chip.setAttribute('aria-pressed', marcado ? 'false' : 'true');
    });

    form.addEventListener('reset', () => {
      form.querySelectorAll('.fc-chip[aria-pressed="true"]')
        .forEach(b => b.setAttribute('aria-pressed', 'false'));
    });

    // Trava de reentrada. Sem ela, dois cliques rapidos em "Salvar" — ou um
    // Enter enquanto o primeiro envio ainda viaja — gravavam DOIS documentos,
    // e num lancamento de orcamento isso dobra o KPI sem deixar rastro de que
    // foi engano.
    let salvando = false;

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (salvando) return;
      const dados = {};
      const apagar = [];
      for (const c of cfg.campos || []) {
        const v = valorDe(form, c);
        if (v !== undefined && !(Array.isArray(v) && !v.length)) dados[c.nome] = v;
      }
      // Campos que a tela COMPLETA a partir do que foi escolhido, em vez de
      // pedir. Nasceu do cadastro de IES: escolhida a sigla numa lista fechada,
      // o nome por extenso vem do próprio catálogo — pedi-lo de novo é pedir
      // que se digite o que o sistema já sabe, e abre a porta para a segunda
      // grafia do mesmo nome.
      //
      // Roda ANTES dos fixos: fixo é escopo de quem grava e não se negocia.
      if (cfg.derivar) Object.assign(dados, cfg.derivar(dados) || {});

      // Campos fixos que a tela conhece e o operador não deveria digitar
      // (o tema de uma linha de orçamento, por exemplo, quando já se sabe).
      Object.assign(dados, cfg.fixos || {});

      // Editando: campo que ESTAVA preenchido e foi esvaziado precisa ser
      // apagado de verdade. `gravar` usa merge, e merge ignora o que não vem —
      // então limpar o campo e salvar respondia "Salvo." com o valor antigo
      // intacto no banco, que é a pior combinação possível: a tela diz que
      // gravou e o dado continua lá.
      if (cfg.id && cfg.valores) {
        for (const c of cfg.campos || []) {
          const tinha = cfg.valores[c.nome];
          const vazio = tinha !== undefined && tinha !== null && tinha !== ''
                     && !(Array.isArray(tinha) && !tinha.length);
          if (vazio && !(c.nome in dados)) apagar.push(c.nome);
        }
      }

      salvando = true;
      const botao = form.querySelector('button[type="submit"]');
      if (botao) botao.disabled = true;
      status.textContent = 'Salvando…';
      status.className = 'mb-status';
      try {
        // `cfg.gravar` existe para o teste conseguir ver o que iria ao banco.
        // Sem essa costura, exercitar o formulario ate' o fim exigiria subir o
        // Firestore — e o que mais importa aqui e' justamente o objeto final,
        // depois dos fixos e das conversoes de tipo.
        await (cfg.gravar || gravar)(cfg.colecao, dados, cfg.id, apagar);
        status.textContent = 'Salvo.';
        status.className = 'mb-status mb-ok';
        // Na edicao o formulario continua mostrando o que foi salvo; limpar
        // apagaria da tela o que a pessoa acabou de gravar.
        if (!cfg.id) form.reset();
        if (cfg.aoSalvar) cfg.aoSalvar();
      } catch (e) {
        const codigo = (e && e.code) || '';
        // O nome da colecao dizia ao usuario onde ele nao pode gravar em termos
        // de banco. O que ele precisa saber e' o que fazer: falar com quem
        // administra a rede. O codigo cru vai para o console, nao para a tela.
        if (codigo) console.warn('[form-cadastro] falha ao gravar:', codigo, cfg.colecao);
        status.textContent = /permission-denied/.test(codigo)
          ? 'Você não tem permissão para cadastrar isto. Fale com quem administra a rede.'
          : 'Não foi possível salvar. Tente de novo — se continuar, fale com quem administra a rede.';
        status.className = 'mb-status mb-erro';
      } finally {
        salvando = false;
        if (botao) botao.disabled = false;
      }
    });
  }

  window.CGT_FORM = { render, gravar };
})();
