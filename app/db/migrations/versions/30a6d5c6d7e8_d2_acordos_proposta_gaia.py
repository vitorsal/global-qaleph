"""d2_acordos_proposta_gaia

Enriquece as parcerias internacionais da Rede GAIA com o conteúdo da proposta
CAPES Global.Edu (submetida em 09/03/2026, seções 2.1–2.4 "g. Parcerias
internacionais em andamento e prospecção").

A importação legada trouxe só parceiro, país, IES e tema: sem data, sem objeto e
com finalidade/tipo padronizados. Esta migração:

  * cria `instrumento` (tipo de vínculo) e `origem` em acordos_cooperacao;
  * preenche, para cada parceria da proposta, a descrição (resumo da
    justificativa), o ano de início quando o texto o informa, o tipo de vínculo
    e a finalidade inferidos do texto, e a vigência quando a proposta a cita;
  * marca as parcerias com origem = 'PROPOSTA_2026' (linha de base);
  * insere 4 parcerias da UNISC (tema Equidade) que a importação legada perdeu.

Backup prévio: backups/acordos_cooperacao_2026-11-20_antes_proposta.sql

Revision ID: 30a6d5c6d7e8
Revises: 2f5cf4b5c6d7
Create Date: 2026-11-20
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "30a6d5c6d7e8"
down_revision: str | Sequence[str] | None = "2f5cf4b5c6d7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

REDE = "gaia"
ORIGEM = "PROPOSTA_2026"

BIO = "Biodiversidade e Sustentabilidade"
SAU = "Saúde Única"
EQU = "Equidade, Diversidade e Redução das Desigualdades"
CIE = "Ciência e Inovação para o Desenvolvimento Sustentável"

# Tipo de vínculo
M = "MOU"  # memorando de entendimento
A = "ACORDO_CONVENIO"  # acordo / convênio formal
C = "COTUTELA_DUPLA"  # cotutela ou dupla titulação
P = "PROJETO_FINANCIADO"  # projeto com financiamento
L = "COLABORACAO"  # colaboração acadêmica sem acordo formal citado
X = "PROSPECCAO"  # parceria em prospecção

# Finalidade
PQ = "PESQUISA_CONJUNTA"
MB = "MOBILIDADE"
RD = "REDES_CONSORCIOS"
OU = "OUTRO"

# (ies, tema, nome_parceiro, ano, instrumento, finalidade, data_fim, descricao)
PARCERIAS = [
    # ── Biodiversidade e Sustentabilidade ────────────────────────────────────
    ("UFG", BIO, "University of Colorado Boulder (CU)", None, L, PQ, None,
     "Parceria de mais de 15 anos na área de Ecologia: disciplinas ministradas, intercâmbio de docentes e discentes e artigos conjuntos (10.1086/726036, 10.1098/rspb.2019.0242, 10.1126/science.aar5452)."),
    ("UFG", BIO, "Universidad Autónoma de Madrid (UAM)", None, L, PQ, None,
     "Parceria entre pesquisadores da rede com artigo conjunto (10.1038/s41597-023-02666-2); proposta de ampliar para biologia molecular e biotecnologia."),
    ("UFG", BIO, "Kansas State University (KSU)", None, L, PQ, None,
     "Parcerias com publicações conjuntas, como a da Science (10.1126/science.abq7768); KSU se destaca em agricultura, ciências biológicas e ecologia."),
    ("UFG", BIO, "Universidade de Lisboa (ULisboa)", None, L, MB, None,
     "Intercâmbio de estudantes e pesquisadores da área de ecotoxicologia; a parceria ainda não resultou em artigos publicados."),
    ("UFG", BIO, "American Museum of Natural History (AMNH)", None, X, PQ, None,
     "Acesso às coleções do museu (vertebrados, invertebrados e fósseis) para a descrição de novas espécies da fauna do Cerrado."),
    ("IFGOIANO", BIO, "Oregon State University (OSU)", None, L, PQ, None,
     "Cooperação em alimentos funcionais e materiais inteligentes para monitoramento de qualidade, com formação de recursos humanos na OSU."),
    ("IFGOIANO", BIO, "Universidad Industrial de Santander (UIS)", None, L, MB, None,
     "Parceria com intercâmbio e pesquisa em agricultura sustentável."),
    ("IFGOIANO", BIO, "Universidad de Zaragoza (UNIZAR)", None, L, PQ, None,
     "Colaboração em compostos bioativos e filmes biodegradáveis, iniciada com estágio sanduíche de doutorado de pesquisadora do IF Goiano."),
    ("IFGOIANO", BIO, "Universidad de O'Higgins (UOH)", None, A, MB, None,
     "Acordo assinado prevendo intercâmbio de estudantes e pesquisadores e projetos conjuntos em conservação de espécies e sistemas agroflorestais."),
    ("IFGOIANO", BIO, "Universidad de Ixtlahuaca CUI (CUI)", None, A, PQ, None,
     "Acordo de cooperação prevendo intercâmbio e pesquisas em agroecologia e ciências naturais."),
    ("IFGOIANO", BIO, "Texas A&M University - Dept. of Entomology (TAMU)", None, A, PQ, None,
     "Acordos para formação conjunta e cooperação científica em conservação, genética e agroecologia."),
    ("IFGOIANO", BIO, "University of Florida (UF)", None, A, PQ, None,
     "Acordo de cooperação para cotutelas e pesquisas conjuntas; a área de alimentos se beneficia de mobilidade e projetos compartilhados."),
    ("IFGOIANO", BIO, "Instituto Politécnico de Santarém (IPSantarém)", None, C, PQ, None,
     "Acordos para duplo diploma e cooperação em pesquisa, com troca de estudantes e coautoria em conservação de espécies do Cerrado."),
    ("URCA", BIO, "Senckenberg Gesellschaft für Naturforschung (SGN)", None, M, PQ, None,
     "Memorando de entendimento para pesquisa em história natural no Ceará: trabalho de campo conjunto, acesso a laboratórios e coleções e formação de estudantes."),
    ("UNIFESP", BIO, "California State University, San Bernardino (CSUSB)", None, L, PQ, None,
     "Colaboração do PPGNUT em obesidade e fisiologia da nutrição, liderada pela Profa. Ana Damaso com pesquisadores da CSUSB."),
    ("UNIFESP", BIO, "Katholieke Universiteit Leuven (KU)", None, L, PQ, None,
     "Coautoria do PPGAAI em produção limpa de compósitos para adsorção de fósforo em efluentes (10.1016/j.scp.2023.101206)."),
    ("UNIFESP", BIO, "University of British Columbia - Okanagan Campus (UBCO)", None, L, PQ, None,
     "Rede de pesquisa do PPG-BQ em terapia gênica e celular, com publicações sobre vetores adenovirais."),
    ("UNIFESP", BIO, "University of Oxford - Latin American Centre (LAC)", 2024, P, PQ, None,
     "Parceria firmada em 2024 com o Oxford Vaccine Group em vacinas de adenovírus contra a doença de Chagas; captou recursos da chamada MRC (OPP 711)."),
    ("UNIFESP", BIO, "Université Clermont Auvergne (UCA)", None, L, PQ, None,
     "Colaboração do PPGNUT em obesidade e metabolismo com o pesquisador David Thivel."),
    ("UNIFESP", BIO, "Wageningen University (UR)", None, L, PQ, None,
     "Coautoria do PPGBEMC em modelagem de riscos em áreas marinhas protegidas (10.1016/j.jenvman.2023.118855)."),
    ("UNISC", BIO, "University of KwaZulu-Natal (UKZN)", 2022, P, PQ, None,
     "Parceira do projeto BRICS de tratamento descentralizado de águas residuárias (CNPq/MCTI/BRICS-STI 04/2022), com foco em wetlands e soluções naturais."),
    ("UNISC", BIO, "Birla Institute of Technology & Science (BITS)", 2022, P, PQ, None,
     "Parceira do projeto BRICS (CNPq/MCTI/BRICS-STI 04/2022) em inovação e viabilidade econômica de sistemas sustentáveis de tratamento de águas residuárias."),
    ("UNISC", BIO, "University of Science and Technology Beijing (USTB)", 2022, P, PQ, None,
     "Parceira do projeto BRICS (CNPq/MCTI/BRICS-STI 04/2022) em tratamento de águas residuárias com wetlands construídos e microalgas."),
    ("UNISC", BIO, "Universidad de Almería (UAL)", 2024, L, PQ, None,
     "Parceria iniciada em 2024 com o Dr. Gabriel Acién em biotecnologia de microalgas e bioinsumos, com mobilidade In e Out."),
    ("UNISC", BIO, "University of Greenwich (UG)", 2021, L, PQ, None,
     "Parceria estabelecida em 2021 com o Dr. Yixing Sui em microalgas e bioprodutos; resultou em artigo de ACV (Int J Life Cycle Assess, 2024) e favorece doutorado sanduíche."),
    # ── Saúde Única ──────────────────────────────────────────────────────────
    ("UFG", SAU, "Universidade Nova de Lisboa - Escola Nacional de Saúde Pública (NL-ENSP)", 2021, L, RD, None,
     "Cooperação Triangular África–Portugal–América Latina (SEGIB/Camões), iniciada em 2021, para a formação em enfermagem e atenção primária."),
    ("UFG", SAU, "Universidade de Lisboa (ULisboa)", None, L, PQ, None,
     "Pesquisa sobre fertilizante sustentável e antibióticos na água de abastecimento em Goiás, com intercâmbio e disciplinas conjuntas."),
    ("UFG", SAU, "Universidad Nacional de La Plata (UNLP)", None, L, PQ, None,
     "Estudos conjuntos de fungos entomopatogênicos para biocontrole de vetores, com intercâmbio de pós-graduandos e pós-doutorandos."),
    ("UFG", SAU, "United States Department of Agriculture (USDA)", None, A, PQ, None,
     "Convênio 'Elucidating Tick-fungal Entomopathogen Interactions for Improved Tick Control', com intercâmbio de estudantes e pesquisadores."),
    ("UFG", SAU, "University of Iowa - Carver College of Medicine (UI)", None, A, MB, None,
     "Acordo de cooperação internacional com mobilidade de docentes e discentes, produção conjunta e estudos em epilepsia e neurociências."),
    ("UFG", SAU, "University of Glasgow", 2015, L, PQ, None,
     "Rede colaborativa desde 2015 em saúde animal e produção leiteira, com pós-doutorados, coorientação de doutorado e publicações de alto impacto."),
    ("URCA", SAU, "Université Paris Cité (UParis)", None, L, PQ, None,
     "Parceria de cerca de 5 anos com o Prof. Raimundo Oliveira Júnior em produtos naturais de fungos endofíticos; artigos e eventos conjuntos."),
    ("URCA", SAU, "Kyung Hee University", None, L, PQ, None,
     "Parceria de cerca de 6 anos com o Prof. Bonglee Kim em produtos naturais de plantas alimentícias; artigos e eventos conjuntos."),
    ("URCA", SAU, "Selçuk Üniversitesi (SU)", None, L, PQ, None,
     "Parceria de cerca de 7 anos com o Prof. Gokhan Zengin em produtos naturais; artigos e visita de doutoranda à instituição."),
    ("URCA", SAU, "La Rochelle Business School", None, L, PQ, None,
     "Parceria de cerca de 5 anos com o Prof. Laurent Picot em produtos naturais de organismos marinhos; artigos e eventos conjuntos."),
    ("UFRRJ", SAU, "Universidade do Minho (UM)", None, L, RD, None,
     "Docente do PPGPSI integra a Comissão Científica e Cultural da instituição."),
    ("UFRRJ", SAU, "Universidade Rovuma (UniRovuma)", None, L, OU, None,
     "Docentes do PPGPSI ministram disciplinas e orientam alunos no curso de doutoramento."),
    ("UFRRJ", SAU, "Universidad de Buenos Aires (UBA)", None, L, MB, None,
     "Parceria do PPGPSI em psicanálise e psicologia social, com intercâmbio de docentes, eventos e publicações conjuntas."),
    ("UFRRJ", SAU, "Universidad de la República Uruguay (UdelaR)", None, L, PQ, None,
     "Colaboração do PPGPSI em saúde mental coletiva e clínica social, com seminários internacionais."),
    ("UFRRJ", SAU, "Universidade Fernando Pessoa (UFP)", None, L, PQ, None,
     "Parceria com o LEVICA (UFRRJ) em estudos sobre violência contra crianças e adolescentes."),
    ("UFRRJ", SAU, "Universidad Nacional Autónoma de México (UNAM)", None, L, RD, None,
     "Parceria do PPGPSI em psicologia comunitária e processos de subjetivação, com docentes em redes latino-americanas de pesquisa."),
    ("UFRRJ", SAU, "Université Paris Seine", None, L, PQ, None,
     "Cooperação do PPGPSI em psicanálise e filosofia, com coorientações e missões de pesquisa."),
    ("UFRRJ", SAU, "Université Paris Diderot - Paris VII", None, L, PQ, None,
     "Projeto Trauma e Catástrofe, com o PPG em Teoria Psicanalítica da UFRJ e o CRPMS (École Doctorale de Psychanalyse)."),
    ("UNIFESP", SAU, "Universidade de Lisboa (ULisboa)", None, L, PQ, None,
     "Colaboração do PPG-BM (Prof. João Bosco Pesquero) em bioquímica de sistemas e bases moleculares da COVID-19, visando cotutelas."),
    ("UNIFESP", SAU, "University of Iowa - Carver College of Medicine (UI)", None, L, PQ, None,
     "Cirurgia translacional e ortopedia com o grupo da University of Iowa; artigos conjuntos (2023 e 2025) sobre IA e fraturas do tornozelo."),
    ("UNIFESP", SAU, "Osaka University", None, L, PQ, None,
     "Coautoria do PPG-OCV com o Departamento de Biotecnologia sobre técnicas e segurança de injeções intravítreas."),
    ("UNIFESP", SAU, "University of California, San Diego - Dept. of Pediatrics", None, L, PQ, None,
     "Pesquisa em mecanismos de doenças cardiovasculares, neuropsiquiátricas e câncer, e desenvolvimento de fármacos e biomarcadores."),
    ("UNIFESP", SAU, "Duke University", None, L, PQ, None,
     "Colaboração do PPG-MT com o Prof. Renato Delascio Lopes (DCRI); ensaio clínico multicêntrico publicado no JAMA sobre IECA/BRA na COVID-19."),
    ("UNISC", SAU, "Michigan State University (MSU)", 2018, P, PQ, None,
     "Parceria desde 2018 com a Dra. Karin Pfeiffer: 10 artigos, 10 missões de curta duração e editais FAPERGS, CNPq e Fulbright."),
    ("UNISC", SAU, "University of Illinois, Urbana-Champaign (UIUC)", None, X, RD, None,
     "Articulação com a Women for One Health Network e o Prof. Ian Brooks em governança e gestão de riscos socioambientais, com adaptação ao Cerrado."),
    ("UNISC", SAU, "University of Oxford", 2024, L, PQ, None,
     "Parceria iniciada com artigo de 2024 sobre stewardship antimicrobiano (Braz J Infect Dis); colaboração com o Oxford Value and Stewardship Programme."),
    ("UNISC", SAU, "Western Norway University of Applied Sciences (HVL)", 2019, P, PQ, None,
     "Parceria desde 2019 com o Prof. Lars Bo Andersen: 16 artigos conjuntos e três projetos FAPERGS/CNPq."),
    # ── Equidade, Diversidade e Redução das Desigualdades ────────────────────
    ("UFG", EQU, "Universidad de Buenos Aires (UBA)", None, A, MB, None,
     "Acordos bilaterais com estágios sanduíche (2018, 2019 e 2025), recepção de doutoranda (2024) e pós-doutorado de docente na UBA."),
    ("UFG", EQU, "Universidad Nacional de Córdoba (UNC)", 2023, P, MB, None,
     "Convênios de cooperação com financiamento (edital CNPq 14/2023), pós-doutorado docente em 2024, doutorado sanduíche e publicações conjuntas."),
    ("UFG", EQU, "Università degli Studi Roma Tre (UniRoma3)", None, L, MB, None,
     "Professor visitante e pós-doutorados; convênio de cotutela de doutorado com o PPGLL em tramitação."),
    ("UFG", EQU, "Università degli Studi di Cagliari (UniCa)", None, L, RD, None,
     "Estudos interculturais, direitos humanos e migrações, com articulação pela Cátedra Sérgio Vieira de Mello (ACNUR)."),
    ("UFG", EQU, "Università di Pisa", None, L, MB, None,
     "Estudos linguísticos e cultura brasileira, com intercâmbio de pesquisadores, doutorado sanduíche e pós-doutorado."),
    ("UFG", EQU, "Universidad Cooperativa de Colombia (UCC)", None, L, MB, None,
     "Intercâmbio de discentes (sanduíche e pleno) e experiências de ensino com PPGs da UFG."),
    ("UFG", EQU, "Universidad de Guadalajara", None, L, OU, None,
     "A UFG atua na criação de cursos de pós-graduação junto à universidade."),
    ("UFG", EQU, "Université Paris Nanterre (UPN)", None, L, OU, None,
     "Professores da Paris Nanterre atuam em cursos de pós-graduação da UFG."),
    ("UFG", EQU, "University of Calgary (UCalgary)", 2021, A, MB, None,
     "Convênio de 2021 da Werklund School of Education com a UFG (Teaching Across Borders): estágio docente, sanduíche e pós-doutorado."),
    ("URCA", EQU, "Universidade Nova de Lisboa - Fac. Ciências Sociais e Humanas (UNL-FCSH)", 2023, L, PQ, None,
     "Pós-doutoramento (2023–2024) de docente do Mestrado em Educação no CICS.NOVA e no Observatório Nacional da Violência e Gênero."),
    ("URCA", EQU, "Escola Superior de Enfermagem do Porto (ESEP)", 2023, L, PQ, None,
     "Projeto multicêntrico Brasil–Portugal iniciado após visita técnica em 2023, com dois projetos de pesquisa (com UECE e UFC)."),
    ("UFRRJ", EQU, "Universidad de Guadalajara", None, L, MB, None,
     "Parceria do PPGPCS em patrimônio cultural e turismo, com intercâmbio de docentes e discentes e eventos conjuntos."),
    ("UFRRJ", EQU, "Universidade dos Açores (UAç)", None, L, PQ, None,
     "Projeto 'A E/Imigração Açoriana para o Brasil no Século XX', coordenado por professora do PPGPCS."),
    ("UFRRJ", EQU, "Universidade de Lisboa (ULisboa)", None, A, OU, None,
     "Acordo com a Faculdade de Belas Artes que trouxe o Prof. Luís Jorge Gonçalves para o curso 'Narrativas do Patrimônio' (2018)."),
    ("UNIFESP", EQU, "University College London (UCL)", None, L, RD, None,
     "Colaboração em epidemiologia de transtornos mentais, com inserção nos consórcios ENIGMA e BRAIN."),
    ("UNIFESP", EQU, "Columbia Pacific University (CPU)", None, P, PQ, None,
     "O texto da proposta descreve a Columbia University (EUA): saúde mental e desigualdades, com financiamento NIH/GACD e projetos multicêntricos."),
    ("UNIFESP", EQU, "Harvard University - Harvard Medical School", None, P, RD, None,
     "Saúde mental global, com participação em redes e captação junto a fundações (ex.: Bill & Melinda Gates Foundation)."),
    ("UNIFESP", EQU, "Universidad Complutense de Madrid (UCM)", None, P, PQ, None,
     "Pesquisa comparativa do PPGSC sobre desinformação em saúde, financiada pelo CAPES-PrInt."),
    ("UNIFESP", EQU, "Yale University", None, L, MB, None,
     "Estágios de pesquisa de discentes e coautoria em negligência infantil, violência de gênero e migração forçada."),
    ("UNISC", EQU, "Universidad de Buenos Aires (UBA)", None, L, RD, None,
     "Congresso Internacional Ensino Médio e Educação Integral na América Latina; doutoranda PDSE recebida pela Profa. Fernanda Saforcada; rede ALIE."),
    ("UNISC", EQU, "The Ohio State University (OSU)", 2019, P, PQ, None,
     "Colaboração do PPGL com o Crane Center em leitura compartilhada; projeto FAPERGS 06/2018 com vigência 2019–2025."),
    ("UNISC", EQU, "Universidad de La Sabana", None, L, OU, None,
     "GP Peabiru: seminários, extensão, visitas técnicas e bancas em educação ameríndia e interculturalidade."),
    ("UNISC", EQU, "Universidad Nacional Autónoma de México (UNAM)", None, L, RD, None,
     "Rede APPeAL em alternativas pedagógicas (doutorando via Move La América e estudante PDSE na UNAM) e seminário sobre indústria da informação digital."),
    ("UNISC", EQU, "Université Libre de Bruxelles (ULB)", 2015, L, PQ, None,
     "Colaboração de mais de 10 anos com o PPGL: pós-doutorado sênior em Bruxelas (2015), coleta de dados e publicações conjuntas."),
    # ── Ciência e Inovação para o Desenvolvimento Sustentável ────────────────
    ("UFG", CIE, "Beihang University (BUAA)", None, L, PQ, None,
     "Colaboração do Instituto de Física em técnicas e dispositivos para diagnóstico e tratamento de câncer; cooperação BRICS."),
    ("UFG", CIE, "Associação Fraunhofer Portugal Research", None, A, PQ, None,
     "Acordo formalizado com a UFG: bancas, doutorado sanduíche (PDSE), pós-doutorado e projetos em IoT e IA."),
    ("UFG", CIE, "University of Nottingham", None, L, PQ, None,
     "Pesquisa em modificação de polímeros biodegradáveis e polímeros para manufatura aditiva."),
    ("UFG", CIE, "Diamond Light Source Ltd (Diamond)", None, L, PQ, None,
     "Colaboração existente para acesso a técnicas de luz síncrotron não disponíveis no Sirius."),
    ("UFG", CIE, "Universidad del Quindío", None, C, PQ, None,
     "Convênio de dupla titulação com o PPG em Sistemas e Processos Industriais da UNISC (agricultura, café, IA); na proposta aparece na tabela da UFG."),
    ("UFG", CIE, "Université Grenoble Alpes (UGA)", None, C, PQ, None,
     "Colaboração em materiais fotoluminescentes para LEDs e termoluminescência, estabelecida por acordo de cotutela."),
    ("UFG", CIE, "University of Florida (UF)", None, A, MB, None,
     "Acordo do PPGCC com previsão de mobilidade e projetos em imersividade e realidade virtual com o AKCIT-INF/UFG."),
    ("UFG", CIE, "Universidade de Aveiro (UA)", None, L, PQ, None,
     "Líquidos iônicos em processos de separação e uso racional da água em edificações (projeto sobre indicadores de consumo de água)."),
    ("UFG", CIE, "Universidad del País Vasco, Leioa (UPV-EHU)", None, L, PQ, None,
     "Colaborações em computação e informação quânticas."),
    ("UFG", CIE, "Université Catholique de Louvain (UCL)", None, P, PQ, None,
     "Colaboração com o PPGMAT: visitas, projetos financiados por Brasil e Bélgica e produção conjunta em otimização e machine learning."),
    ("UFG", CIE, "Flinders University", None, A, MB, None,
     "Acordo do PPGCC com visitas de discentes e docentes; governança de dados, ética e regulação da IA."),
    ("UFG", CIE, "Universitat Autònoma de Barcelona (UAB)", None, L, MB, None,
     "Colaboração de cerca de 15 anos com o PPGMAT em sistemas dinâmicos: mobilidade, pós-doutorado, sanduíche e produção conjunta."),
    ("UFG", CIE, "Universidad Nacional de Ingeniería de Perú (UNI)", None, A, MB, None,
     "Acordo do PPGCC com previsão de mobilidade e projetos em inteligência artificial, com produções conjuntas."),
    ("UFG", CIE, "Indian Institute of Technology Gandhinagar (IIT Gandhinagar)", None, A, PQ, None,
     "Convênio com a UFG; em geotecnia, conservação de solos e água em drenagem, irrigação e reservatórios."),
    ("UFG", CIE, "Universidad de Buenos Aires (UBA)", None, C, PQ, None,
     "Sensores inteligentes com nanomateriais; estágios curtos de alunos e orientação em cotutela."),
    ("UFG", CIE, "Università degli Studi di Torino (UNITO)", None, A, PQ, None,
     "Acordo do PPGCC com pós-doutoramento e visitas de docentes (apoio FAPEG) e projetos em informática na saúde mental."),
    ("UFG", CIE, "Bergische Universität Wuppertal", None, P, PQ, None,
     "Projeto 'Plantas nativas brasileiras como fonte de matéria-prima inovadora' (FINEP), com FU Berlin, UFCAT, UNIFESP e LiveAloe; workshops em 2024 e 2025."),
    ("UFG", CIE, "Freie Universität Berlin", None, P, PQ, None,
     "Ensaios biológicos de extratos e óleos de plantas do Cerrado no projeto 'Plantas nativas brasileiras' (FINEP)."),
    ("UFG", CIE, "California Institute of Technology (Caltech)", None, X, PQ, None,
     "Indicada como parceira estratégica em sistemas complexos; a proposta não descreve colaboração em curso."),
    ("UFG", CIE, 'Università degli Studi di Roma "La Sapienza" (UniRoma1)', None, X, MB, None,
     "Plano de cooperação em monitoramento estrutural e controle de turbinas eólicas offshore: mobilidade, disciplina intensiva e workshops."),
    ("UFG", CIE, "China Agricultural University (CAU)", 2025, M, MB, None,
     "Memorando de entendimento assinado em junho de 2025; mobilidade e cursos de verão em máquinas agrícolas para a agricultura familiar."),
    ("UFG", CIE, "École Polytechnique de Montréal", None, L, PQ, None,
     "Colaboração com o grupo da Profa. Clara Santato em materiais nanoestruturados para transistores eletroquímicos (EG-FETs)."),
    ("UFG", CIE, "Université Claude Bernard Lyon 1", None, L, PQ, None,
     "Modelagem e otimização de processos de polimerização multifásica."),
    ("UFG", CIE, "Instituto Politécnico de Portalegre (IPP)", None, A, PQ, "2027-12-31",
     "Acordo de cooperação com a UFG vigente até 2027; projeto INSECTARIUM (PPGEP), premiado em 2024 pelo CIEQV."),
    ("UFG", CIE, "Centre de Coopération Internationale en Recherche Agronomique pour le Développement (CIRAD)", None, L, PQ, None,
     "Biocarvão carbono-negativo: qualidade do material, desempenho energético e termodinâmica."),
    ("UFG", CIE, "University of Birmingham", None, P, PQ, None,
     "Colaboração de mais de 20 anos com o IME/UFG em otimização e algoritmos, com projetos financiados e intercâmbio."),
    ("UFG", CIE, "École Normale Supérieure, Paris (ENS)", None, A, PQ, None,
     "Acordo formal de cooperação científica em sistemas eletrônicos fortemente correlacionados e modelagem de materiais."),
    ("UFG", CIE, "Università degli Studi di Modena e Reggio Emilia (UNIMORE)", 2024, P, PQ, None,
     "Acordo formal com o IME/UFG e projeto 'Cooperação entre América e Europa…' (Chamada MCTI/CNPq 16/2024) em otimização combinatória."),
    ("UFG", CIE, "Institut Polytechnique de Grenoble (INP)", None, A, MB, "2026-05-31",
     "Acordo de cooperação acadêmica ativo até maio de 2026; missões BRAFITEC e pesquisa com o laboratório G-SCOP em Indústria 4.0/5.0."),
    ("UFRRJ", CIE, "Universidad Nacional Autónoma de México (UNAM)", None, L, MB, None,
     "Cooperação do LQBioN em produtos naturais de origem vegetal e animal, com intercâmbio de pós-graduandos e missões técnicas."),
    ("UFRRJ", CIE, "Universidad Nacional Autónoma de México (UNAM) - PPGEQ", None, L, PQ, None,
     "Cooperação do PPGEQ em tecnologias biotecnológicas e termoquímicas para matérias-primas agroindustriais, com missões e mobilidade discente."),
    ("UFRRJ", CIE, "Universidad Nacional Mayor de San Marcos (UNMSM)", None, L, PQ, None,
     "Cooperação do PPGMMC com o pesquisador Erik Papa Quiroz em otimização multiobjetivo e teoria de controle."),
    ("UFRRJ", CIE, "Polska Akademia Nauk (PAN)", None, L, MB, None,
     "Missões de alunos e docentes do LQBioN em óleos essenciais e produtos naturais para medicina veterinária e agronomia."),
    ("UFRRJ", CIE, "Universidad Nacional de La Plata (UNLP)", None, L, MB, None,
     "Modelagem matemática em agroecologia e saúde pública (biomatemática, epidemiologia), com intercâmbio docente e discente."),
    ("UFRRJ", CIE, "Universidad Nacional Agraria La Molina (UNALM)", None, L, PQ, None,
     "Projeto 'Transformando la industria alimentaria aplicando biotecnología', com o PPGEQ."),
    ("UFRRJ", CIE, "Université d'Avignon - CERI", None, L, MB, None,
     "Missões do PPGMMC no CERI realizadas há quase 10 anos."),
    ("UFRRJ", CIE, "University of Colorado, Boulder (CU)", None, L, PQ, None,
     "Parceria de mais de 15 anos via PPGMMC: disciplinas, intercâmbio de docentes e discentes e artigos."),
    ("UFRRJ", CIE, "University College Dublin (UCD)", None, L, PQ, None,
     "PPGEQ: polímeros biodegradáveis, biotecnologia e engenharia química aplicada à saúde, com publicações e orientação conjunta."),
    ("UFRRJ", CIE, "University of London - University College London (UCL)", None, L, PQ, None,
     "PPGEQ: dissolução e dinâmica de fluidos e biomateriais com liberação controlada de compostos naturais."),
    ("UFRRJ", CIE, "Università degli Studi di Bari Aldo Moro (UNIBA)", None, L, PQ, None,
     "PPGEQ: catálise e biotransformação de óleos vegetais."),
    ("UFRRJ", CIE, "Universidad de Córdoba, España (UCO)", None, L, RD, None,
     "PPGEQ: biotecnologia, biocombustíveis e química sustentável, em redes da AUIP."),
    ("UFRRJ", CIE, "Universidad Autónoma de Madrid (UAM)", None, L, PQ, None,
     "PPGEQ: biocatálise, imobilização de enzimas em nanopartículas e biotecnologia aplicada."),
]

# Parcerias da proposta que a importação legada não trouxe (UNISC, tema Equidade).
# (ies, tema, nome, pais, regiao, ano, instrumento, finalidade, descricao)
NOVAS = [
    ("UNISC", EQU, "Linnéuniversitetet (LNU)", "Suécia", "EUROPA", 2018, L, RD,
     "Profa. Ana Cláudia Munari Domingos é filiada à International Society for Intermedial Studies desde o pós-doutorado no IMS (2018) e membro do IMS Literacy desde 2025."),
    ("UNISC", EQU, "Universidad Nacional de Río Cuarto (UNRC)", "Argentina", "AMERICA_LATINA_CARIBE", None, A, PQ,
     "Convênio de mais de dez anos com orientação conjunta, cursos e o livro 'Rurbanidade e Tecnologias da Comunicação' (2025)."),
    ("UNISC", EQU, "Universidade Nova de Lisboa - Fac. Ciências Sociais e Humanas (UNL-FCSH)", "Portugal", "EUROPA", None, L, RD,
     "Participação da Profa. Ana Cláudia Munari no Observatório Social para IA e dados digitais (iNova Media Lab/ICNOVA)."),
    ("UNISC", EQU, "Universidad Nacional de Córdoba (UNC)", "Argentina", "AMERICA_LATINA_CARIBE", 2024, L, PQ,
     "Colaboração do PPGL com a Facultad de Lenguas desde 2024 (pós-doutorado do Prof. Rafael Guimarães) e colóquio internacional em 2025."),
]

INSTRUMENTOS = (M, A, C, P, L, X)


def upgrade() -> None:
    op.add_column("acordos_cooperacao", sa.Column("instrumento", sa.String(32), nullable=True))
    op.add_column("acordos_cooperacao", sa.Column("origem", sa.String(32), nullable=True))
    op.create_check_constraint(
        "ck_acordos_cooperacao_instrumento",
        "acordos_cooperacao",
        "instrumento IS NULL OR instrumento IN ("
        + ", ".join(f"'{i}'" for i in INSTRUMENTOS)
        + ")",
    )

    conn = op.get_bind()
    existe_rede = conn.execute(
        sa.text("SELECT 1 FROM painel_config WHERE rede_id = :r"), {"r": REDE}
    ).first()
    if not existe_rede:
        return

    upd = sa.text(
        """
        UPDATE acordos_cooperacao
           SET descricao = :descricao, ano = CAST(:ano AS integer),
               instrumento = CAST(:instrumento AS varchar),
               finalidade = :finalidade, data_fim = CAST(:data_fim AS date),
               status = CASE WHEN CAST(:instrumento AS varchar) = 'PROSPECCAO'
                             THEN 'em_negociacao' ELSE status END,
               origem = :origem, atualizado_em = NOW()
         WHERE rede_id = :rede AND instituicao_id = :ies AND tema_id = :tema
           AND nome_parceiro = :nome
        """
    )
    for ies, tema, nome, ano, inst, fin, fim, desc in PARCERIAS:
        conn.execute(
            upd,
            {
                "descricao": desc, "ano": ano, "instrumento": inst, "finalidade": fin,
                "data_fim": fim, "origem": ORIGEM, "rede": REDE, "ies": ies,
                "tema": tema, "nome": nome,
            },
        )

    ins = sa.text(
        """
        INSERT INTO acordos_cooperacao
            (id, rede_id, instituicao_id, nome_parceiro, pais, regiao_geografica, is_brics,
             tipo_parceria, finalidade, tema_id, nivel_abrangencia, status, descricao, ano,
             instrumento, origem, criado_em, atualizado_em)
        SELECT gen_random_uuid(), CAST(:rede AS varchar), CAST(:ies AS varchar),
               CAST(:nome AS varchar), :pais, :regiao, false,
               'ACADEMICA_CIENTIFICA', :finalidade, CAST(:tema AS varchar), 'institucional',
               'ativo', :descricao, CAST(:ano AS integer), :instrumento, :origem, NOW(), NOW()
         WHERE NOT EXISTS (
             SELECT 1 FROM acordos_cooperacao
              WHERE rede_id = CAST(:rede AS varchar) AND instituicao_id = CAST(:ies AS varchar)
                AND tema_id = CAST(:tema AS varchar) AND nome_parceiro = CAST(:nome AS varchar))
        """
    )
    for ies, tema, nome, pais, regiao, ano, inst, fin, desc in NOVAS:
        conn.execute(
            ins,
            {
                "rede": REDE, "ies": ies, "nome": nome, "pais": pais, "regiao": regiao,
                "finalidade": fin, "tema": tema, "descricao": desc, "ano": ano,
                "instrumento": inst, "origem": ORIGEM,
            },
        )


def downgrade() -> None:
    conn = op.get_bind()
    for ies, tema, nome, *_ in NOVAS:
        conn.execute(
            sa.text(
                "DELETE FROM acordos_cooperacao WHERE rede_id = :r AND instituicao_id = :i "
                "AND tema_id = :t AND nome_parceiro = :n AND origem = :o"
            ),
            {"r": REDE, "i": ies, "t": tema, "n": nome, "o": ORIGEM},
        )
    op.drop_constraint("ck_acordos_cooperacao_instrumento", "acordos_cooperacao", type_="check")
    op.drop_column("acordos_cooperacao", "origem")
    op.drop_column("acordos_cooperacao", "instrumento")
