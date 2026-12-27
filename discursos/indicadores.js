/* =========================================================
   Indicadores e Som/Palco
   - Quadro dos publicadores (index.html): aba "Indicadores e Som" + "Preparação da lista" (login do indicador)
   - Preparação (coordenador.html): aba "Indicadores" (login do coordenador)
   Coleções no Firestore:
     ind_programacao/{AAAA-MM-DD}: uma reunião (leitura pública)
       { data, tipo: "meio"|"fim", v1 (Áudio), v2 (Vídeo), palco, a1 (Auditório), e1 (Entrada),
         zoom (Zoom), a2 (Estacionamento), visita (true = semana da visita, reunião na terça), atualizado }
     ind_celebracao/{AAAA}: a Celebração da Morte de Cristo do ano (uma por ano; leitura como ind_programacao)
       { data: "AAAA-MM-DD", hora: "HH:MM" | "", v1, v2, palco, a1, e1, zoom, a2: [nomes] (listas: pode ter mais de um), atualizado }
       Na semana dela, o cartão do meio de semana dá lugar ao da Celebração (a reunião salva não é apagada, só fica escondida).
     ind_nomes/lista: { som: [...], palco: [...], ind: [...] } (só o indicador e o coordenador)
     ind_config/publicar: { aPartirDe (data/hora), aPartirDeTexto: "AAAA-MM-DD" | null } (todos leem; só o coordenador muda)
       Sem data (Indefinido), a aba fica escondida para os publicadores, como a Vida e Ministério.
   O login do indicador usa um app Firebase separado ("indicadores"): a sessão dele não se mistura
   com a do coordenador neste aparelho, e "Sair" não desconecta o coordenador.
   ========================================================= */
(function(){
  const COL_PROG = "ind_programacao", COL_NOMES = "ind_nomes", COL_CONFIG = "ind_config", COL_CEL = "ind_celebracao";
  const NOME_CEL = "Celebração da Morte de Cristo";
  // As funções, na ordem em que aparecem na edição, no quadro, na Prévia e na impressão (uma por linha)
  const CAMPOS = ["v1", "v2", "palco", "a1", "e1", "zoom", "a2"];
  // As seções de cada cartão
  const SECOES = [["SOM E PALCO", ["v1", "v2", "palco"]], ["INDICADORES", ["a1", "e1", "zoom", "a2"]]];
  // O login da "Preparação da lista" é sempre deste e-mail (o mesmo das regras do Firestore): a janela só pede a senha
  const EMAIL_IND = "indicadores.nagoya@gmail.com";
  const ROTULO = { v1: "Áudio", v2: "Vídeo", palco: "Palco", a1: "Auditório", e1: "Entrada", zoom: "Zoom", a2: "Estacionamento" };
  // Três listas de nomes: cada uma aparece só nos seus campos (uma pessoa pode estar em mais de uma)
  const LISTAS = [["som", "Áudio e Vídeo"], ["palco", "Palco"], ["ind", "Indicadores"]];
  const LISTA_DO_CAMPO = { v1: "som", v2: "som", palco: "palco", a1: "ind", e1: "ind", zoom: "ind", a2: "ind" };
  // Nomes da planilha (usados enquanto a lista ainda não foi salva no site)
  const NOMES_PADRAO = {
    som: ["André.A", "Brian", "Johnny", "Mauro", "William"],
    palco: ["André.A", "Johnny", "William"],
    ind: ["Amarildo", "Carlos", "Juan", "Kamei", "Katsunori", "Machida", "Marlon", "Massao", "Massumi", "Mauro", "Rodrigo", "Williames"]
  };
  // Programação da planilha (dez/2026 a jan/2027), para o botão único "Importar programação da planilha".
  // [data, Áudio, Vídeo, Palco, Auditório, Estacionamento, Zoom, Entrada]
  const COLUNAS_PLANILHA = ["v1", "v2", "palco", "a1", "a2", "zoom", "e1"];
  const PLANILHA = [
    ["2026-12-01", "Brian", "Mauro", "William", "Carlos", "Kamei", "Massao", "Massumi"],   // semana da visita: terça
    ["2026-12-07", "William", "André.A", "Johnny", "Massao", "Massumi", "Rodrigo", "Marlon"],
    ["2026-12-14", "William", "André.A", "Johnny", "Amarildo", "Marlon", "Katsunori", "Rodrigo"],
    ["2026-12-21", "William", "André.A", "Johnny", "Williames", "Mauro", "Amarildo", "Machida"],
    ["2026-12-28", "William", "André.A", "Johnny", "Carlos", "Massao", "Williames", "Juan"],
    ["2027-01-05", "Johnny", "William", "André.A", "Katsunori", "Massumi", "Carlos", "Machida"],
    ["2027-01-12", "Johnny", "William", "André.A", "Kamei", "Juan", "Katsunori", "Rodrigo"],
    ["2027-01-19", "Johnny", "William", "André.A", "Massao", "Kamei", "Williames", "Marlon"],
    ["2026-12-05", "Brian", "Mauro", "Johnny", "Amarildo", "Katsunori", "Rodrigo", "Juan"],
    ["2026-12-12", "William", "André.A", "Johnny", "Williames", "Marlon", "Machida", "Mauro"],
    ["2026-12-19", "William", "André.A", "Johnny", "Amarildo", "Juan", "Massao", "Massumi"],
    ["2026-12-26", "William", "André.A", "Johnny", "Mauro", "Kamei", "Carlos", "Machida"],
    ["2027-01-02", "Johnny", "William", "André.A", "Williames", "Amarildo", "Katsunori", "Rodrigo"],
    ["2027-01-09", "Johnny", "William", "André.A", "Carlos", "Juan", "Massao", "Machida"],
    ["2027-01-16", "Johnny", "William", "André.A", "Katsunori", "Massumi", "Juan", "Machida"],
    ["2027-01-23", "Johnny", "William", "André.A", "Mauro", "Marlon", "Carlos", "Rodrigo"]
  ];
  const ordenar = l => l.slice().sort((a, b) => a.localeCompare(b, "pt"));
  const nomesVazios = () => ({ som: [], palco: [], ind: [] });
  const RESP_PADRAO = { resp: "Amarildo Teixeira", ajud: "Massumi Tanaka" };
  const ehAnciaoPortal = () => !!(window.PORTAL && window.PORTAL.papel === "anciao");
  const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const DIAS = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const limpa = v => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const chaveNome = v => limpa(v).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const parseISO = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hoje = () => iso(new Date());
  const somaDias = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
  const segunda = s => { const d = parseISO(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
  // Meio de semana: segunda-feira até dezembro de 2026; terça-feira a partir de janeiro de 2027
  // (a mesma regra de VM_DIA_REUNIAO no site). Fim de semana: sábado.
  // Até dez/2026, na semana da visita do superintendente a reunião passa para terça:
  // a reunião fica salva com a data da terça e "visita: true" (marcado em "Reunião na terça (visita)").
  const TERCA_SEMPRE = "2027-01-01";
  const podeMarcarVisita = seg => seg < TERCA_SEMPRE;
  const ehVisita = seg => { if (!podeMarcarVisita(seg)) return false; const t = somaDias(seg, 1), d = st.ed[t] || st.prog[t]; return !!(d && d.visita); };
  // ---- Celebração da Morte de Cristo (uma por ano) ----
  // Guardada como { ano, data, hora, tipo: "cel", listas: { v1: [...], ..., a2: [...] } }
  const anoDe = id => id.slice(0, 4);
  const copia = x => JSON.parse(JSON.stringify(x));
  const celDoc = (ano, d) => ({ ano, data: d.data, hora: limpa(d.hora).slice(0, 5), tipo: "cel",
    listas: Object.fromEntries(CAMPOS.map(c => [c, Array.isArray(d[c]) ? d[c].map(limpa) : (limpa(d[c]) ? [limpa(d[c])] : [])])) });
  // salvas = true: só o que já está salvo (quadro e Prévia); senão, com as mudanças da edição (null = apagada)
  const celDe = (ano, salvas) => (!salvas && ano in st.edCel) ? st.edCel[ano] : (st.cel[ano] || null);
  const todasCel = salvas => [...new Set(Object.keys(st.cel).concat(salvas ? [] : Object.keys(st.edCel)))].sort().map(a => celDe(a, salvas)).filter(Boolean);
  const celDaSemana = (seg, salvas) => todasCel(salvas).find(c => segunda(c.data) === seg) || null;
  // Estacionamento tem sempre 2 campos na Celebração (o 2º é opcional); as outras funções, 1
  const minSlots = c => c === "a2" ? 2 : 1;
  const reunioesDaSemana = seg => {
    const cel = celDaSemana(seg);
    return [
      cel ? { id: cel.data, tipo: "cel", ano: cel.ano } : { id: somaDias(seg, seg >= TERCA_SEMPRE || ehVisita(seg) ? 1 : 0), tipo: "meio" },
      { id: somaDias(seg, 5), tipo: "fim" }
    ];
  };
  const dataLonga = id => { const d = parseISO(id), dia = DIAS[d.getDay()]; return `${dia[0].toUpperCase()}${dia.slice(1)}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const dataCurta = id => { const d = parseISO(id); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`; };
  const dataLongaAno = id => `${dataLonga(id)} de ${id.slice(0, 4)}`;
  const nomeTipo = t => t === "fim" ? "Fim de semana" : t === "cel" ? NOME_CEL : "Meio de semana";
  // Os nomes de uma função (na Celebração pode haver mais de um; os campos vazios não contam)
  const slotsDe = (r, c) => r.tipo === "cel" ? (r.listas[c] || []) : [r[c]];
  const nomesDe = (r, c) => slotsDe(r, c).map(limpa).filter(Boolean);
  const temNome = r => !!r && CAMPOS.some(c => nomesDe(r, c).length);
  const vazio = (id, tipo) => Object.assign({ data: id, tipo }, Object.fromEntries(CAMPOS.map(c => [c, ""])));

  // ---- estado ----
  const st = {
    ctx: null,              // { pagina, fs, config, redesenhar }
    prog: {},               // reuniões salvas (id → doc)
    nomes: { som: [], palco: [], ind: [] },
    carregado: false,
    pubData: null,          // "Mostrar a partir de" (AAAA-MM-DD) ou null (Indefinido)
    editando: false,        // quadro: a Preparação da lista está aberta
    edCarregado: false,
    ed: {}, edNomes: { som: [], palco: [], ind: [] }, sujo: false,
    cel: {}, edCel: {}, celErro: null,   // Celebração: salvas (ano → doc) e em edição (ano → doc | null = apagar)
    aba: "prog",            // edição: "prog" | "nomes" | "imp" | "previa"
    mes: null,              // edição: mês aberto (AAAA-MM)
    mesQ: null,             // quadro e Prévia: mês aberto (AAAA-MM); null = o primeiro que tiver reunião
    estado: "",
    app: null, auth: null, fsInd: null, usuario: null
  };
  // Firestore usado para gravar: no quadro, o do app "indicadores" (com o login do indicador); na Preparação, o do coordenador
  const fsEscrita = () => st.ctx.pagina === "publico" ? st.fsInd : st.ctx.fs;
  const redesenhar = () => st.ctx && st.ctx.redesenhar && st.ctx.redesenhar();

  // ---- estilos (os dois arquivos usam o mesmo módulo) ----
  function estilos(){
    if (document.getElementById("ind-estilos")) return;
    const s = document.createElement("style");
    s.id = "ind-estilos";
    s.textContent = `
/* Visual próprio da parte de Indicadores (azul-escuro). As cores ficam só dentro de .ind-app e .ind-dlg: o resto do site não muda. */
.ind-app,.ind-dlg{--tinta:#e8eefc;--suave:#a3b4da;--superficie:#101d3d;--papel:#0a1226;--linha:#26396d;--salvia:#4ade80;--salvia-claro:#0f2f22;--alerta:#fca5a5;--alerta-claro:#3b1620;
  --i-azul:#3b82f6;--i-verde:#22c55e;--i-campo:#0b1731;color:var(--tinta);color-scheme:dark}
.ind-app{background-color:#0a1226;background-image:linear-gradient(rgba(125,165,255,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(125,165,255,.055) 1px,transparent 1px);background-size:28px 28px;border-radius:18px;padding:1.2rem}
.ind-topo{display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;justify-content:space-between;margin:0 0 .9rem}
.ind-topo-dir{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
.ind-titulo{margin:0;font-family:var(--serif,serif);font-size:1.45rem;line-height:1.2;color:var(--tinta)}
.ind-selo{display:inline-flex;align-items:center;gap:.45rem;padding:.35rem .8rem;border-radius:999px;font-size:.85rem;font-weight:600;background:#0f2f22;border:1px solid #1f7a45;color:#86efac}
.ind-selo::before{content:"";width:.55rem;height:.55rem;border-radius:50%;background:var(--i-verde)}
.ind-selo.off{background:#2a2f3d;border-color:#4b5568;color:#cbd5e1}.ind-selo.off::before{background:#94a3b8}
.ind-bt{min-height:2.6rem;padding:.5rem 1rem;border:1px solid transparent;border-radius:10px;background:#2563eb;color:#fff;font:inherit;font-weight:600;cursor:pointer}
.ind-bt:hover:not(:disabled){filter:brightness(1.12)}
.ind-bt.verde{background:#15803d}
.ind-bt.sec{background:#16264f;border-color:#2f4680;color:#e8eefc}
.ind-bt:disabled{opacity:.4;cursor:default}
.ind-app :focus-visible,.ind-dlg :focus-visible{outline:2px solid #93c5fd;outline-offset:2px}
.ind-abas{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 .8rem;padding:.35rem;background:#0d1832;border:1px solid var(--linha);border-radius:12px}
.ind-abas button{flex:1 1 8rem;min-height:2.6rem;border:0;border-radius:9px;background:none;color:var(--suave);font:inherit;font-weight:600;cursor:pointer}
.ind-abas button[aria-selected="true"]{background:#2563eb;color:#fff}
.ind-meses{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:.5rem;margin:0 0 1rem}
.ind-meses .ind-bt{padding:.5rem .7rem}
.ind-lista{display:grid;gap:1.3rem}
.ind-sem{margin:0 0 1.4rem}
.ind-lista .ind-sem{margin:0}
.ind-sem > h3{margin:0 0 .55rem;font-size:1.08rem;color:var(--tinta)}
.ind-semana{display:grid;gap:.8rem}
.ind-semana + .ind-semana{margin-top:.8rem}
.ind-reu{background:var(--superficie);border:1px solid var(--i-azul);border-top-width:4px;border-radius:14px;padding:.7rem .95rem .9rem}
.ind-reu.fim{border-color:var(--i-verde)}
.ind-reu h4{margin:0;font-size:1rem;display:flex;flex-wrap:wrap;gap:.35rem .6rem;align-items:center;align-content:flex-start;justify-content:space-between;color:var(--tinta)}
.ind-etq{padding:.2rem .65rem;border-radius:999px;font-size:.78rem;font-weight:600;background:#17336b;color:#bfdbfe}
.ind-reu.fim .ind-etq{background:#0f3a26;color:#bbf7d0}
.ind-reu.cel{border-color:#c084fc;background:linear-gradient(180deg,#25173f,var(--superficie) 6rem)}
.ind-reu.cel .ind-etq,.ind-etq.cel{background:#4c1d72;color:#f3e8ff}
.ind-reu.cel .ind-sec{color:#d8b4fe}
.ind-reu.cel h4 > span:first-child{color:#f3e8ff}
.ind-slots{display:grid;gap:.3rem;min-width:0}
.ind-slot{display:flex;gap:.3rem;align-items:center;min-width:0}
.ind-slot select{flex:1}
.ind-x{flex:none;width:2.2rem;height:2.2rem;border:1px solid #5b3a85;border-radius:8px;background:#2a1747;color:#f3e8ff;font:inherit;font-size:1.1rem;line-height:1;cursor:pointer}
.ind-mais{flex:none;white-space:nowrap;background:none;border:0;padding:.3rem .1rem;color:#d8b4fe;font:inherit;font-size:.85rem;font-weight:600;text-decoration:underline;cursor:pointer}
.ind-bt.cel{background:#7e22ce}
.ind-cel-cartao{border-color:#7e3fb8;background:linear-gradient(180deg,#22163b,var(--superficie))}
.ind-cel-lista{list-style:none;margin:.7rem 0 .2rem;padding:0}
.ind-cel-lista li{display:flex;flex-wrap:wrap;gap:.3rem .8rem;align-items:center;border-top:1px solid var(--linha);padding:.45rem 0}
.ind-cel-lista li b{color:#e9d5ff}
.ind-cel-lista li span{flex:1 1 14rem}
.ind-cel-lista button{background:none;border:0;padding:.3rem .2rem;font:inherit;font-size:.88rem;text-decoration:underline;cursor:pointer;color:#93c5fd}
.ind-cel-lista button.apagar{color:var(--alerta)}
.ind-dlg label{display:block;margin:0 0 .7rem}
.ind-dlg label span{display:block;font-size:.85rem;color:var(--suave);margin:0 0 .2rem}
.ind-dlg input[type=date],.ind-dlg input[type=time]{width:100%;box-sizing:border-box;padding:.5rem .6rem;border:1px solid #33497f!important;border-radius:9px;font:inherit;background:#0b1731!important;color:#e8eefc!important;-webkit-text-fill-color:#e8eefc;color-scheme:dark;opacity:1}
.ind-etq.visita{background:#4a3a0d!important;color:#fde68a!important}
.ind-sec{margin:.75rem 0 .1rem;font-size:.75rem;font-weight:700;letter-spacing:.09em;color:#93c5fd}
.ind-reu.fim .ind-sec{color:#86efac}
.ind-fun{display:grid;grid-template-columns:8.6rem minmax(0,1fr);gap:0;align-items:center;margin:0;border-top:1px solid var(--linha);padding:.42rem 0}
.ind-sec + .ind-fun{border-top:0}
.ind-fun dt{font-size:.95rem;font-weight:500;color:var(--suave)}
.ind-fun dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.ind-reu.passada{opacity:.7}
.ind-ed .ind-fun{padding:.28rem 0;border:0}
.ind-fun > span{margin:0;font-size:.95rem;color:var(--suave)}
/* Meio de semana à esquerda e fim de semana à direita; as linhas das duas reuniões ficam na mesma altura (subgrid) */
@media (min-width:720px){
  .ind-semana{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 .9rem}
  .ind-semana > .ind-reu{display:grid;grid-row:span ${CAMPOS.length + 1 + SECOES.length};grid-template-rows:subgrid;row-gap:0}
  .ind-semana > .ind-reu.meio{grid-column:1}
  .ind-semana > .ind-reu.fim{grid-column:2}
}
.ind-app select,.ind-app input:not([type=checkbox]),.ind-dlg input[type=password]{width:100%;min-width:0;box-sizing:border-box;padding:.5rem .6rem;border:1px solid #33497f!important;border-radius:9px!important;font:inherit;background:var(--i-campo)!important;color:var(--tinta)!important}
.ind-app select.vazio{color:var(--suave)!important}
.ind-app select.dup{border-color:#f87171!important;background:#4a1622!important}
.ind-app select:disabled{opacity:.75}
.ind-app input[type=checkbox]{accent-color:#2563eb}
.ind-rodape{display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;justify-content:space-between;margin:1.2rem 0 0}
.ind-link{background:none;border:0;padding:.3rem 0;color:var(--suave,#5b6577);font:inherit;font-size:.85rem;text-decoration:underline;cursor:pointer}
.ind-link:hover{color:var(--tinta,#1c2a48)}
.ind-barra{position:sticky;top:0;z-index:30;display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;background:#0a1226;padding:.55rem 0;border-bottom:1px solid var(--linha);margin:0 0 1rem}
.ind-ed.pub .ind-barra{top:3.4rem}
.ind-estado{font-size:.92rem;color:var(--suave)}
.ind-estado.ok{color:var(--salvia);font-weight:600}
.ind-estado.erro,.ind-avisos li{color:var(--alerta);font-weight:600}
.ind-avisos{margin:0 0 1rem;padding:.6rem .8rem;list-style:none;font-size:.92rem;background:var(--alerta-claro);border:1px solid #7f2b3a;border-radius:12px}
.ind-vis{font-size:.85rem;font-weight:600;margin-left:.6rem;white-space:nowrap;color:var(--suave)}
.ind-cartao{background:var(--superficie);border:1px solid var(--linha);border-radius:14px;padding:.8rem 1rem;margin:0 0 1rem}
.ind-cartao h3{margin:0 0 .35rem;font-size:1rem;color:var(--tinta)}
.ind-linha{display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end}
.ind-linha label span{display:block;font-size:.8rem;color:var(--suave)}
.ind-cartao .ind-estado{margin:.5rem 0 0}
.ind-dlg{background:#101d3d;border:1px solid var(--linha);border-radius:16px}
.ind-dlg h2{color:var(--tinta)}
.ind-msg{margin:.2rem 0 .6rem;min-height:1.3em;font-size:.9rem;font-weight:600;color:var(--alerta)}
#ind-entrar{text-align:center;margin:2rem 0 .5rem}
#ind-entrar .ind-link{font-size:.78rem;opacity:.75}
@media print{#ind-entrar{display:none!important}}
.ind-listas{display:grid;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr));gap:.9rem;margin:0 0 1rem}
.ind-lnomes{background:var(--superficie);border:1px solid var(--linha);border-radius:14px;padding:.8rem 1rem}
.ind-lnomes h3{margin:0 0 .4rem;font-size:1rem;display:flex;justify-content:space-between;gap:.5rem;color:var(--tinta)}
.ind-lnomes h3 small{font-weight:500;color:var(--suave)}
.ind-lnomes ul{list-style:none;margin:0 0 .6rem;padding:0}
.ind-lnomes li{display:flex;align-items:center;gap:.3rem;border-top:1px solid var(--linha);padding:.3rem 0;font-size:.95rem}
.ind-lnomes li span{flex:1;min-width:0;overflow-wrap:anywhere}
.ind-lnomes li button{background:none;border:0;font:inherit;font-size:.85rem;text-decoration:underline;cursor:pointer;padding:.3rem .4rem;color:#93c5fd}
.ind-lnomes li button.apagar{color:var(--alerta)}
.ind-lnomes form{display:flex;gap:.4rem}
.ind-lnomes form input{flex:1}
@media (max-width:640px){
  .ind-app{padding:.9rem .75rem;border-radius:14px}
  .ind-abas button{flex-basis:40%}
  .ind-meses{gap:.35rem}
  .ind-meses .ind-bt{padding:.45rem .2rem;font-size:.8rem;white-space:nowrap}
  .ind-meses .verde{padding:.45rem .55rem}
  .ind-vis{display:block;margin:.3rem 0 0}
}
#ind-impressao{display:none}
@page ind{size:A4 portrait;margin:12mm 12mm 14mm}
@media print{
  body:not(.ind-imprime) #ind-quadro,body:not(.ind-imprime) #ind-impressao{display:none!important}
  body.ind-imprime > *:not(#ind-impressao){display:none!important}
  body.ind-imprime #ind-impressao{display:block!important;page:ind;color:#000;font-family:var(--sans,sans-serif)}
  #ind-impressao .ind-folha{margin:0;padding:0}
  #ind-impressao .ind-folha + .ind-folha{break-before:page;page-break-before:always}
  #ind-impressao h1{font-size:16pt;line-height:1.2;text-align:center;margin:0 0 3mm}
  #ind-impressao h1 small{font-size:10pt;font-weight:500}
  #ind-impressao table{width:calc(100% - 1mm);margin:0 auto;min-width:0;border-collapse:collapse;font-size:9.5pt;line-height:1.2}
  #ind-impressao th,#ind-impressao td{border:.3mm solid #777;padding:.35mm 1.8mm;text-align:left;vertical-align:middle}
  #ind-impressao .n4 table{font-size:11pt}
  #ind-impressao .n5 table{font-size:10pt}
  #ind-impressao .n4 td:not([colspan]),#ind-impressao .n4 th{padding-top:1.2mm;padding-bottom:1.2mm}
  #ind-impressao .n5 td:not([colspan]),#ind-impressao .n5 th{padding-top:.7mm;padding-bottom:.7mm}
  #ind-impressao table{table-layout:fixed}
  #ind-impressao col.f{width:31mm}
  #ind-impressao tbody{break-inside:avoid;page-break-inside:avoid}
  #ind-impressao tbody th{white-space:nowrap;background:#e6e8ee;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:9pt;color:#000}
  #ind-impressao tbody th small{font-weight:500;font-size:7.5pt;white-space:nowrap}
  #ind-impressao tr.vao td{border:0;padding:0;height:1.8mm}
  #ind-impressao td.l{font-size:9.5pt;font-weight:600;white-space:nowrap}
  #ind-impressao tbody th.cel{background:#e4d2f5;color:#3b0764;white-space:normal}
  #ind-impressao td.cel{background:#f6effc;-webkit-print-color-adjust:exact;print-color-adjust:exact}
}`;
    document.head.append(s);
  }

  // ---- leitura ----
  const publicado = () => !!st.pubData && hoje() >= st.pubData;
  async function lerConfig(fs){
    try { const d = await fs.collection(COL_CONFIG).doc("publicar").get(); st.pubData = d.exists ? (d.data().aPartirDeTexto || null) : null; }
    catch { st.pubData = null; }
  }
  async function carregar(){
    const fs = st.ctx.fs;
    await lerConfig(fs);
    st.prog = {}; st.cel = {};
    // Antes da data, as regras do Firestore não deixam o público ler: só na Prévia do quadro, com o coordenador logado
    if (!publicado() && !(st.ctx.previa && st.ctx.esperarLogin && await st.ctx.esperarLogin())){ st.carregado = true; return; }
    const snap = await fs.collection(COL_PROG).where("data", ">=", hoje()).get();
    snap.forEach(d => { st.prog[d.id] = Object.assign(vazio(d.id, (d.data() || {}).tipo || "meio"), d.data()); });
    // Celebração: se não der para ler, o resto do quadro continua normal
    try { (await fs.collection(COL_CEL).where("data", ">=", hoje()).get()).forEach(d => { st.cel[d.id] = celDoc(d.id, d.data() || {}); }); }
    catch (e){ console.warn("Indicadores (Celebração):", e); }
    st.carregado = true;
  }
  async function carregarEdicao(fs){
    await lerConfig(st.ctx.fs);
    st.celErro = null;
    const [snap, nomes, cels] = await Promise.all([
      fs.collection(COL_PROG).get(),   // todas, para poder ver os meses anteriores
      fs.collection(COL_NOMES).doc("lista").get(),
      fs.collection(COL_CEL).get().catch(e => { st.celErro = e; return null; })
    ]);
    st.cel = {}; st.edCel = {};
    if (cels) cels.forEach(d => { st.cel[d.id] = celDoc(d.id, d.data() || {}); });
    st.prog = {};
    snap.forEach(d => { st.prog[d.id] = Object.assign(vazio(d.id, (d.data() || {}).tipo || "meio"), d.data()); });
    const salvo = (nomes.exists && nomes.data()) || {};
    st.nomes = nomesVazios(); st.edNomes = nomesVazios();
    st.resp = typeof salvo.resp === "string" ? salvo.resp : RESP_PADRAO.resp;   // responsável e ajudante da preparação
    st.ajud = typeof salvo.ajud === "string" ? salvo.ajud : RESP_PADRAO.ajud;
    LISTAS.forEach(([k]) => {
      const l = Array.isArray(salvo[k]) ? salvo[k] : null;
      st.nomes[k] = l ? ordenar(l.map(limpa).filter(Boolean)) : [];             // o que está salvo (vazio = ainda não salvo)
      st.edNomes[k] = l ? st.nomes[k].slice() : ordenar(NOMES_PADRAO[k]);    // ainda não salvo: os nomes da planilha
    });
    st.ed = {}; st.sujo = false;
    st.edCarregado = true;
  }

  // ---- reuniões a mostrar ----
  const mesDe = id => id.slice(0, 7);
  // O mês de uma semana é o que tem mais dias dela (o da quinta-feira): cada mês fica com 4 ou 5 semanas, sem repetir
  const mesDaSemana = seg => mesDe(somaDias(seg, 3));
  const mesDaReuniao = id => mesDaSemana(segunda(id));
  const mesAtual = () => mesDaReuniao(hoje());
  const somaMes = (m, n) => { const d = parseISO(m + "-01"); d.setMonth(d.getMonth() + n); return mesDe(iso(d)); };
  const nomeMes = (m, comAno) => { const t = MESES[+m.slice(5) - 1]; return t[0].toUpperCase() + t.slice(1) + (comAno ? " " + m.slice(0, 4) : ""); };
  const tituloSemana = seg => `Semana de ${dataLonga(seg).replace(/^[^,]+, /, "")}`;
  // As semanas do mês na edição
  const semanasDoMes = m => {
    const L = [];
    for (let seg = segunda(m + "-01"); mesDaSemana(seg) <= m; seg = somaDias(seg, 7)) if (mesDaSemana(seg) === m) L.push({ seg, reu: reunioesDaSemana(seg) });
    return L;
  };
  // Todas as reuniões (salvas e em edição) de um dia em diante
  // (o meio de semana da semana da Celebração fica de fora; a Celebração entra mesmo sem nomes)
  const escondida = (r, salvas) => r.tipo === "meio" && !!celDaSemana(segunda(r.data), salvas);
  const reunioesDesde = dia => [...new Set(Object.keys(st.prog).concat(Object.keys(st.ed)))].filter(id => id >= dia).map(id => doc(id))
    .filter(r => temNome(r) && !escondida(r)).concat(todasCel().filter(c => c.data >= dia)).sort((a, b) => a.data < b.data ? -1 : 1);
  // A reunião de um item de reunioesDaSemana (a Celebração ou a reunião normal)
  const reuDoc = r => r.tipo === "cel" ? celDe(r.ano) : doc(r.id, r.tipo);
  // Semanas que já passaram: só para olhar
  const bloqueada = id => id < segunda(hoje());
  const doc = (id, tipo) => st.ed[id] || st.prog[id] || vazio(id, tipo);
  const proximasComNomes = () => Object.values(st.prog).filter(x => x.data >= hoje() && temNome(x) && !escondida(x, true))
    .concat(todasCel(true).filter(c => c.data >= hoje())).sort((a, b) => a.data < b.data ? -1 : 1);
  // As reuniões do meio de semana (com nomes) que ficam escondidas pela Celebração
  const meioEscondido = cel => [...new Set(Object.keys(st.prog).concat(Object.keys(st.ed)))]
    .filter(id => segunda(id) === segunda(cel.data)).sort().map(id => doc(id)).filter(r => r.tipo === "meio" && temNome(r));
  const resumoNomes = r => CAMPOS.filter(c => nomesDe(r, c).length).map(c => `${ROTULO[c]}: ${nomesDe(r, c).join(", ")}`).join("; ");
  // Quadro e Prévia: os meses com reunião e as reuniões do mês aberto
  function quadroDoMes(){
    const L = proximasComNomes(), meses = [...new Set(L.map(x => mesDaReuniao(x.data)))];
    const m = meses.includes(st.mesQ) ? st.mesQ : (meses[0] || mesAtual());
    const i = meses.indexOf(m);
    return { m, ant: meses[i - 1], prox: i >= 0 ? meses[i + 1] : undefined, lista: L.filter(x => mesDaReuniao(x.data) === m), inicio: meses[0] || m };
  }
  // ◀ mês anterior | mês aberto (verde; volta ao mês atual) | próximo mês ▶
  const mesesHtml = (alvo, m, ant, prox, inicio) => `<div class="ind-meses" role="group" aria-label="Mês">
    <button type="button" class="ind-bt" data-indmes="${ant || ""}" data-alvo="${alvo}"${ant ? "" : " disabled"}>◀ ${nomeMes(ant || somaMes(m, -1))}</button>
    <button type="button" class="ind-bt verde" data-indmes="${inicio}" data-alvo="${alvo}" title="Voltar ao mês atual">${nomeMes(m, true)}</button>
    <button type="button" class="ind-bt" data-indmes="${prox || ""}" data-alvo="${alvo}"${prox ? "" : " disabled"}>${nomeMes(prox || somaMes(m, 1))} ▶</button></div>`;

  // Uma linha por semana: { meio, fim } (um dos dois pode faltar)
  // Se a semana tiver mais de uma reunião do mesmo tipo, ela ocupa mais linhas, para não esconder nenhuma.
  function paresPorSemana(lista){
    const semanas = {};
    lista.slice().sort((a, b) => a.data < b.data ? -1 : 1).forEach(r => {
      const k = segunda(r.data);
      const w = semanas[k] = semanas[k] || { meio: [], fim: [] };
      w[r.tipo === "fim" ? "fim" : "meio"].push(r);
    });
    return Object.keys(semanas).sort().flatMap(k => {
      const { meio, fim } = semanas[k];
      return Array.from({ length: Math.max(meio.length, fim.length) }, (_, i) => ({ meio: meio[i], fim: fim[i] }));
    });
  }

  // A mesma pessoa duas vezes na mesma reunião (o mesmo dia)
  // dup: os campos repetidos, como "campo|posição" (a posição só muda na Celebração, que pode ter mais de um nome por função)
  function duplicados(r){
    const vistos = {}, dup = new Set();
    CAMPOS.forEach(c => slotsDe(r, c).forEach((v, i) => { const k = chaveNome(v); if (!k) return; (vistos[k] = vistos[k] || []).push([c, i, limpa(v)]); }));
    Object.values(vistos).forEach(cs => { if (cs.length > 1) cs.forEach(([c, i]) => dup.add(`${c}|${i}`)); });
    return { dup, nomes: Object.values(vistos).filter(cs => cs.length > 1).map(cs => ({ nome: cs[0][2], campos: cs.map(x => x[0]) })) };
  }

  // ---- quadro dos publicadores ----
  function reuniaoQuadroHtml(r){
    return `<article class="ind-reu ${classeReu(r.tipo)}">${cabecaHtml(r.data, r.tipo, r.visita, r.hora)}
      ${SECOES.map(([t, cs]) => `<div class="ind-sec">${t}</div>${cs.map(c => `<dl class="ind-fun"><dt>${ROTULO[c]}</dt><dd>${nomesDe(r, c).map(esc).join("<br>") || "—"}</dd></dl>`).join("")}`).join("")}</article>`;
  }
  // A Celebração fica no lugar do meio de semana (mesma coluna), com outra cor
  const classeReu = t => t === "fim" ? "fim" : t === "cel" ? "meio cel" : "meio";
  const cabecaHtml = (id, tipo, visita, hora) => `<h4><span>${esc(dataLonga(id))}${hora ? ` · ${esc(hora)}` : ""}</span><span class="ind-etq${tipo === "cel" ? " cel" : ""}">${nomeTipo(tipo)}</span>${visita ? `<span class="ind-etq visita">Visita do superintendente</span>` : ""}</h4>`;
  // A aba aparece para os publicadores a partir da data "Mostrar a partir de" e se houver reunião com nomes.
  // Com o indicador editando, ela aparece só para ele. Na Prévia do quadro, o quadro já mostra todas as abas.
  function temQuadro(){
    if (!st.ctx) return false;
    return st.editando || (publicado() && proximasComNomes().length > 0);
  }
  // Com a aba escondida, o indicador entra pelo link pequeno no rodapé do quadro
  function renderEntrada(el){
    if (!el) return;
    const mostra = st.ctx && st.ctx.pagina === "publico" && !temQuadro() && !st.ctx.previa;
    el.hidden = !mostra;
    el.innerHTML = mostra ? `<button type="button" class="ind-link" data-ind="preparar">Preparação da lista de indicadores</button>` : "";
    el.onclick = ev => { if (ev.target.closest('[data-ind="preparar"]')) abrirPreparacao(); };
  }
  function renderQuadro(el){
    if (!el) return;
    renderEntrada(document.getElementById("ind-entrar"));
    if (!temQuadro() && !st.ctx.previa){ el.innerHTML = ""; return; }
    if (st.editando){ renderEditor(el); return; }
    const { lista } = quadroDoMes();
    el.innerHTML = `<div class="ind-app">${quadroHtml()}
      <div class="ind-rodape">${lista.length ? `<button type="button" class="ind-bt sec" data-ind="imprimir">Imprimir (A4)</button>` : "<span></span>"}<button type="button" class="ind-link" data-ind="preparar">Preparação da lista</button></div></div>`;
    el.onclick = ev => {
      const b = ev.target.closest("[data-ind],[data-indmes]"); if (!b) return;
      if (b.dataset.indmes){ st.mesQ = b.dataset.indmes; renderQuadro(el); return; }
      if (b.dataset.ind === "imprimir") imprimir(quadroDoMes().lista);
      if (b.dataset.ind === "preparar") abrirPreparacao();
    };
  }

  // ---- login do indicador (só no quadro) ----
  function prepararAuth(){
    if (st.app || st.ctx.pagina !== "publico" || !window.firebase || !st.ctx.firebase || !st.ctx.firebase.apiKey) return;
    // Projeto novo: usa a conta do portal; servos e anciãos preparam a lista sem senha
    st.app = firebase.app();
    st.auth = st.app.auth(); st.fsInd = st.app.firestore();
    st.auth.onAuthStateChanged(u0 => {
      const u = u0 && !u0.isAnonymous && window.portalServoOuAnciao && portalServoOuAnciao() ? u0 : null;
      const antes = !!st.usuario;
      st.usuario = u || null;
      if (!u){ st.editando = false; st.edCarregado = false; }
      if (antes !== !!u) redesenhar();
    });
  }
  async function entrarNaEdicao(){
    st.estado = "Carregando…"; st.editando = true; st.aba = "prog"; st.mes = null; redesenhar();
    try {
      await carregarEdicao(st.fsInd);   // ind_nomes só abre para quem tem acesso: serve de conferência
      st.estado = "";
      redesenhar();
      if (st.ctx.abrirAba) st.ctx.abrirAba("ind");
    } catch (e){
      const semAcesso = e && e.code === "permission-denied";
      st.editando = false;
      if (semAcesso){ try { await Promise.resolve(); } catch {} }
      alert(semAcesso ? "Este e-mail não tem acesso à lista de indicadores." : "Não foi possível abrir a lista: " + (e.message || e));
    }
    redesenhar();
  }
  const senhaErrada = c => /wrong-password|invalid-credential|user-not-found|invalid-email|invalid-login/.test(c);
  const erroLogin = c => senhaErrada(c) ? "Senha incorreta"
    : c === "auth/too-many-requests" ? "Muitas tentativas. Espere alguns minutos e tente de novo."
    : c === "auth/network-request-failed" ? "Sem conexão com a internet."
    : "Não foi possível entrar." + (c ? ` (código: ${c})` : "");
  // E-mail escondido: só para o gerenciador de senhas do aparelho guardar a senha certa
  const campoUsuario = `<input type="email" autocomplete="username" value="${EMAIL_IND}" readonly hidden>`;
  function abrirPreparacao(){
    if (st.usuario) return entrarNaEdicao();
    if (window.PORTAL){ alert("A preparação da lista é só para os servos ministeriais e anciãos (entre pelo portal)."); return; }
    let dlg = document.getElementById("ind-dlg");
    if (!dlg){
      dlg = document.createElement("dialog");
      dlg.id = "ind-dlg"; dlg.className = "ind-dlg";
      dlg.innerHTML = `<form method="dialog">
        <h2>Preparação da lista</h2>${campoUsuario}
        <label><span>Senha</span><input type="password" data-s="senha" autocomplete="current-password" required></label>
        <p class="ind-msg" aria-live="polite"></p>
        <div class="acoes"><button type="button" class="ind-bt sec" data-s="cancelar">Cancelar</button><button class="ind-bt verde" data-s="ok">Entrar</button></div></form>`;
      document.body.append(dlg);
      const q = k => dlg.querySelector(`[data-s="${k}"]`);
      q("cancelar").onclick = () => dlg.close();
      dlg.querySelector("form").addEventListener("submit", async ev => {
        ev.preventDefault();
        const msg = dlg.querySelector(".ind-msg");
        msg.textContent = ""; q("ok").disabled = true;
        try {
          await st.auth.signInWithEmailAndPassword(EMAIL_IND, q("senha").value);
          dlg.close();
          await entrarNaEdicao();
        } catch (e){ msg.textContent = erroLogin(e && e.code || ""); }
        finally { q("ok").disabled = false; }
      });
    }
    dlg.querySelector(".ind-msg").textContent = "";
    dlg.querySelector('[data-s="senha"]').value = "";
    dlg.showModal();
    dlg.querySelector('[data-s="senha"]').focus();
  }
  // O desenho do quadro dos publicadores; a aba "Prévia" da edição usa o mesmo, mesmo com a aba do quadro escondida por data
  function quadroHtml(){
    const { m, ant, prox, lista, inicio } = quadroDoMes();
    if (!lista.length) return `<div class="ind-topo"><h2 class="ind-titulo">Indicadores e Som/Palco</h2></div><p class="vazio">Nenhuma reunião programada ainda.</p>`;
    const semanas = [...new Set(lista.map(x => segunda(x.data)))];
    return `<div class="ind-topo"><h2 class="ind-titulo">Indicadores e Som/Palco</h2></div>${mesesHtml("q", m, ant, prox, inicio)}
      <div class="ind-lista">${semanas.map(seg => `<section class="ind-sem"><h3>${esc(tituloSemana(seg))}</h3>${paresPorSemana(lista.filter(x => segunda(x.data) === seg)).map(p => `<div class="ind-semana">${[p.meio, p.fim].filter(Boolean).map(reuniaoQuadroHtml).join("")}</div>`).join("")}</section>`).join("")}</div>`;
  }
  // "Fechar": volta ao quadro sem desconectar
  async function fechar(){
    if (st.sujo && !confirm("Há mudanças que não foram salvas. Fechar mesmo assim?")) return;
    st.editando = false; st.edCarregado = false; st.ed = {}; st.edCel = {}; st.sujo = false;
    try { await carregar(); } catch {}
    redesenhar();
    window.scrollTo({ top: 0 });
  }
  async function sair(){
    if (st.sujo && !confirm("Há mudanças que não foram salvas. Sair mesmo assim?")) return;
    st.editando = false; st.edCarregado = false; st.ed = {}; st.edCel = {}; st.sujo = false;
    try { await Promise.resolve(); } catch {}
    try { await carregar(); } catch {}
    redesenhar();
    window.scrollTo({ top: 0 });
  }

  // ---- edição (no quadro, depois do login; e na Preparação do coordenador) ----
  // O <select> de um nome, só com os nomes da lista da função
  function selectHtml(attrs, c, v, rotulo, dis, txtVazio){
    v = limpa(v);
    const lista = st.edNomes[LISTA_DO_CAMPO[c]] || [];
    const fora = v && !lista.some(n => n === v);
    const ops = lista.map(n => `<option value="${esc(n)}"${n === v ? " selected" : ""}>${esc(n)}</option>`).join("")
      + (fora ? `<option value="${esc(v)}" selected>${esc(v)} (fora da lista)</option>` : "");
    return `<select ${attrs} data-c="${c}" class="${v ? "" : "vazio"}" aria-label="${esc(rotulo)}"${dis ? " disabled" : ""}><option value="">${txtVazio || "— escolher —"}</option>${ops}</select>`;
  }
  const campoHtml = (id, c) => selectHtml(`data-id="${id}"`, c, doc(id)[c], `${ROTULO[c]} (${dataCurta(id)})`, bloqueada(id));
  // Cartão da Celebração na edição: cada função pode ter mais de um nome ("+ adicionar"); Estacionamento sempre com 2 campos
  function celEdHtml(r){
    const cel = celDe(r.ano), bloq = bloqueada(cel.data);
    const slots = c => { const l = (cel.listas[c] || []).slice(); while (l.length < minSlots(c)) l.push(""); return l; };
    // "+ adicionar" fica ao lado do último campo, para o cartão não crescer à toa
    const linha = c => { const l = slots(c); return `<div class="ind-fun"><span>${ROTULO[c]}</span><div class="ind-slots">${l.map((v, i) => `<div class="ind-slot">${selectHtml(`data-cel="${r.ano}" data-i="${i}"`, c, v, `${ROTULO[c]} ${i + 1} (${NOME_CEL})`, bloq, i === 1 && c === "a2" ? "— 2º (opcional) —" : "")}${i >= minSlots(c) && !bloq ? `<button type="button" class="ind-x" data-celdel="${r.ano}|${c}|${i}" aria-label="Tirar este campo de ${esc(ROTULO[c])}" title="Tirar este campo">×</button>` : ""}${i === l.length - 1 && !bloq ? `<button type="button" class="ind-mais" data-celadd="${r.ano}|${c}" aria-label="Adicionar mais um irmão em ${esc(ROTULO[c])}">+ adicionar</button>` : ""}</div>`).join("")}</div></div>`; };
    return `<div class="ind-reu meio cel${cel.data < hoje() ? " passada" : ""}" data-celbox="${r.ano}">
      ${cabecaHtml(cel.data, "cel", false, cel.hora)}
      ${SECOES.map(([t, cs]) => `<div class="ind-sec">${t}</div>${cs.map(linha).join("")}`).join("")}</div>`;
  }
  function reuniaoEdHtml(r){
    if (r.tipo === "cel") return celEdHtml(r);
    const passada = r.id < hoje();
    return `<div class="ind-reu ${r.tipo}${passada ? " passada" : ""}" data-reu="${r.id}" data-tipo="${r.tipo}">
      ${cabecaHtml(r.id, r.tipo, r.tipo === "meio" && doc(r.id, r.tipo).visita)}
      ${SECOES.map(([t, cs]) => `<div class="ind-sec">${t}</div>${cs.map(c => `<label class="ind-fun"><span>${ROTULO[c]}</span>${campoHtml(r.id, c)}</label>`).join("")}`).join("")}</div>`;
  }
  function avisosHtml(){
    const L = [];
    reunioesDesde(segunda(hoje())).forEach(r => {
      duplicados(r).nomes.forEach(x => L.push(`${dataLonga(r.data)}: ${x.nome} está ${x.campos.length} vezes (${x.campos.map(c => ROTULO[c]).join(", ")}).`));
    });
    todasCel().filter(c => c.data >= segunda(hoje())).forEach(c => meioEscondido(c).forEach(m => L.push(`A semana da ${NOME_CEL} (${dataLongaAno(c.data)}) já tinha nomes salvos no meio de semana (${dataLonga(m.data)}): ${resumoNomes(m)}. Eles não foram apagados: ficam guardados, mas não aparecem enquanto a Celebração estiver nessa semana.`)));
    return L.length ? `<ul class="ind-avisos">${L.map(x => `<li>Atenção: ${esc(x)}</li>`).join("")}</ul>` : "";
  }
  const seloHtml = () => navigator.onLine === false ? `<span class="ind-selo off">Offline - Indicador</span>` : `<span class="ind-selo">Online - Indicador</span>`;
  const mesesEdHtml = () => {
    // Para trás, até o mês da primeira reunião salva; para a frente, sem limite
    const primeiro = Object.keys(st.prog).filter(id => temNome(st.prog[id])).sort()[0];
    const min = primeiro && mesDaReuniao(primeiro) < mesAtual() ? mesDaReuniao(primeiro) : mesAtual();
    return mesesHtml("ed", st.mes, st.mes > min ? somaMes(st.mes, -1) : "", somaMes(st.mes, 1), mesAtual());
  };
  function abaProgHtml(pub){
    return `${pub ? "" : `<div class="ind-cartao">
        <h3>Quando mostrar no quadro de anúncios</h3>
        <p class="vm-nota" style="margin:0 0 .5rem">Enquanto estiver <b>Indefinido</b>, a aba “Indicadores e Som” fica escondida para os publicadores (só você e a Prévia do quadro veem). O indicador continua entrando pelo link “Preparação da lista de indicadores”, no rodapé do quadro. A partir da data escolhida, a aba aparece.</p>
        <div class="ind-linha">
          <label><span>Mostrar a partir de</span><input type="date" id="ind-data" value="${esc(st.pubData || "")}"></label>
          <button type="button" class="ind-bt" data-ind="salvar-data">Salvar data</button>
          <button type="button" class="ind-bt sec" data-ind="indefinido">Deixar indefinido</button>
        </div>
        <p class="ind-estado" id="ind-estado-pub" aria-live="polite">${estadoPubHtml()}</p>
      </div>`}
      ${celCartaoHtml()}
      ${faltaPlanilha() ? `<div class="ind-cartao ind-linha"><button type="button" class="ind-bt" data-ind="importar">Importar programação da planilha</button> <span class="vm-nota" style="margin:0">Uma vez só: preenche ${PLANILHA.length} reuniões (01/12/2026 a 23/01/2027) e salva. Depois o botão some.</span></div>` : ""}
      ${mesesEdHtml()}
      <p class="vm-nota" style="margin:0 0 1rem">Cada campo mostra só os nomes da sua lista (aba “Lista de nomes”). Reuniões sem nenhum nome não aparecem no quadro. Semanas que já passaram são só para olhar.</p>
      ${semanasDoMes(st.mes).map(w => `<section class="ind-sem"><h3>${esc(tituloSemana(w.seg))}${podeMarcarVisita(w.seg) && w.reu[0].tipo !== "cel" ? ` <label class="ind-vis"><input type="checkbox" data-visita="${w.seg}"${ehVisita(w.seg) ? " checked" : ""}${bloqueada(w.seg) ? " disabled" : ""}> Reunião na terça (visita)</label>` : ""}</h3><div class="ind-semana">${w.reu.map(reuniaoEdHtml).join("")}</div></section>`).join("")}`;
  }
  function celCartaoHtml(){
    const L = todasCel();
    return `<div class="ind-cartao ind-cel-cartao">
        <button type="button" class="ind-bt cel" data-ind="cel-nova">${NOME_CEL}</button>
        ${st.celErro ? `<p class="ind-estado erro">Não foi possível ler as datas da Celebração: ${esc(st.celErro.code === "permission-denied" ? "sem permissão." : (st.celErro.message || st.celErro))}</p>` : ""}
        ${L.length ? `<ul class="ind-cel-lista">${L.map(c => `<li><span><b>${c.ano}</b>: ${esc(dataLongaAno(c.data))}${c.hora ? ` · ${esc(c.hora)}` : ""}</span>
          <button type="button" data-celver="${c.ano}">Ver a semana</button><button type="button" data-celmudar="${c.ano}">Mudar</button><button type="button" class="apagar" data-celapagar="${c.ano}">Apagar</button></li>`).join("")}</ul>`
          : `<p class="vm-nota" style="margin:.6rem 0 0">Nenhuma data salva ainda.</p>`}
        <p class="vm-nota" style="margin:.5rem 0 0">Uma por ano (a data muda todo ano). Na semana da Celebração não tem reunião do meio de semana: o cartão dela fica no lugar, com as mesmas funções. O sábado continua normal.</p>
      </div>`;
  }
  function abaNomesHtml(){
    return `<div class="ind-listas">${LISTAS.map(([k, titulo]) => `<section class="ind-lnomes" data-lista="${k}">
        <h3><span>${esc(titulo)}</span><small>${st.edNomes[k].length} ${st.edNomes[k].length === 1 ? "nome" : "nomes"}</small></h3>
        ${st.edNomes[k].length ? `<ul>${st.edNomes[k].map((n, i) => `<li><span>${esc(n)}</span><button type="button" data-corrigir="${i}" aria-label="Corrigir ${esc(n)}">Corrigir</button><button type="button" class="apagar" data-apagar="${i}" aria-label="Apagar ${esc(n)}">Apagar</button></li>`).join("")}</ul>` : `<p class="vm-nota" style="margin:0 0 .5rem">Nenhum nome ainda.</p>`}
        <form data-add="${k}"><input type="text" placeholder="Novo nome" maxlength="60" autocomplete="off" aria-label="Novo nome em ${esc(titulo)}"><button class="ind-bt">Adicionar</button></form>
      </section>`).join("")}</div>
      <p class="vm-nota" style="margin:0">As mudanças nas listas são salvas no botão <b>Salvar</b>. Apagar um nome da lista não tira o nome das reuniões já preenchidas.</p>`;
  }
  const abaImpHtml = () => `${mesesEdHtml()}<div class="ind-cartao"><h3>Imprimir em A4 (fundo branco)</h3>
      <p class="vm-nota" style="margin:0 0 .8rem">Um mês por folha, com o meio de semana à esquerda e o sábado à direita. Só saem as reuniões com nomes.</p>
      <div class="ind-linha"><button type="button" class="ind-bt verde" data-ind="imprimir-mes">Imprimir ${esc(nomeMes(st.mes, true))}</button><button type="button" class="ind-bt" data-ind="imprimir">Imprimir todos os meses programados</button></div></div>`;
  const abaPreviaHtml = () => `<p class="vm-nota" style="margin:0 0 .9rem">Assim os publicadores vão ver. ${estadoPubHtml()}${st.sujo ? " <b>Há mudanças não salvas: a prévia mostra só o que já está salvo.</b>" : ""}</p>${quadroHtml()}`;
  function renderEditor(el){
    if (!el) return;
    st.elEditor = el;
    const pub = st.ctx.pagina === "publico";
    if (!pub && !st.edCarregado && !st.carregandoEd){
      st.carregandoEd = true;
      el.innerHTML = `<div class="ind-app"><p class="vazio">Carregando…</p></div>`;
      carregarEdicao(st.ctx.fs).then(() => { st.carregandoEd = false; renderEditor(el); })
        .catch(e => { st.carregandoEd = false; el.innerHTML = `<div class="ind-app"><p class="vazio">Não foi possível carregar a lista de indicadores: ${esc(e.message || e)}</p></div>`; });
      return;
    }
    if (!st.edCarregado){ el.innerHTML = `<div class="ind-app"><h2 class="ind-titulo">Preparação da lista</h2><p class="vazio">${esc(st.estado || "Carregando…")}</p></div>`; return; }
    if (!st.mes) st.mes = mesAtual();
    const ABAS = [["prog", "Programação"], ["nomes", "Lista de nomes"], ["imp", "Imprimir"], ["previa", "Prévia"]];
    el.innerHTML = `<div class="ind-app ind-ed${pub ? " pub" : ""}">
      <div class="ind-topo">
        <h2 class="ind-titulo">${pub ? "Preparação da lista" : "Indicadores e Som/Palco"}</h2>${pub ? `<div class="ind-resp" style="font-size:.92rem;opacity:.85;margin:.2rem 0 .4rem">Responsável: <b>${esc(st.resp || "—")}</b> · Ajudante: <b>${esc(st.ajud || "—")}</b>${ehAnciaoPortal() && !st.mudaResp ? ` <button type="button" class="ind-bt sec" style="padding:.15rem .6rem;font-size:.85rem;margin-left:.4rem" data-ind="muda-resp">✏️ Mudar</button>` : ""}</div>
        ${st.mudaResp ? `<div class="ind-cartao" style="margin:.4rem 0 .6rem;padding:.8rem 1rem"><b>Mudar o responsável e o ajudante</b>
          <div class="ind-linha" style="margin-top:.5rem;flex-wrap:wrap;gap:.5rem"><label style="flex:1;min-width:200px">Responsável<input id="ind-resp" value="${esc(st.resp || "")}" maxlength="60" style="width:100%"></label>
          <label style="flex:1;min-width:200px">Ajudante<input id="ind-ajud" value="${esc(st.ajud || "")}" maxlength="60" style="width:100%"></label></div>
          <div class="ind-linha" style="margin-top:.6rem;gap:.5rem"><button type="button" class="ind-bt verde" data-ind="salva-resp">Salvar nomes</button><button type="button" class="ind-bt sec" data-ind="cancela-resp">Cancelar</button><span class="ind-estado" id="ind-resp-msg"></span></div></div>` : ""}` : ""}
        ${pub ? `<div class="ind-topo-dir">${seloHtml()}<button type="button" class="ind-bt sec" data-ind="fechar">Fechar</button><button type="button" class="ind-bt sec" data-ind="sair">Sair</button></div>` : ""}
      </div>
      <div class="ind-abas" role="tablist" aria-label="Indicadores">${ABAS.map(([k, t]) => `<button type="button" role="tab" data-indaba="${k}" aria-selected="${st.aba === k}">${t}</button>`).join("")}</div>
      <div class="ind-barra">
        <button type="button" class="ind-bt verde" data-ind="salvar">Salvar</button>
        <span class="ind-estado" id="ind-estado" aria-live="polite">${st.sujo ? "Há mudanças não salvas." : esc(st.estado)}</span>
      </div>
      <div id="ind-avisos">${avisosHtml()}</div>
      ${({ prog: abaProgHtml, nomes: abaNomesHtml, imp: abaImpHtml, previa: abaPreviaHtml })[st.aba](pub)}
    </div>`;
    marcarDuplicados(el);
    el.onchange = ev => {
      const v = ev.target.closest("input[data-visita]"); if (v) marcarVisita(el, v.dataset.visita, v.checked);
    };
    el.oninput = ev => {
      const s = ev.target.closest("select[data-cel]");
      if (s){
        const l = celEditavel(s.dataset.cel).listas[s.dataset.c], i = +s.dataset.i;
        while (l.length <= i) l.push("");
        l[i] = s.value;
        s.classList.toggle("vazio", !s.value);
        marcarSujo(el); marcarDuplicados(el);
        el.querySelector("#ind-avisos").innerHTML = avisosHtml();
        return;
      }
      const i = ev.target.closest("select[data-id]"); if (!i) return;
      i.classList.toggle("vazio", !i.value);
      const r = i.closest("[data-reu]");
      const id = i.dataset.id, base = st.ed[id] || Object.assign({}, st.prog[id] || vazio(id, r.dataset.tipo));
      base[i.dataset.c] = i.value; base.tipo = r.dataset.tipo; base.data = id;
      st.ed[id] = base;
      marcarSujo(el);
      marcarDuplicados(el);
      el.querySelector("#ind-avisos").innerHTML = avisosHtml();
    };
    el.onclick = ev => {
      const t = ev.target.closest("[data-ind],[data-indaba],[data-indmes],[data-corrigir],[data-apagar],[data-celadd],[data-celdel],[data-celver],[data-celmudar],[data-celapagar]"); if (!t) return;
      if (t.dataset.celadd){
        const [ano, c] = t.dataset.celadd.split("|"), l = celEditavel(ano).listas[c];
        while (l.length < minSlots(c)) l.push("");
        l.push(""); st.sujo = true; renderEditor(el);
        const novo = el.querySelector(`select[data-cel="${ano}"][data-c="${c}"][data-i="${l.length - 1}"]`); if (novo) novo.focus();
        return;
      }
      if (t.dataset.celdel){
        const [ano, c, i] = t.dataset.celdel.split("|");
        celEditavel(ano).listas[c].splice(+i, 1); st.sujo = true; renderEditor(el); return;
      }
      if (t.dataset.celver){ const c = celDe(t.dataset.celver); if (c){ st.mes = mesDaReuniao(c.data); renderEditor(el); const b = el.querySelector(`[data-celbox="${c.ano}"]`); if (b) b.scrollIntoView({ block: "center" }); } return; }
      if (t.dataset.celmudar){ abrirCel(el, t.dataset.celmudar); return; }
      if (t.dataset.celapagar){ apagarCel(el, t.dataset.celapagar); return; }
      if (t.dataset.ind === "muda-resp"){ st.mudaResp = true; renderEditor(el); const i = el.querySelector("#ind-resp"); if (i) i.focus(); return; }
      if (t.dataset.ind === "cancela-resp"){ st.mudaResp = false; renderEditor(el); return; }
      if (t.dataset.ind === "salva-resp"){ salvarResp(el); return; }
      if (t.dataset.indaba){ st.aba = t.dataset.indaba; st.estado = ""; renderEditor(el); el.querySelector(`[data-indaba="${st.aba}"]`).focus({ preventScroll: true }); return; }
      if (t.dataset.indmes){ if (t.dataset.alvo === "q") st.mesQ = t.dataset.indmes; else st.mes = t.dataset.indmes; renderEditor(el); return; }
      const k = t.closest("[data-lista]") && t.closest("[data-lista]").dataset.lista;
      if (t.dataset.apagar != null){
        const n = st.edNomes[k][+t.dataset.apagar];
        if (!confirm(`Apagar “${n}” da lista ${nomeLista(k)}?\n\nAs reuniões já preenchidas continuam com o nome.`)) return;
        st.edNomes[k].splice(+t.dataset.apagar, 1); st.sujo = true; renderEditor(el); return;
      }
      if (t.dataset.corrigir != null){ corrigir(el, k, +t.dataset.corrigir); return; }
      const a = t.dataset.ind;
      if (a === "salvar") salvar(el);
      if (a === "cel-nova") abrirCel(el, null);
      if (a === "importar") importarPlanilha(el);
      if (a === "salvar-data") salvarData(el, el.querySelector("#ind-data").value || null);
      if (a === "indefinido") salvarData(el, null);
      if (a === "sair") sair();
      if (a === "fechar") fechar();
      if (a === "imprimir-mes") imprimir(semanasDoMes(st.mes).flatMap(w => w.reu).map(reuDoc).filter(r => r && (r.tipo === "cel" || temNome(r))));
      if (a === "imprimir") imprimir(reunioesDesde(segunda(mesAtual() + "-01")).filter(x => mesDaReuniao(x.data) >= mesAtual()));
    };
    el.querySelectorAll("form[data-add]").forEach(f => f.onsubmit = ev => {
      ev.preventDefault();
      const k = f.dataset.add, n = limpa(f.querySelector("input").value); if (!n) return;
      if (st.edNomes[k].some(x => chaveNome(x) === chaveNome(n))){ alert(`“${n}” já está na lista ${nomeLista(k)}.`); return; }
      st.edNomes[k] = ordenar(st.edNomes[k].concat([n])); st.sujo = true;
      renderEditor(el);
      el.querySelector(`form[data-add="${k}"] input`).focus();
    });
  }
  const nomeLista = k => `“${(LISTAS.find(x => x[0] === k) || [, k])[1]}”`;
  // Corrigir um nome da lista: pergunta se troca também nas reuniões já preenchidas (só nos campos dessa lista)
  function corrigir(el, k, idx){
    const antigo = st.edNomes[k][idx];
    const r = prompt(`Corrigir o nome na lista ${nomeLista(k)}:`, antigo);
    if (r === null) return;
    const novo = limpa(r);
    if (!novo || novo === antigo) return;
    if (st.edNomes[k].some((x, j) => j !== idx && chaveNome(x) === chaveNome(novo))){ alert(`“${novo}” já está na lista ${nomeLista(k)}.`); return; }
    const campos = CAMPOS.filter(c => LISTA_DO_CAMPO[c] === k);
    const ids = [...new Set(Object.keys(st.prog).concat(Object.keys(st.ed)))]
      .filter(id => !bloqueada(id) && campos.some(c => limpa(doc(id)[c]) === antigo));   // as semanas passadas ficam como estavam
    const cels = todasCel().filter(x => !bloqueada(x.data) && campos.some(c => (x.listas[c] || []).some(v => limpa(v) === antigo)));
    const total = ids.length + cels.length;
    if (total && confirm(`Trocar “${antigo}” por “${novo}” também em ${total} reunião(ões) já preenchida(s)?\n\n(OK = trocar também nas reuniões; Cancelar = só na lista.)`)){
      ids.forEach(id => {
        const base = Object.assign({}, doc(id));
        campos.forEach(c => { if (limpa(base[c]) === antigo) base[c] = novo; });
        st.ed[id] = base;
      });
      cels.forEach(x => { const e = celEditavel(x.ano); campos.forEach(c => { e.listas[c] = (e.listas[c] || []).map(v => limpa(v) === antigo ? novo : v); }); });
    }
    st.edNomes[k][idx] = novo;
    st.edNomes[k] = ordenar(st.edNomes[k]);
    st.sujo = true;
    renderEditor(el);
  }
  // "Reunião na terça (visita)": a reunião do meio de semana (com os nomes) passa da segunda para a terça, ou volta
  function marcarVisita(el, seg, sim){
    const seg2 = seg, ter = somaDias(seg2, 1), de = sim ? seg2 : ter, para = sim ? ter : seg2;
    const atual = Object.assign({}, doc(de, "meio"));
    st.ed[para] = Object.assign(atual, { data: para, tipo: "meio", visita: sim });
    st.ed[de] = Object.assign(vazio(de, "meio"), { visita: false });
    st.sujo = true;
    renderEditor(el);
  }
  function estadoPubHtml(){
    const f = d => `${dataCurta(d)}/${d.slice(0, 4)}`;
    return !st.pubData ? `<span class="vm-oculto">Indefinido: não aparece no quadro de anúncios.</span>`
      : publicado() ? `<span class="vm-ok">Aparecendo no quadro de anúncios desde ${f(st.pubData)}.</span>`
      : `Vai aparecer no quadro de anúncios a partir de ${f(st.pubData)}.`;
  }
  // Só o coordenador (Preparação) muda a data; as regras do Firestore também só deixam ele gravar
  async function salvarData(el, data){
    const e = el.querySelector("#ind-estado-pub");
    if (data === null && !st.pubData){ e.innerHTML = estadoPubHtml(); return; }
    e.textContent = "Salvando…";
    try {
      await st.ctx.fs.collection(COL_CONFIG).doc("publicar").set({
        aPartirDe: data ? firebase.firestore.Timestamp.fromDate(parseISO(data)) : null,
        aPartirDeTexto: data || null
      });
      st.pubData = data;
      e.innerHTML = estadoPubHtml();
      if (!data) el.querySelector("#ind-data").value = "";
    } catch (x){ e.className = "ind-estado erro"; e.textContent = "Não foi possível salvar a data: " + (x.message || x); }
  }
  // Falta alguma reunião da planilha no site?
  // (só olha desta semana em diante: as reuniões passadas não são carregadas na edição)
  const faltaPlanilha = () => PLANILHA.some(([id]) => id >= segunda(hoje()) && !st.prog[id]);
  function importarPlanilha(el){
    const ja = PLANILHA.filter(([id]) => st.prog[id]).length;
    if (!confirm(`Importar ${PLANILHA.length} reuniões da planilha (01/12/2026 a 23/01/2027)?` + (ja ? `\n\n${ja} delas já têm nomes no site e serão substituídas pelos da planilha.` : "") + "\n\nA programação e as 3 listas de nomes são salvas na hora.")) return;
    PLANILHA.forEach(([id, ...nomes]) => {
      const tipo = parseISO(id).getDay() === 6 ? "fim" : "meio";
      st.ed[id] = Object.assign(vazio(id, tipo), Object.fromEntries(COLUNAS_PLANILHA.map((c, i) => [c, nomes[i] || ""])));
      // Terça antes de 2027 = semana da visita (a reunião da segunda dessa semana fica vazia)
      if (tipo === "meio" && parseISO(id).getDay() === 2 && id < TERCA_SEMPRE){
        st.ed[id].visita = true;
        const seg = somaDias(id, -1); if (st.prog[seg]) st.ed[seg] = vazio(seg, "meio");
      }
    });
    // Garante os nomes da planilha nas 3 listas (sem tirar os que já estão)
    LISTAS.forEach(([k]) => {
      const falta = NOMES_PADRAO[k].filter(n => !st.edNomes[k].some(x => chaveNome(x) === chaveNome(n)));
      st.edNomes[k] = ordenar(st.edNomes[k].concat(falta));
    });
    st.sujo = true;
    renderEditor(el);
    salvar(el);
  }
  // A Celebração em edição (cópia da salva, na primeira mudança)
  function celEditavel(ano){
    if (!(ano in st.edCel) || !st.edCel[ano]) st.edCel[ano] = copia(st.cel[ano]);
    const c = st.edCel[ano];
    CAMPOS.forEach(k => { if (!Array.isArray(c.listas[k])) c.listas[k] = []; });
    return c;
  }
  // Janela da Celebração: calendário para a data e horário opcional. Salva na hora (junto com o que estiver pendente).
  function abrirCel(el, ano){
    const atual = ano ? celDe(ano) : null;
    let dlg = document.getElementById("ind-cel-dlg");
    if (!dlg){
      dlg = document.createElement("dialog");
      dlg.id = "ind-cel-dlg"; dlg.className = "ind-dlg";
      dlg.innerHTML = `<form method="dialog">
        <h2>${NOME_CEL}</h2>
        <p class="vm-nota" style="margin:0 0 .8rem">Uma data por ano. Se o ano já tiver uma data, ela é trocada (os nomes continuam).</p>
        <label><span>Data</span><input type="date" data-c="data" required></label>
        <label><span>Horário (opcional)</span><input type="time" data-c="hora"></label>
        <p class="ind-msg" aria-live="polite"></p>
        <div class="acoes"><button type="button" class="ind-bt sec" data-c="cancelar">Cancelar</button><button class="ind-bt cel" data-c="ok">Salvar</button></div></form>`;
      document.body.append(dlg);
      dlg.querySelector('[data-c="cancelar"]').onclick = () => dlg.close();
    }
    const q = k => dlg.querySelector(`[data-c="${k}"]`);
    q("data").value = atual ? atual.data : "";
    q("hora").value = atual ? atual.hora : "";
    dlg.querySelector(".ind-msg").textContent = "";
    dlg.querySelector("form").onsubmit = async ev => {
      ev.preventDefault();
      const data = q("data").value, hora = limpa(q("hora").value).slice(0, 5), msg = dlg.querySelector(".ind-msg");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)){ msg.textContent = "Escolha a data."; return; }
      const novoAno = anoDe(data), outra = novoAno !== ano ? celDe(novoAno) : null;
      if (outra && !confirm(`${novoAno} já tem a ${NOME_CEL} em ${dataLongaAno(outra.data)}.\n\nTrocar pela nova data?`)) return;
      const base = atual || outra || { listas: Object.fromEntries(CAMPOS.map(c => [c, []])) };
      if (ano && ano !== novoAno) st.edCel[ano] = null;   // mudou de ano: a do ano antigo sai
      st.edCel[novoAno] = Object.assign(copia(base), { ano: novoAno, data, hora, tipo: "cel" });
      st.sujo = true;
      dlg.close();
      st.aba = "prog"; st.mes = mesDaReuniao(data);
      await salvar(el);
      // Não apaga os nomes do meio de semana dessa semana: só avisa
      const esc2 = meioEscondido(st.cel[novoAno] || st.edCel[novoAno]);
      if (esc2.length) alert(`Atenção: a semana da ${NOME_CEL} (${dataLongaAno(data)}) já tinha nomes salvos no meio de semana:\n\n${esc2.map(m => `${dataLonga(m.data)}: ${resumoNomes(m)}`).join("\n")}\n\nEsses nomes NÃO foram apagados. Eles ficam guardados, mas não aparecem no quadro nem na impressão enquanto a Celebração estiver nessa semana. Se mudar ou apagar a data da Celebração, eles voltam.`);
    };
    dlg.showModal();
    try { q("data").focus(); if (!atual) q("data").showPicker(); } catch {}
  }
  async function apagarCel(el, ano){
    const c = celDe(ano); if (!c) return;
    const volta = meioEscondido(c).length;
    if (!confirm(`Apagar a ${NOME_CEL} de ${ano} (${dataLongaAno(c.data)})?` + (temNome(c) ? "\n\nOs nomes escolhidos para a Celebração também saem." : "") + (volta ? "\n\nO meio de semana dessa semana volta a aparecer, com os nomes que já estavam salvos." : ""))) return;
    st.edCel[ano] = null; st.sujo = true;
    await salvar(el);
  }
  function marcarSujo(el){
    st.sujo = true;
    const e = el.querySelector("#ind-estado"); if (e){ e.className = "ind-estado"; e.textContent = "Há mudanças não salvas."; }
  }
  function marcarDuplicados(el){
    el.querySelectorAll("[data-reu],[data-celbox]").forEach(box => {
      const r = box.dataset.celbox ? celDe(box.dataset.celbox) : doc(box.dataset.reu, box.dataset.tipo); if (!r) return;
      const { dup } = duplicados(r);
      box.querySelectorAll("select[data-c]").forEach(i => i.classList.toggle("dup", dup.has(`${i.dataset.c}|${i.dataset.i || 0}`)));
    });
  }
  // Só os anciãos mudam o responsável e o ajudante (fica em ind_nomes/lista: resp, ajud)
  async function salvarResp(el){
    const msg = el.querySelector("#ind-resp-msg"), resp = limpa(el.querySelector("#ind-resp").value).slice(0, 60), ajud = limpa(el.querySelector("#ind-ajud").value).slice(0, 60);
    msg.textContent = "Salvando…";
    try {
      await fsEscrita().collection(COL_NOMES).doc("lista").set({ resp, ajud }, { merge: true });
      st.resp = resp; st.ajud = ajud; st.mudaResp = false; renderEditor(el);
    } catch (e) {
      msg.textContent = /permission/i.test((e && (e.code || e.message)) || "") ? "Sem permissão. Publique as regras novas do Firestore." : "Não foi possível salvar: " + ((e && e.message) || e);
    }
  }
  async function salvar(el){
    const fs = fsEscrita(), est = el.querySelector("#ind-estado");
    est.className = "ind-estado"; est.textContent = "Salvando…";
    try {
      const lote = fs.batch();
      let n = 0;
      Object.entries(st.ed).forEach(([id, r]) => {
        const limpo = Object.assign({ data: id, tipo: r.tipo === "fim" ? "fim" : "meio" }, Object.fromEntries(CAMPOS.map(c => [c, limpa(r[c])])), r.visita ? { visita: true } : {});
        const ref = fs.collection(COL_PROG).doc(id);
        if (!temNome(limpo) && !limpo.visita){ if (st.prog[id]){ lote.delete(ref); n++; } return; }
        lote.set(ref, Object.assign(limpo, { atualizado: firebase.firestore.FieldValue.serverTimestamp() })); n++;
      });
      // Celebração: uma por ano (null = apagar); os campos vazios saem
      const celLimpa = c => Object.assign({ data: c.data, hora: limpa(c.hora).slice(0, 5) }, Object.fromEntries(CAMPOS.map(k => [k, (c.listas[k] || []).map(limpa).filter(Boolean).slice(0, 8)])));
      Object.entries(st.edCel).forEach(([ano, c]) => {
        const ref = fs.collection(COL_CEL).doc(ano);
        if (!c){ if (st.cel[ano]){ lote.delete(ref); n++; } return; }
        lote.set(ref, Object.assign(celLimpa(c), { atualizado: firebase.firestore.FieldValue.serverTimestamp() })); n++;
      });
      const nomes = nomesVazios();
      LISTAS.forEach(([k]) => { nomes[k] = ordenar(st.edNomes[k].map(limpa).filter(Boolean)); });
      if (JSON.stringify(nomes) !== JSON.stringify(st.nomes)){ lote.set(fs.collection(COL_NOMES).doc("lista"), nomes, { merge: true }); n++; }
      if (n) await lote.commit();
      Object.entries(st.ed).forEach(([id, r]) => {
        const limpo = Object.assign({ data: id, tipo: r.tipo }, Object.fromEntries(CAMPOS.map(c => [c, limpa(r[c])])), r.visita ? { visita: true } : {});
        if (temNome(limpo) || limpo.visita) st.prog[id] = limpo; else delete st.prog[id];
      });
      Object.entries(st.edCel).forEach(([ano, c]) => { if (c) st.cel[ano] = celDoc(ano, celLimpa(c)); else delete st.cel[ano]; });
      st.nomes = nomes; st.ed = {}; st.edCel = {}; st.sujo = false;
      st.estado = "";
      renderEditor(el);
      const e2 = el.querySelector("#ind-estado"); e2.className = "ind-estado ok"; e2.textContent = n ? "Salvo." : "Nada para salvar.";
    } catch (e){
      est.className = "ind-estado erro";
      est.textContent = "Não foi possível salvar: " + (e.code === "permission-denied" ? "sem permissão (entre de novo)." : (e.message || e));
    }
  }

  // ---- impressão A4 (só a lista de indicadores) ----
  function imprimir(lista){
    if (!lista.length){ alert("Não há reunião com nomes para imprimir."); return; }
    const n = (r, c) => r ? nomesDe(r, c).map(esc).join(", ") : "";
    const cab = (r, tipo) => r ? `${esc(dataLonga(r.data))}${r.hora ? ` · ${esc(r.hora)}` : ""}${r.tipo === "cel" ? `<br><small>${NOME_CEL}</small>` : ` <small>· ${r.visita ? "Visita" : nomeTipo(r.tipo)}</small>`}` : `<small>${nomeTipo(tipo)}</small>`;
    const cl = r => r && r.tipo === "cel" ? ` class="cel"` : "";
    let box = document.getElementById("ind-impressao");
    if (!box){ box = document.createElement("div"); box.id = "ind-impressao"; document.body.append(box); }
    const cong = st.ctx.congregacao || "";
    // Uma folha A4 por mês; com 5 semanas (ou mais blocos) a letra diminui um pouco para caber
    const meses = [...new Set(lista.map(x => mesDaReuniao(x.data)))].sort();
    box.innerHTML = meses.map(m => {
      const pares = paresPorSemana(lista.filter(x => mesDaReuniao(x.data) === m));
      return `<section class="ind-folha ${pares.length <= 4 ? "n4" : pares.length === 5 ? "n5" : "n6"}"><h1>${nomeMes(m)} de ${m.slice(0, 4)}<br><small>Indicadores e Som/Palco${cong ? " · " + esc(cong) : ""}</small></h1>
      <table><colgroup><col class="f"><col><col></colgroup>
      ${pares.map((p, i) => `<tbody>${i ? `<tr class="vao"><td colspan="3"></td></tr>` : ""}
        <tr><th></th><th${cl(p.meio)}>${cab(p.meio, "meio")}</th><th>${cab(p.fim, "fim")}</th></tr>
        ${CAMPOS.map(c => `<tr><td class="l">${ROTULO[c]}</td><td${cl(p.meio)}>${n(p.meio, c)}</td><td>${n(p.fim, c)}</td></tr>`).join("")}</tbody>`).join("")}
      </table></section>`;
    }).join("");
    document.body.classList.add("ind-imprime");
    const fim = () => { document.body.classList.remove("ind-imprime"); window.removeEventListener("afterprint", fim); };
    window.addEventListener("afterprint", fim);
    setTimeout(() => { window.print(); setTimeout(fim, 1000); }, 50);
  }

  window.IND = {
    // ctx: { pagina: "publico"|"coordenador", fs (Firestore do site), firebase (CONFIG.firebase), congregacao, redesenhar }
    iniciar(ctx){
      st.ctx = ctx; estilos(); prepararAuth();
      ["online", "offline"].forEach(t => window.addEventListener(t, () => { const s = document.querySelector(".ind-selo"); if (s) s.outerHTML = seloHtml(); }));
    },
    carregar: () => carregar().catch(e => { console.warn("Indicadores:", e); st.carregado = true; }),
    temQuadro, renderQuadro, renderEditor,
    // Preparação: ao sair da aba com mudanças, quem chama pode avisar
    temMudancas: () => st.sujo
  };
})();
