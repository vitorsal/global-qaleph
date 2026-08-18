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
        controle = '<input type="number" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '>';
        break;
      // Dinheiro nao e' `type="number"`.
      //
      // Era, e o campo saia sem separador de milhar e sem R$: para lancar uma
      // linha de orcamento a pessoa digitava `1200000` e tinha de contar os
      // zeros na tela para conferir se eram um milhao e duzentos mil ou doze
      // milhoes. Num campo em que o erro de um zero passa direto pela revisao,
      // contar zero e' o pior jeito de conferir.
      //
      // Agora e' texto com mascara: o `R$` fica colado no campo, e ao sair
      // dele o valor se reescreve em `1.200.000,00`. Aceita o que a pessoa
      // digitar — com ponto, com virgula ou so' os digitos —, porque quem
      // decide o que aquilo vale e' `CGT.moedaParaNumero`, o mesmo parser do
      // pedido de gasto.
      case 'moeda':
        controle = '<span class="fc-moeda"><span class="fc-moeda-simbolo">R$</span>'
          + '<input type="text" inputmode="decimal" class="fc-moeda-campo"'
          + ' name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + ' placeholder="' + esc(c.placeholder || '0,00') + '"></span>';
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
      // Arquivo de verdade, e não um campo de texto pedindo link. O que se
      // grava no documento é o CAMINHO no bucket, não a URL de download: a
      // leitura passa pela regra do Storage, que só libera membro ativo da
      // rede — uma URL com token seria link eterno e sem dono.
      case 'arquivo':
        controle = '<input type="file" name="' + c.nome + '" class="fc-arquivo"'
          + ' accept="' + esc(c.accept || 'application/pdf') + '"'
          + (c.obrigatorio ? ' required' : '') + '>'
          + '<small class="fc-dica-campo">'
          + esc(c.dicaArquivo || 'PDF, até 10 MB.') + '</small>';
        break;
      default:
        controle = '<input type="text" name="' + c.nome + '"'
          + (c.obrigatorio ? ' required' : '')
          + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '>';
    }

    // O rótulo e o asterisco vão num filho só. `.fc-grade label` é grid, e
    // cada filho solto vira uma LINHA: o nome do campo numa, o "*" noutra, a
    // dica numa terceira — três linhas de texto antes de o campo aparecer, e
    // um asterisco boiando sozinho debaixo do nome. O sistema já remendou isso
    // com `display: block` em três telas, uma de cada vez; aqui é na raiz, no
    // HTML que serve a todas.
    return '<label class="' + (c.largo ? 'fc-largo' : '') + '">'
      + '<span class="fc-rot">' + esc(c.label) + req + '</span>'
      + dica + controle + '</label>';
  }

  /** Os mesmos limites da regra de Storage — o navegador só antecipa o "não". */
  const ARQ_MAX_BYTES = 10 * 1024 * 1024;

  /**
   * Sobe os campos de arquivo e devolve `{ nome: caminho }`.
   *
   * O upload vem ANTES da gravação, e não dentro dela: o arquivo vai do
   * navegador direto para o Storage, sob a regra de `redes/{rede}/{colecao}/`.
   * Se ele falhar, nada é gravado — uma linha apontando para um caminho que
   * não existe é pior que linha nenhuma, porque parece completa.
   *
   * O SDK de Storage é carregado só quando há arquivo para subir: nenhuma das
   * outras coleções tem campo de arquivo, e elas não devem pagar por este.
   */
  async function subirArquivos(form, campos, colecao) {
    const daVez = campos.filter(c => c.tipo === 'arquivo');
    if (!daVez.length) return {};

    const pendentes = daVez
      .map(c => ({ c, f: form.elements[c.nome] && form.elements[c.nome].files[0] }))
      .filter(x => x.f);
    if (!pendentes.length) return {};

    const rede = window.CGT.REDE;
    if (!rede) throw new Error('Sem rede na URL.');

    const [{ storage }, st] = await Promise.all([
      import('/assets/js/firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js'),
    ]);

    const saida = {};
    for (const { c, f } of pendentes) {
      if (f.size >= ARQ_MAX_BYTES) {
        throw new Error('"' + f.name + '" passa de 10 MB.');
      }
      const aceito = (c.accept || 'application/pdf').split(',').map(s => s.trim());
      if (!aceito.some(a => a.endsWith('/*')
          ? f.type.startsWith(a.slice(0, -1)) : f.type === a)) {
        throw new Error('"' + f.name + '" não é do tipo aceito.');
      }
      // Sem o nome original no caminho: nome de objeto aparece em URL e em log,
      // e o original já vai gravado no documento, atrás da regra do Firestore.
      const ext = (/\.[a-z0-9]+$/i.exec(f.name) || ['.pdf'])[0].toLowerCase();
      const caminho = 'redes/' + rede + '/' + colecao + '/'
        + c.nome + '-' + Date.now().toString(36)
        + '-' + Math.random().toString(36).slice(2, 8) + ext;
      await st.uploadBytes(st.ref(storage, caminho), f);
      saida[c.nome] = caminho;
      saida[c.nome + '_nome_original'] = f.name;
    }
    return saida;
  }

  /** Converte o que veio do formulário para o tipo que a coleção espera. */
  function valorDe(form, c) {
    // Arquivo não sai do `value` do campo: o que se grava é o caminho que
    // `subirArquivos` devolve depois do upload.
    if (c.tipo === 'arquivo') return undefined;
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
    if (c.tipo === 'moeda') {
      // `undefined` quando nao da' para ler — e nao zero. Zero e' um valor
      // plausivel numa linha de orcamento, e gravar zero por causa de um
      // parser que desistiu poe' na tela um numero que ninguem digitou.
      const n = window.CGT.moedaParaNumero(bruto);
      return n === null ? undefined : n;
    }
    if (c.tipo === 'numero') {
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
        // Editando: o banco guarda numero, e o campo mostra dinheiro.
        if (c.tipo === 'moeda') { el.value = window.CGT.numeroParaMoeda(v); continue; }
        el.value = Array.isArray(v) ? v.join(', ') : String(v);
      }
    }

    /**
     * A mascara age ao SAIR do campo, e nao a cada tecla.
     *
     * Formatar durante a digitacao obriga a mexer no cursor — e quem digita
     * "1200000" veria o cursor pular a cada milhar, porque o texto cresce por
     * dentro. Ao sair, o valor se reescreve uma vez e a pessoa CONFERE o que
     * entendeu: `1.200.000,00` se le' de relance, `1200000` se conta.
     *
     * O que nao da' para ler fica como esta'. Reescrever "abc" como "0,00"
     * transformaria um erro visivel num valor plausivel — e a gravacao ja'
     * recusa o ilegivel, com o campo em vermelho e o nome dele no aviso.
     */
    form.addEventListener('blur', (ev) => {
      const el = ev.target;
      if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
      const bruto = String(el.value || '').trim();
      if (!bruto) return;
      const n = window.CGT.moedaParaNumero(bruto);
      if (n !== null) el.value = window.CGT.numeroParaMoeda(n);
    }, true);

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
        // O arquivo sobe primeiro, e o caminho entra no documento. Se o upload
        // falhar, nada e' gravado: uma linha apontando para um arquivo que nao
        // existe parece completa, e e' pior que linha nenhuma.
        //
        // Depois dos fixos, e nao antes: o caminho e' resultado do envio, nao
        // escopo de quem grava, e nao deve ser sobrescrito por eles.
        const arqs = await subirArquivos(form, cfg.campos || [], cfg.colecao);
        if (Object.keys(arqs).length) {
          status.textContent = 'Enviando arquivo…';
          Object.assign(dados, arqs);
        }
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
