/**
 * membros-ui.js — cadastro de membros da rede, para o Comitê Administrativo.
 *
 * É o segundo elo da cadeia: a plataforma cria a rede e o primeiro CA; daqui
 * em diante o CA cadastra o Comitê Gestor e os coordenadores, sem passar por
 * ninguém de fora. É o que faz o sistema escalar para muitas redes.
 *
 * A escrita nunca sai daqui direto para o Firestore — vai pela callable, que
 * valida hierarquia, exige o documento que comprova o papel, grava histórico e
 * dispara o convite. A regra de `membros` é `allow write: if false` de
 * propósito.
 *
 * Desativar não apaga. O documento fica, com data de fim e motivo, e o que a
 * pessoa aprovou continua apontando para ela — é o que uma auditoria procura.
 */
(function () {
  'use strict';

  // O rotulo vem do `db.js`, que e' onde ele passou a morar: tres telas
  // mostram papel, e so' esta tinha a tabela. O que fica aqui e' o que so'
  // interessa ao cadastro de membro — se o papel exige documento de posse,
  // se exige tema, se exige projeto.
  // A ORDEM E' A DA HIERARQUIA DA REDE, e nao a alfabetica.
  //
  // Esta lista e' desenhada na tela, e numa lista de papeis a ordem se le como
  // precedencia. Comecando pelo Administrativo ela afirmava, de graca, uma
  // coisa que o edital nao diz — e afirmava justamente a quem esta cadastrando
  // um membro, que e' quem decide o papel de alguem.
  //
  // Comite Gestor, Comite Administrativo, Coordenacao de Tema, Coordenacao de
  // Projeto. A mesma ordem da Politica de Privacidade.
  const PAPEIS = [
    { id: 'comite_gestor', doc: true },
    { id: 'comite_administrativo', doc: true },
    { id: 'coord_tema', doc: true, exigeTema: true },
    { id: 'coord_projeto', doc: false, exigeProjeto: true },
  ].map(p => Object.assign({ label: window.CGT.papelLabel(p.id) }, p));

  const TIPOS_DOC = [
    { id: 'ata_cg', label: 'Ata do Comitê Gestor' },
    { id: 'portaria', label: 'Portaria' },
    { id: 'oficio', label: 'Ofício' },
    { id: 'termo_posse', label: 'Termo de posse' },
    { id: 'designacao', label: 'Designação' },
    { id: 'outro', label: 'Outro' },
  ];

  const { esc } = window.CGT;

  // Os mesmos limites de `storage.rules`. Repetidos aqui de proposito: quem
  // decide continua sendo a regra: o navegador so' antecipa o "nao", para a
  // pessoa saber ANTES de esperar o upload de um arquivo que sera' recusado.
  const MAX_BYTES = 10 * 1024 * 1024;
  const TIPOS_OK = /^(application\/pdf|image\/)/;


  /**
   * Nome do objeto no bucket.
   *
   * Sem o e-mail da pessoa: o nome de um objeto de Storage aparece em URL, em
   * log e no console, e o vinculo entre arquivo e pessoa ja' esta' gravado no
   * documento do membro — que e' onde ele pertence, atras da regra do
   * Firestore. Aqui basta o tipo, para quem abrir o bucket saber o que e'.
   */
  function nomeDoDocumento(tipo, arquivo) {
    const ext = (/\.[a-z0-9]+$/i.exec(arquivo.name) || [''])[0].toLowerCase();
    return tipo + '-' + Date.now().toString(36)
      + '-' + Math.random().toString(36).slice(2, 8) + ext;
  }

  /**
   * Sobe o comprovante e devolve o CAMINHO no bucket.
   *
   * Caminho, e nao URL de download: `DocumentoComprobatorio.arquivo` e' tipado
   * como "caminho no Storage" no servidor, e a leitura passa pela regra, que
   * so' libera plataforma ou membro ativo da rede. Uma URL com token seria um
   * link eterno e sem dono, valido para qualquer um que o recebesse.
   */
  async function subirDocumento(tipo, arquivo, rede) {
    if (arquivo.size >= MAX_BYTES) {
      throw new Error('"' + arquivo.name + '" passa de 10 MB.');
    }
    if (!TIPOS_OK.test(arquivo.type)) {
      throw new Error('"' + arquivo.name + '" não é PDF nem imagem.');
    }
    const token = localStorage.getItem('cgt_token');
    const formData = new FormData();
    formData.append('file', arquivo);
    formData.append('rede', rede || 'default');
    formData.append('categoria', 'membros');
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Falha ao subir comprovante.');
    }
    const data = await res.json();
    return data.id;
  }

  // Mensagem que precisa atravessar o redesenho. Cadastrar recarrega a lista,
  // e o `render` seguinte apagava o "Cadastrado" antes de alguem ler. Com o
  // formulario recolhido por padrao o problema piora: ele fecha junto, e nada
  // na tela diria que deu certo.
  let recado = null;

  function papelDe(id) {
    return PAPEIS.find(p => p.id === id) || null;
  }

  function rotulo(id) {
    const p = papelDe(id);
    return p ? p.label : id;
  }

  /* ---------- Formulário ---------- */

  /**
   * A IES de origem sai da lista das que a rede cadastrou.
   *
   * Era caixa de texto pedindo "sigla", e a sigla digitada não é um rótulo: é
   * a CHAVE de que depende o alcance de quem entra. A regra do Firestore casa
   * `doc.ies` com o `ies_origem` do vínculo, e `casa()` recusa vazio dos dois
   * lados — então "UFG " com espaço, "ufg" minúsculo, ou a sigla de uma
   * instituição que não é da rede produziam um vínculo que nasce mudo: a
   * pessoa recebe o convite, entra, e não enxerga nada. Nada na tela dizia
   * por quê, e quem cadastrou não tinha como desconfiar — do lado de cá o
   * cadastro parecia ter dado certo.
   *
   * A lista é das IES DESTA rede (`diagnostico`), e não do catálogo do edital:
   * cadastrar alguém numa instituição que não entrou na rede tem o mesmo fim
   * que digitar a sigla errada.
   */
  function campoIesHTML(iesFixa, ies) {
    // Quem administra uma associada só enxerga a própria instituição: se
    // cadastrasse alguém de outra sigla, a pessoa sumiria da lista dele no
    // instante seguinte. O campo vem preenchido e trancado — `readonly`, e
    // não `disabled`, porque o valor precisa ir junto no envio.
    if (iesFixa) {
      return '<label>IES de origem<span class="mb-req">*</span>'
          + '<input type="text" name="ies_origem" required value="' + esc(iesFixa) + '"'
            + ' readonly title="Você cadastra na sua instituição">'
        + '</label>';
    }
    // Sem nenhuma IES cadastrada não há o que escolher — e o passo que falta
    // é o primeiro desta mesma tela. Mesma gramática do tema e do projeto:
    // explicar o vazio e dizer onde ele se resolve, em vez de um seletor
    // vazio que só mostra que alguma coisa está errada.
    if (!ies.length) {
      return '<div class="mb-vazio-dep">'
          + '<strong>Nenhuma IES cadastrada ainda.</strong> '
          + 'Toda pessoa entra por uma instituição da rede. Cadastre as '
          + '<a href="#cf-implantacao">IES da Rede</a>, acima, antes de '
          + 'cadastrar quem trabalha nelas.'
        + '</div>';
    }
    return '<label>IES de origem<span class="mb-req">*</span>'
        + '<select name="ies_origem" required>'
          + '<option value="">selecione…</option>'
          + ies.map(i => '<option value="' + esc(i.sigla) + '">' + esc(i.sigla)
              + (i.nome ? ' — ' + esc(i.nome) : '') + '</option>').join('')
        + '</select>'
      + '</label>';
  }

  function formularioHTML(temas, projetos, iesFixa, ies) {
    return ''
    + '<form class="mb-form" id="mb-form">'
      + '<div class="mb-linha">'
        + '<label>E-mail<span class="mb-req">*</span>'
          + '<input type="email" name="email" required placeholder="pessoa@instituicao.br">'
        + '</label>'
        + campoIesHTML(iesFixa, ies)
      + '</div>'
      + '<div class="mb-linha">'
        + '<label>Papel<span class="mb-req">*</span>'
          // NENHUM PAPEL VEM PRE-ESCOLHIDO.
          //
          // Sem esta primeira opcao vazia o `<select>` nasce com o primeiro
          // item ja' selecionado, e quem nao tocasse no campo cadastraria um
          // membro no papel que calhasse de estar no topo da lista. Os dois
          // primeiros sao Comite Gestor e Comite Administrativo, que decidem
          // pela Rede e exigem documento de posse: nenhum deles pode entrar por
          // descuido. O `required` recusa o envio enquanto estiver vazio.
          //
          // Antes da reordenacao o padrao silencioso era o Administrativo; a
          // troca de ordem so' tornou visivel um defeito que ja' estava la'.
          + '<select name="papel" id="mb-papel" required>'
            + '<option value="">Escolha o papel…</option>'
            + PAPEIS.map(p => '<option value="' + p.id + '">' + esc(p.label) + '</option>').join('')
          + '</select>'
        + '</label>'
      + '</div>'
      // Sem tema cadastrado nao ha o que escolher, e um seletor vazio deixa
      // quem cadastra sem entender por que nao consegue. O tema nasce no
      // Plano de Acao: primeiro os temas, depois quem os coordena.
      + '<div class="mb-linha" id="mb-escopo-tema" hidden>'
        + (temas.length
            ? '<label>Tema<span class="mb-req">*</span>'
                + '<select name="tema_id">'
                  + '<option value="">selecione…</option>'
                  + temas.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('')
                + '</select>'
              + '</label>'
            : '<div class="mb-vazio-dep">'
                + '<strong>Nenhum tema cadastrado ainda.</strong> '
                + 'O tema vem do Plano de Ação, e o coordenador é de um tema que já existe. '
                + '<a href="../plano-acao/">Cadastre os temas primeiro</a>.'
              + '</div>')
      + '</div>'
      + '<div class="mb-linha" id="mb-escopo-projeto" hidden>'
        + (projetos.length
            ? '<label>Projeto<span class="mb-req">*</span>'
                + '<select name="projeto_id">'
                  + '<option value="">selecione…</option>'
                  + projetos.map(p => '<option value="' + esc(p.id) + '">'
                      + esc(p.nome || p.id) + (p.tema ? ' · ' + esc(p.tema) : '') + '</option>').join('')
                + '</select>'
              + '</label>'
            : '<div class="mb-vazio-dep">'
                + '<strong>Nenhum projeto cadastrado ainda.</strong> '
                + 'O projeto pertence a um tema — cadastre o tema, depois o projeto, '
                + 'e só então quem o coordena.'
              + '</div>')
      + '</div>'
      + '<fieldset class="mb-doc" id="mb-doc">'
        + '<legend>Documento que comprova o papel<span class="mb-req">*</span></legend>'
        + '<div class="mb-linha">'
          + '<label>Tipo'
            // A PRIMEIRA OPCAO E' NAO ANEXAR AGORA.
            //
            // Sem ela o seletor nascia com "Ata do Comite Gestor" ja escolhido,
            // e a validacao que pedia "deixe o tipo em branco para enviar
            // depois" mandava fazer uma coisa que a tela nao permitia. Defeito
            // meu, e do tipo pior: a mensagem descrevia uma saida inexistente.
            //
            // Como o documento passou a ser opcional, o estado natural do campo
            // e' vazio — e quem for anexar escolhe o tipo.
            + '<select name="documento_tipo">'
              + '<option value="">Enviar depois</option>'
              + TIPOS_DOC.map(t => '<option value="' + t.id + '">' + esc(t.label) + '</option>').join('')
            + '</select>'
          + '</label>'
          // Campo de ARQUIVO, nao de link.
          //
          // Era `type="text"` pedindo "link do PDF da ata/portaria": quem
          // cadastrava tinha a ata na mao, clicava no campo esperando o
          // seletor de arquivos, e nao acontecia nada — nao havia o que abrir.
          // Para obedecer, a pessoa teria de subir o PDF em algum outro lugar
          // primeiro e colar a URL, e o sistema nao dizia isso em lugar
          // nenhum. Na pratica o campo travava o cadastro dos tres papeis que
          // exigem comprovante.
          //
          // A regra de Storage para `redes/{rede}/membros/` ja' existia e
          // descrevia exatamente este upload — faltava a tela.
          // OPCIONAL, COM PRAZO.
          //
          // Exigir o documento no ato travava a implantacao no pior momento:
          // quem administra a rede sabe quem sao os membros muito antes de ter
          // a ata digitalizada, e o vinculo esperava o PDF para existir.
          //
          // A troca nao e' deixar de cobrar, e' cobrar DEPOIS — e a tela diz
          // isso AQUI, na hora de decidir, e nao no e-mail do terceiro dia.
          + '<label>Arquivo'
            + '<input type="file" name="documento_arquivo" class="mb-arquivo"'
              + ' accept="application/pdf,image/*">'
            + '<small class="mb-dica">PDF ou imagem, até 10 MB. '
              + 'Pode vir depois: sem ele a pessoa entra e recebe aviso por '
              + '<strong>três dias</strong>; passado o prazo, o acesso fica '
              + 'suspenso até o documento chegar.</small>'
          + '</label>'
        + '</div>'
      + '</fieldset>'
      + '<div class="mb-modal-foot">'
        + '<button type="button" class="tb-btn tb-btn-sec" id="mb-btn-cancelar-modal">Cancelar</button>'
        + '<button type="submit" class="tb-btn tb-btn-primario">Cadastrar e enviar convite</button>'
        + '<span class="mb-status" id="mb-status" role="status" aria-live="polite"></span>'
      + '</div>'
    + '</form>';
  }

  /**
   * Os campos sao lidos por `form.elements.x`, e nao por `form.x`.
   *
   * As duas formas funcionam em navegador, mas so' a primeira e' a API do
   * formulario — a segunda e' o getter nomeado herdado do DOM antigo, que o
   * jsdom nao implementa. Enquanto esta tela usava a segunda, ela era a unica
   * do sistema que nenhum teste conseguia exercitar: a suite quebrava aqui
   * antes de chegar ao cadastro.
   */
  function ligarFormulario(host, ctx) {
    const form = host.querySelector('#mb-form');
    const modal = host.querySelector('#mb-modal-cadastro');
    const btnNovo = host.querySelector('#mb-btn-novo-membro');
    const btnFechar = host.querySelector('#mb-btn-fechar-modal');
    const btnCancelar = host.querySelector('#mb-btn-cancelar-modal');

    function fecharModal() {
      if (!modal) return;
      if (typeof modal.close === 'function') {
        modal.close();
      } else {
        modal.removeAttribute('open');
      }
    }

    function abrirModal() {
      if (!modal) return;
      if (typeof modal.showModal === 'function') {
        modal.showModal();
      } else {
        modal.setAttribute('open', '');
      }
      const primeiro = modal.querySelector('input:not([type="hidden"]), select');
      if (primeiro) primeiro.focus();
    }

    if (btnNovo) btnNovo.addEventListener('click', abrirModal);
    if (btnFechar) btnFechar.addEventListener('click', fecharModal);
    if (btnCancelar) btnCancelar.addEventListener('click', fecharModal);

    if (modal) {
      modal.addEventListener('click', (ev) => {
        const rect = modal.getBoundingClientRect();
        const isInDialog = (
          rect.top <= ev.clientY &&
          ev.clientY <= rect.top + rect.height &&
          rect.left <= ev.clientX &&
          ev.clientX <= rect.left + rect.width
        );
        if (!isInDialog) fecharModal();
      });
    }

    if (!form) return;

    function ajustar() {
      const p = papelDe(form.elements.papel.value);
      host.querySelector('#mb-escopo-tema').hidden = !(p && p.exigeTema);
      host.querySelector('#mb-escopo-projeto').hidden = !(p && p.exigeProjeto);
      // Papel de decisão só entra com o documento que o comprova.
      host.querySelector('#mb-doc').hidden = !(p && p.doc);
    }
    form.elements.papel.addEventListener('change', ajustar);
    ajustar();

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const status = host.querySelector('#mb-status');
      const p = papelDe(form.elements.papel.value);
      // O campo da IES pode nao existir: sem nenhuma instituicao cadastrada,
      // `campoIesHTML` poe o aviso no lugar do seletor. Ler `.value` dele ali
      // seria erro de script, que nao chega a lugar nenhum — o formulario
      // simplesmente pararia de responder ao botao.
      if (!form.elements.ies_origem) {
        status.textContent = 'Cadastre as IES da Rede, acima, antes de cadastrar '
          + 'quem trabalha nelas.';
        status.className = 'mb-status mb-erro';
        return;
      }
      // Sem `nome`: quem cadastra tem o e-mail, nao a ficha. O nome correto
      // e' o que a propria pessoa informa depois, no cadastro dela.
      const dados = {
        rede: window.CGT.REDE,
        email: form.elements.email.value.trim(),
        papel: form.elements.papel.value,
        ies_origem: form.elements.ies_origem.value.trim(),
      };
      if (p && p.exigeTema) {
        if (!form.elements.tema_id) {
          status.textContent = 'Cadastre os temas no Plano de Ação antes de cadastrar '
            + 'quem os coordena.';
          status.className = 'mb-status mb-erro';
          return;
        }
        dados.tema_id = form.elements.tema_id.value;
      }
      if (p && p.exigeProjeto) {
        if (!form.elements.projeto_id) {
          status.textContent = 'Cadastre o projeto antes de cadastrar quem o coordena.';
          status.className = 'mb-status mb-erro';
          return;
        }
        dados.projeto_id = form.elements.projeto_id.value;
      }
      if (p && p.doc) {
        const campo = form.elements.documento_arquivo;
        const arquivo = campo.files && campo.files[0];
        const tipo = form.elements.documento_tipo.value;
        // SEM ARQUIVO O CADASTRO SEGUE.
        //
        // O servidor grava `documento_prazo`, e `cobrarDocumentoMembro` avisa
        // nos tres dias e suspende depois — sem apagar o vinculo, e reativando
        // sozinho quando o documento chegar.
        //
        // O bloqueio que morava aqui nao protegia nada que o prazo nao proteja
        // melhor: ele apenas adiava o cadastro, e vinculo que nao existe nao
        // pode ser cobrado de coisa nenhuma.
        //
        // O que ainda e' erro: escolher o TIPO e nao mandar o arquivo. Ali a
        // pessoa comecou a anexar e parou no meio, e seguir em silencio
        // gravaria a metade de uma intencao.
        if (!arquivo) {
          if (tipo) {
            status.textContent = 'Escolha o arquivo do documento, ou marque o tipo '
              + 'como "Enviar depois".';
            status.className = 'mb-status mb-erro';
            return;
          }
        } else if (!tipo) {
          // A outra metade da mesma intencao: anexou o arquivo e nao disse o
          // que e'. Sem tipo o documento entra no bucket sem nome de peca, e
          // quem for auditar nao sabe se e' ata, portaria ou oficio.
          status.textContent = 'Diga qual é o tipo do documento que você anexou.';
          status.className = 'mb-status mb-erro';
          return;
        } else {
        // O upload vem ANTES da callable, e nao dentro dela: o arquivo sobe do
        // navegador direto para o Storage, sob a regra de `redes/{rede}/
        // membros/`. Passar o PDF pela funcao seria trafegar megabytes por uma
        // chamada que tem limite de payload e cobra por tempo de execucao.
        status.textContent = 'Enviando documento…';
        status.className = 'mb-status';
        let caminho;
        try {
          caminho = await subirDocumento(tipo, arquivo, window.CGT.REDE);
        } catch (e) {
          // Falha de upload PARA o cadastro. Aqui e' o contrario do convite:
          // sem o comprovante o vinculo nao pode nascer — o papel exige a
          // prova, e cadastrar sem ela deixaria no sistema uma delegacao que
          // ninguem consegue justificar numa auditoria.
          status.textContent = 'Não foi possível enviar o documento: '
            + (e && e.message ? e.message : e);
          status.className = 'mb-status mb-erro';
          return;
        }
        dados.documento = caminho;
        dados.documento_id = caminho;
        dados.documento_tipo = tipo;
        }
      }

      status.textContent = 'Cadastrando…';
      status.className = 'mb-status';
      const r = await window.CGT_CALL.cadastrarMembro(dados);
      if (r.ok) {
        // Fora do formulário: `aoMudar` redesenha a seção inteira, e o que for
        // escrito aqui dentro morre com ela. O erro fica — ali não há
        // redesenho, e a mensagem tem de ficar junto do campo que a causou.
        recado = { tipo: 'ok', texto: 'Cadastrado. Convite enviado para ' + dados.email + '.' };
        form.reset();
        ajustar();
        fecharModal();
        if (ctx.aoMudar) ctx.aoMudar();
      } else {
        status.textContent = r.erro;
        status.className = 'mb-status mb-erro';
      }
    });
  }

  /* ---------- Lista ---------- */

  // Termo de busca e paginação. Zera a cada redesenho: redesenhar quer dizer que a lista
  // mudou, e filtrar pelo que se procurava antes esconderia quem acabou de
  // entrar nela.
  let termo = '';
  let pagina = 1;
  let acumulado = false;
  const ITENS_POR_PAGINA = 10;

  function achatar(v) {
    return (window.CGT_TABELA ? window.CGT_TABELA.achatar(v) : v) || '';
  }

  function filtrar(membros) {
    const t = termo.trim().toLowerCase();
    if (!t) return membros;
    return membros.filter(m => [
      m.nome, m.email, rotulo(m.papel), m.ies_origem, m.ies,
      achatar(m.cargo), achatar(m.titularidade), m.tema_id, m.projeto_id,
    ].some(v => v && String(v).toLowerCase().indexOf(t) >= 0));
  }

  /**
   * Cargo, titularidade e mandato numa coluna só.
   *
   * Eram três colunas na tabela que ficava embaixo, quase sempre vazias — quem
   * preenche esses campos é a própria pessoa, no cadastro que chega por e-mail,
   * e isso costuma acontecer bem depois do vínculo. Juntas, cabem sem ocupar
   * meia largura de tela esperando.
   */
  function fichaHTML(m) {
    const partes = [m.cargo, m.titularidade, m.mandato].map(achatar).filter(Boolean);
    return partes.length
      ? '<span class="mb-ficha">' + esc(partes.join(' · ')) + '</span>'
      : '<span class="mb-ficha-vazia">—</span>';
  }

  /** O que sai no CSV/XLSX: a ficha inteira, e não só o que coube na tela. */
  function linhasExport(membros) {
    const cab = ['Nome', 'E-mail', 'Papel', 'Escopo', 'IES',
                 'Cargo', 'Titularidade', 'Mandato', 'Ativo'];
    const linhas = filtrar(membros).map(m => [
      m.nome || '', m.email || '', rotulo(m.papel),
      m.tema_id || m.projeto_id || '', m.ies_origem || m.ies || '',
      achatar(m.cargo), achatar(m.titularidade), achatar(m.mandato),
      m.ativo === false ? 'não' : 'sim',
    ]);
    return [cab].concat(linhas);
  }

  function listaHTML(membros, iesFixa) {
    if (!membros.length) {
      // "Nenhum membro além de você" é uma afirmação sobre a rede inteira, e
      // era feita sem olhar se a leitura chegou a acontecer. Para o Comitê
      // Administrativo de uma rede montada, ler isso é ver a equipe sumir —
      // e o passo seguinte é recadastrar quem já está lá, o que duplica
      // vínculo e dispara convite para quem já recebeu.
      if (window.CGT.motivoDe && window.CGT.motivoDe('membros')) {
        const caixa = document.createElement('div');
        window.CGT.vazio(caixa, 'membros', 'uma pessoa com papel nesta rede');
        return caixa.innerHTML;
      }
      return '<div class="cgt-vazio"><i class="fi fi-rr-users" aria-hidden="true"></i>'
        + '<strong>Nenhum membro registrado.</strong>'
        + '<span>Utilize a opção <b>Cadastrar membro</b> para incluir integrantes do Comitê Gestor e coordenações.</span>'
        + '<button type="button" class="tb-btn tb-btn-primario" id="mb-btn-vazio-cadastrar" style="margin-top: 10px;">'
          + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Cadastrar primeiro membro'
        + '</button>'
        + '</div>';
    }

    const visiveis = filtrar(membros);
    if (!visiveis.length) {
      return '<p class="tb-nada">Nenhum membro encontrado para "' + esc(termo) + '".</p>';
    }

    const total = visiveis.length;
    const totalPaginas = Math.max(1, Math.ceil(total / ITENS_POR_PAGINA));
    if (pagina > totalPaginas) pagina = totalPaginas;
    if (pagina < 1) pagina = 1;

    const inicioIdx = acumulado ? 0 : (pagina - 1) * ITENS_POR_PAGINA;
    const fimIdx = Math.min(acumulado ? (pagina * ITENS_POR_PAGINA) : (inicioIdx + ITENS_POR_PAGINA), total);
    const mostrados = visiveis.slice(inicioIdx, fimIdx);
    const numInicio = total === 0 ? 0 : (inicioIdx + 1);
    const numFim = fimIdx;

    const linhas = mostrados.map(m => {
      const escopo = m.tema_id || m.projeto_id || '';
      return '<tr' + (m.ativo === false ? ' class="mb-inativo"' : '') + '>'
        // Nome e e-mail na mesma célula: são a mesma coisa — como se chama e
        // como se chega nela. Em duas colunas, empurravam a ficha para fora.
        + '<td><div class="mb-pessoa">'
            + '<span class="mb-pessoa-nome">' + esc(m.nome || m.email || m.id)
              + (m.ativo === false ? '<span class="mb-tag">desativado</span>' : '')
            + '</span>'
            + '<span class="mb-pessoa-email">' + esc(m.email || '—') + '</span>'
          + '</div></td>'
        + '<td>' + esc(rotulo(m.papel))
            + (escopo ? '<span class="mb-escopo">' + esc(escopo) + '</span>' : '') + '</td>'
        // Numa lista de uma IES só, a coluna repete a mesma sigla em todas as
        // linhas — o título já diz de quem é a lista.
        + (iesFixa ? '' : '<td>' + esc(m.ies_origem || m.ies || '—') + '</td>')
        + '<td class="mb-acoes-td" style="text-align: right;">' + (m.ativo === false
            ? '<span class="mb-saida">' + esc(m.data_fim || '')
              + (m.motivo_saida ? ' · ' + esc(m.motivo_saida) : '') + '</span>'
            : '<div class="cf-dropdown-wrap">'
                + '<button type="button" class="cf-dropdown-btn" data-cf-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="Opções">'
                  + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                + '</button>'
                + '<div class="cf-dropdown-menu" role="menu" hidden>'
                  + '<button type="button" class="cf-dropdown-item" role="menuitem" data-reenviar="'
                    + esc(m.id) + '" title="Reenviar o aviso com o endereço da rede e os primeiros passos">'
                    + '<i class="fi fi-rr-envelope" aria-hidden="true"></i> Reenviar convite'
                  + '</button>'
                  + '<button type="button" class="cf-dropdown-item cf-dropdown-item-danger" role="menuitem" data-desativar="'
                    + esc(m.id) + '">'
                    + '<i class="fi fi-rr-user-xmark" aria-hidden="true"></i> Desativar'
                  + '</button>'
                + '</div>'
              + '</div>') + '</td>'
        + '</tr>';
    }).join('');

    const paginacaoHTML = total > ITENS_POR_PAGINA ? ''
      + '<div class="tb-paginacao" role="navigation" aria-label="Paginação de membros">'
        + '<div class="tb-pag-resumo">Mostrando <strong>' + numInicio + '–' + numFim + '</strong> de <strong>' + total + '</strong> membros</div>'
        + '<div class="tb-pag-botoes">'
          + '<button type="button" class="tb-btn tb-btn-pag" data-pag="ant"'
            + (pagina <= 1 ? ' disabled' : '') + ' aria-label="Página anterior">'
            + '<i class="fi fi-rr-arrow-left" aria-hidden="true"></i> Anterior</button>'
          + '<span class="tb-pag-info">Página <strong>' + pagina + '</strong> de <strong>' + totalPaginas + '</strong></span>'
          + '<button type="button" class="tb-btn tb-btn-pag" data-pag="prox"'
            + (pagina >= totalPaginas ? ' disabled' : '') + ' aria-label="Próxima página">'
            + 'Próxima <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
          + '<button type="button" class="tb-btn tb-btn-pag tb-pag-mais" data-pag="mais10"'
            + (fimIdx >= total ? ' disabled' : '') + ' title="Expandir lista e mostrar mais 10 membros">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Expandir +10</button>'
        + '</div>'
      + '</div>'
      : '';

    return '<div class="tb-wrap"><table class="tb-tabela mb-tabela">'
      + '<thead><tr><th>Pessoa</th><th>Papel</th>'
      + (iesFixa ? '' : '<th>IES</th>')
      + '<th style="width: 44px; text-align: right;" aria-label="Ações"></th></tr></thead>'
      + '<tbody>' + linhas + '</tbody></table></div>'
      + paginacaoHTML;
  }

  /**
   * Os cliques da lista sao ouvidos NA TABELA, e nao no host.
   *
   * O host (`#cf-membros`) e' fixo na pagina; a tabela e' refeita a cada
   * render. Ouvir no host acumulava um listener por render — e como a tela se
   * redesenha depois de cadastrar ou desativar, o segundo clique em "Reenviar
   * convite" chamava a rotina duas vezes, mandando dois e-mails para a mesma
   * pessoa. Ouvindo na tabela, o listener antigo morre com o elemento antigo.
   */
  function ligarLista(host, ctx, iesFixa) {
    // Os cliques são ouvidos no CONTAINER da lista, e não na tabela nem no
    // host. A tabela é refeita a cada busca; o host sobrevive ao redesenho e
    // acumularia um ouvinte por render — foi assim que "Reenviar convite"
    // chegou a mandar dois e-mails. `#mb-lista` nasce e morre com o redesenho,
    // e é ele que a busca reescreve por dentro.
    const lista = host.querySelector('#mb-lista');
    if (!lista) return;

    lista.addEventListener('click', async (ev) => {
      const btnVazio = ev.target.closest('#mb-btn-vazio-cadastrar');
      if (btnVazio) {
        const modal = host.querySelector('#mb-modal-cadastro');
        if (modal && typeof modal.showModal === 'function') modal.showModal();
        return;
      }

      const btnAnt = ev.target.closest('[data-pag="ant"]');
      if (btnAnt && !btnAnt.disabled) {
        if (pagina > 1) {
          pagina--;
          acumulado = false;
          lista.innerHTML = listaHTML(ctx.membros || [], iesFixa);
          if (lista && lista.scrollIntoView) {
            lista.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }
        return;
      }

      const btnProx = ev.target.closest('[data-pag="prox"]');
      if (btnProx && !btnProx.disabled) {
        pagina++;
        acumulado = false;
        lista.innerHTML = listaHTML(ctx.membros || [], iesFixa);
        if (lista && lista.scrollIntoView) {
          lista.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        return;
      }

      const btnMais10 = ev.target.closest('[data-pag="mais10"]');
      if (btnMais10 && !btnMais10.disabled) {
        pagina++;
        acumulado = true;
        lista.innerHTML = listaHTML(ctx.membros || [], iesFixa);
        return;
      }

      // Reenviar não refaz cadastro: manda de novo o mesmo aviso. E-mail que
      // se perde no spam não é motivo para desativar e cadastrar outra vez,
      // o que sujaria o histórico de um problema que é de entrega.
      const reenviar = ev.target.closest('[data-reenviar]');
      if (reenviar) {
        const rotulo = reenviar.textContent;
        reenviar.disabled = true;
        reenviar.textContent = 'Enviando…';
        const r = await window.CGT_CALL.reenviarConvite({
          rede: window.CGT.REDE, uid: reenviar.dataset.reenviar,
        });
        reenviar.textContent = r.ok ? 'Convite reenviado' : rotulo;
        if (!r.ok) { window.alert(r.erro); reenviar.disabled = false; }
        return;
      }

      const btn = ev.target.closest('[data-desativar]');
      if (!btn) return;
      const uid = btn.dataset.desativar;
      const motivo = window.prompt('Motivo da desativação (fica na trilha de auditoria):');
      if (!motivo) return;
      btn.disabled = true;
      btn.textContent = 'Desativando…';
      const r = await window.CGT_CALL.desativarMembro({
        rede: window.CGT.REDE, uid, motivo,
      });
      if (r.ok) {
        if (ctx.aoMudar) ctx.aoMudar();
      } else {
        window.alert(r.erro);
        btn.disabled = false;
        btn.textContent = 'Desativar';
      }
    });
  }

  /* ---------- Montagem ---------- */

  /**
   * Busca e exportação. Ficam na barra do cabeçalho, que é refeita a cada
   * redesenho — por isso os ouvintes entram aqui e não no host.
   *
   * Buscar reescreve SÓ o miolo da lista: redesenhar a seção inteira fecharia
   * o formulário de cadastro e tiraria o foco do campo de busca a cada tecla.
   */
  function ligarBarra(host, membros, iesFixa) {
    const acoes = host.querySelector('.tb-cab-acoes');
    const lista = host.querySelector('#mb-lista');
    if (!acoes) return;

    acoes.addEventListener('click', (ev) => {
      const exp = ev.target.closest('[data-exp]');
      if (!exp || !window.CGT_XLSX) return;
      const menu = exp.closest('details.tb-export-menu');
      if (menu) menu.open = false;
      const linhas = linhasExport(membros);
      if (exp.dataset.exp === 'csv') window.CGT_XLSX.baixarCsv('membros.csv', linhas);
      else window.CGT_XLSX.baixar('membros.xlsx', [{ nome: 'membros', linhas }]);
    });

    const busca = host.querySelector('#mb-busca');
    if (busca && lista) {
      busca.addEventListener('input', () => {
        termo = busca.value;
        pagina = 1;
        acumulado = false;
        lista.innerHTML = listaHTML(membros, iesFixa);
      });
    }
  }

  /** Pintado uma vez, some na ação seguinte — que é quando redesenha de novo. */
  function recadoHTML() {
    if (!recado) return '';
    const r = recado;
    recado = null;
    return '<div class="cgt-recado cgt-recado-' + (r.tipo === 'ok' ? 'ok' : 'erro') + '"'
      + ' role="status"><i class="fi fi-rr-' + (r.tipo === 'ok' ? 'check' : 'exclamation')
      + '" aria-hidden="true"></i><span>' + esc(r.texto) + '</span></div>';
  }

  /**
   * @param host   elemento onde a seção é desenhada
   * @param ctx    { membros, temas, projetos, ies, podeCadastrar, sessao,
   *                 aoMudar }
   */
  function render(host, ctx) {
    if (!host) return;

    if (!ctx.podeCadastrar) {
      host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
        + '<h3>Membros da rede</h3></div></div>'
        + '<div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
        + '<strong>Cadastro restrito ao Comitê Administrativo.</strong>'
        + '<p>Quem cadastra o Comitê Gestor e os coordenadores é o Comitê '
        + 'Administrativo da rede. Se você deveria ter esse papel, procure quem '
        + 'administra a rede.</p></div></div>';
      return;
    }

    // De quem é esta lista. O CA da IES coordenadora responde pela rede
    // inteira e vê todos; o de uma associada vê a própria instituição — e a
    // tela precisa dizer isso, senão uma lista aparada parece uma rede com
    // pouca gente. Quem apara é a regra do Firestore; aqui só se nomeia.
    const s = ctx.sessao;
    const iesFixa = (s && s.papel === 'comite_administrativo'
      && s.coordenadora !== true && s.ies_origem) ? s.ies_origem : null;

    const membros = ctx.membros || [];
    termo = '';
    pagina = 1;
    acumulado = false;

    // O que se faz aqui todo dia é olhar quem está na rede; cadastrar é
    // eventual. Os oito campos ocupavam a tela inteira antes da lista, e o
    // formulário aberto num sistema que já tem membros é convite a digitar
    // por engano. Recolhido, ele continua a um clique — e o bloco é o mesmo
    // `.fc-bloco` do cadastro manual, não um recolhível novo.
    //
    // A busca e a exportação vieram da tabela que ficava embaixo, com a ficha
    // completa: era a MESMA coleção listada duas vezes, e o que a de baixo
    // tinha a mais eram estas duas ações e três campos. Agora é uma lista só.
    host.innerHTML = '<div class="tb-cab">'
        + '<div class="tb-cab-tit">'
          + '<h3>Membros ' + (iesFixa ? 'da ' + esc(iesFixa) : 'da rede') + '</h3>'
          + '<span class="tb-contagem">' + membros.length + ' vínculo(s)</span>'
        + '</div>'
        + '<div class="tb-cab-acoes">'
          + (membros.length > 8
              ? '<input type="search" class="tb-busca mb-busca" id="mb-busca" placeholder="Buscar…"'
                + ' aria-label="Buscar entre os membros">'
              : '')
          + (membros.length
              ? '<details class="tb-export-menu">'
                  + '<summary class="tb-btn tb-export-btn" title="Exportar lista de membros">'
                    + '<i class="fi fi-rr-download" aria-hidden="true"></i> Exportar '
                    + '<i class="fi fi-rr-angle-small-down tb-export-seta" aria-hidden="true"></i>'
                  + '</summary>'
                  + '<div class="tb-export-lista" role="menu">'
                    + '<button type="button" class="tb-export-item" data-exp="xlsx" role="menuitem">'
                      + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> Excel (.xlsx)'
                    + '</button>'
                    + '<button type="button" class="tb-export-item" data-exp="csv" role="menuitem">'
                      + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> CSV (.csv)'
                    + '</button>'
                  + '</div>'
                + '</details>'
              : '')
          + '<button type="button" class="tb-btn tb-btn-mini tb-btn-primario" id="mb-btn-novo-membro" title="Cadastrar novo membro na rede">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Cadastrar membro'
          + '</button>'
        + '</div>'
      + '</div>'
      + recadoHTML()
      + '<div id="mb-lista">' + listaHTML(membros, iesFixa) + '</div>'
      + '<dialog class="mb-modal" id="mb-modal-cadastro" aria-labelledby="mb-modal-titulo">'
        + '<div class="mb-modal-caixa">'
          + '<div class="mb-modal-header">'
            + '<div>'
              + '<h3 id="mb-modal-titulo">Cadastrar membro</h3>'
              + '<span class="mb-modal-subt">Incluir integrante do Comitê Gestor ou coordenações</span>'
            + '</div>'
            + '<button type="button" class="mb-modal-fechar" id="mb-btn-fechar-modal" aria-label="Fechar modal">'
              + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
            + '</button>'
          + '</div>'
          + '<div class="mb-modal-body">'
            + formularioHTML(ctx.temas || [], ctx.projetos || [], iesFixa, ctx.ies || [])
          + '</div>'
        + '</div>'
      + '</dialog>';

    ligarFormulario(host, ctx);
    ligarLista(host, ctx, iesFixa);
    ligarBarra(host, membros, iesFixa);
  }

  window.CGT_MEMBROS_UI = { render, PAPEIS, rotulo };
})();
