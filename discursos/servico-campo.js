/* Serviço de Campo no quadro de anúncios (só index.html).
   Mostra a programação que é feita no site dos territórios (projeto Firebase "territorio-global").
   SÓ LEITURA: este arquivo só usa onSnapshot (escuta); não grava nada lá e não faz login.
   - territorios/prog  → a programação: { "AAAA-MM": { d: { "AAAA-MM-DD": {dir,hora,terr,loc,tr?} ou {sun,sung,str} (domingo) } } }
   - territorios/geral → grupos: tg (território que mudou de grupo), gx (grupos novos), gn (grupos com nome novo), le (locais de encontro de cada território) */
(() => {
  "use strict";
  // Configuração pública do site dos territórios (a mesma que está no firebase-config.js de lá)
  const CONFIG_TERRITORIOS = {
    apiKey: "AIzaSyC0wbLVSgI2CBscVRS6em3Z3FDU7WPnqas",
    authDomain: "territorio-global.firebaseapp.com",
    projectId: "territorio-global",
    storageBucket: "territorio-global.firebasestorage.app",
    messagingSenderId: "460360691680",
    appId: "1:460360691680:web:0b8edeb1f13901ab870585"
  };
  // Nomes dos territórios: no outro site eles ficam escritos na própria página (não no banco).
  // Se um território for criado ou mudar de nome lá, é preciso mudar aqui também.
  const TERRITORIOS = {
    7: ["NAKAGAWA Oeste", "MINATO"], 3: ["MINATO Sul", "MINATO"], 2: ["MINATO Oeste", "MINATO"], 5: ["KYUBAN", "MINATO"],
    6: ["KIBA", "DOUTOKU"], 8: ["NAKAGAWA Leste", "DOUTOKU"], 9: ["MINAMI Norte", "DOUTOKU"], 10: ["MINAMI Sul", "DOUTOKU"], 4: ["MINATO Leste", "DOUTOKU"],
    13: ["AMA e OHARU", "NAKAGAWA"], 11: ["YATOMI Norte", "NAKAGAWA"], 1: ["KANIE", "NAKAGAWA"], 12: ["YATOMI Sul", "NAKAGAWA"],
    15: ["INAZAWA Oeste", "INAZAWA"], 17: ["INAZAWA Sul", "INAZAWA"], 18: ["INAZAWA Leste", "INAZAWA"], 14: ["AISAI e TSUSHIMA", "INAZAWA"], 16: ["INAZAWA Norte", "INAZAWA"]
  };
  const GRUPOS = ["NAKAGAWA", "MINATO", "DOUTOKU", "INAZAWA"];
  const CORES = { MINATO: "#cfe2f3", DOUTOKU: "#fff2cc", NAKAGAWA: "#d9ead3", INAZAWA: "#f4cccc" };
  const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
  const COR_DIA = ["#fff", "#fff", "#00ffff", "#00ff00", "#ffff00", "#ff0000", "#a4c2f4"];
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

  const st = { prog: {}, geral: {}, mes: null, carregado: false, erro: false, previa: false, aoMudar: null };

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const texto = v => String(v ?? "").trim();
  const dois = n => String(n).padStart(2, "0");
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
  const nomeMes = m => `${MESES[+m.slice(5) - 1]} de ${m.slice(0, 4)}`;

  // ---- grupos e territórios ----
  const gruposNovos = () => (Array.isArray(st.geral.gx) ? st.geral.gx : []).filter(x => x && x.n);
  const listaGrupos = () => [...new Set([...GRUPOS, ...gruposNovos().map(x => x.n)])];
  function grupoDoTerritorio(n){
    const t = TERRITORIOS[n], mudou = (st.geral.tg || {})[n];
    return mudou && listaGrupos().includes(mudou) ? mudou : t ? t[1] : "";
  }
  function nomeGrupo(g){
    const novo = texto((st.geral.gn || {})[g]);
    return novo || g.charAt(0) + g.slice(1).toLowerCase();
  }
  function corGrupo(g){
    const novo = gruposNovos().find(x => x.n === g), cor = CORES[g] || (novo && novo.c);
    return /^#[0-9a-f]{3,8}$/i.test(cor || "") ? cor : "#e8ebf1";
  }
  const nomeTerritorio = n => TERRITORIOS[n] ? `${n} ${TERRITORIOS[n][0]}` : n === "zoom" ? "Zoom" : n;
  const corTerritorio = n => TERRITORIOS[n] ? corGrupo(grupoDoTerritorio(n)) : "#fff";

  // ---- links (só abrem o mapa, o Zoom ou a matéria, em outra aba) ----
  const seguro = u => /^https?:\/\//i.test(texto(u)) ? texto(u) : "";
  const link = (url, html) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${html}</a>`;
  const mapa = nome => (window.localMapa && localMapa(nome)) || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(nome + " 愛知県");
  const zoom = id => { const n = texto(id).replace(/\D/g, ""); return /^\d{9,11}$/.test(n) ? "https://zoom.us/j/" + n : ""; };

  // ---- meses ----
  // O que vale no dia: se houve troca, entra o território (e o local) trocado
  const valeNoDia = e => e.tr ? { ...e, terr: e.tr.terr, loc: e.tr.loc, locx: !!e.tr.locx, lurl: e.tr.lurl || "" } : e;
  const valeNoDomingo = (e, g) => texto(((e.str || {})[g] || { terr: (e.sun || {})[g] }).terr);
  function temAlgo(m){
    return Object.values((st.prog[m] || {}).d || {}).some(e0 => {
      const e = valeNoDia(e0 || {});
      return [e.dir, e.hora, e.terr, e.loc].some(texto) || listaGrupos().some(g => valeNoDomingo(e, g));
    });
  }
  const mesesComDados = () => Object.keys(st.prog).filter(m => /^\d{4}-\d\d$/.test(m) && temAlgo(m)).sort();
  const mesAtual = () => hoje().slice(0, 7);
  const somaMes = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}`; };
  // A aba aparece quando há programação neste mês ou em algum mês seguinte
  const temQuadro = () => mesesComDados().some(m => m >= mesAtual());

  // ---- tela: o mesmo calendário do site dos territórios (Segunda a Domingo) ----
  function celula(e, campo){
    if (campo === "dir") return `<td>${esc(texto(e.dir))}</td>`;
    if (campo === "hora") return `<td${texto(e.hora) && texto(e.hora) < "12" ? ` class="pam"` : ""}>${esc(texto(e.hora))}</td>`;
    const terr = texto(e.terr), loc = texto(e.loc);
    if (campo === "terr"){
      const url = terr === "zoom" && zoom(loc);
      return `<td style="background:${corTerritorio(terr)}">${url ? link(url, "Zoom") : esc(nomeTerritorio(terr))}</td>`;
    }
    if (terr === "zoom"){
      const url = zoom(loc), mat = seguro(e.mat);
      return `<td class="pl2 pz">${loc ? "ID da reunião:<br>" + (url ? link(url, esc(loc)) : esc(loc)) : ""}${mat ? "<br>" + link(mat, "📖 Matéria") : ""}</td>`;
    }
    if (!loc) return `<td class="pl2"></td>`;
    // Cores de lá: azul = local da lista; rosa = local da lista marcado; laranja = local digitado à mão
    const lista = (st.geral.le || {})[terr], achado = (lista || []).find(o => o && o.n === loc);
    const outro = e.locx || (lista && !achado);
    const url = seguro(outro ? e.lurl : achado && achado.u) || mapa(loc);
    return `<td class="pl2 ${outro ? "px" : achado && achado.p ? "pk" : "bu"}">${link(url, esc(loc))}</td>`;
  }
  function domingoHtml(e){
    return `<table class="psu">${listaGrupos().map(g => {
      const orig = texto((e.sun || {})[g]), terr = valeNoDomingo(e, g);
      const grupo = (e.sung || {})[g] || grupoDoTerritorio(orig) || g;
      return `<tr><td class="psg">${esc(nomeGrupo(grupo))}</td><td style="background:${corTerritorio(terr)}">${esc(nomeTerritorio(terr))}</td></tr>`;
    }).join("")}</table>`;
  }
  function calendarioHtml(m){
    const ano = +m.slice(0, 4), mes = +m.slice(5) - 1, dias = (st.prog[m] || {}).d || {};
    const ultimo = new Date(ano, mes + 1, 0).getDate(), folga = (new Date(ano, mes, 1).getDay() + 6) % 7;
    const doDia = n => valeNoDia(dias[`${m}-${dois(n)}`] || {});
    let h = `<table class="sc-pg"><colgroup><col class="pcl">${DIAS.map((d, i) => `<col class="${i === 6 ? "pds" : "pdw"}">`).join("")}</colgroup>
      <tr><td class="pl0"></td>${DIAS.map((d, i) => `<th scope="col" style="background:${COR_DIA[i]}">${d}</th>`).join("")}</tr>`;
    for (let ini = 1 - folga; ini <= ultimo; ini += 7){
      const sem = DIAS.map((d, i) => ini + i >= 1 && ini + i <= ultimo ? ini + i : 0);
      h += `<tr class="pdr"><td class="plb">Dia</td>${sem.map((n, i) => `<td class="pdn" style="background:${n ? COR_DIA[i] : "#fff"}">${n || ""}</td>`).join("")}</tr>`;
      [["dir", "Dirigente"], ["hora", "Horário"], ["terr", "Território"], ["loc", "Local de encontro"]].forEach(([campo, rotulo], li) => {
        h += `<tr${li === 3 ? ` class="plr"` : ""}><td class="plb">${rotulo}</td>${sem.map((n, i) =>
          i === 6 ? (li ? "" : `<td class="psun" rowspan="4">${n ? domingoHtml(doDia(n)) : ""}</td>`)
          : n ? celula(doDia(n), campo) : `<td></td>`).join("")}</tr>`;
      });
    }
    return h + "</table>";
  }
  function renderQuadro(el){
    if (!el) return;
    if (!temQuadro() && !st.previa){ el.innerHTML = ""; return; }
    const titulo = `<h2 class="ag-titulo sc-titulo">Programação de Serviço de Campo</h2>`, meses = mesesComDados();
    if (!meses.length){
      el.innerHTML = titulo + `<p class="vazio">${st.erro ? "Não foi possível ler a programação do site dos territórios." : st.carregado ? "Nenhuma programação marcada." : "Carregando…"}</p>`;
      return;
    }
    // As setas vão do primeiro mês com programação até o mês seguinte ao último
    const min = meses[0], max = somaMes(meses[meses.length - 1], 1);
    const m = st.mes && st.mes >= min && st.mes <= max ? st.mes : meses.find(x => x >= mesAtual()) || meses[meses.length - 1];
    const bt = (alvo, rot, dir) => `<button type="button" class="sc-bt" data-scdir="${dir}" ${alvo >= min && alvo <= max ? `data-scmes="${alvo}"` : "disabled"}>${rot}</button>`;
    const antes = el.querySelector(".sc-caixa"), rolagem = antes ? antes.scrollLeft : 0;   // não perde o lugar quando atualiza sozinho
    el.innerHTML = `${titulo}
      <div class="sc-meses">${bt(somaMes(m, -1), "‹ Mês anterior", "ant")}<h3 aria-live="polite">${nomeMes(m)}</h3>${bt(somaMes(m, 1), "Próximo mês ›", "prox")}</div>
      <p class="sc-dica">Arraste a tabela para o lado para ver todos os dias.</p>
      <div class="sc-caixa" tabindex="0" role="region" aria-label="Programação de ${nomeMes(m)}">${calendarioHtml(m)}</div>`;
    el.querySelector(".sc-caixa").scrollLeft = rolagem;
  }

  function estilos(){
    if (document.getElementById("sc-estilos")) return;
    const f = document.createElement("link");   // as mesmas letras do site dos territórios
    f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Sora:wght@600&display=swap";
    document.head.append(f);
    const s = document.createElement("style");
    s.id = "sc-estilos";
    s.textContent = `
@media print{#sc-quadro{display:none!important}}
@media screen{
.sc-titulo{text-align:center}
.sc-meses{display:grid;grid-template-columns:1fr auto 1fr;gap:.6rem;align-items:center;max-width:1134px;margin:0 auto 1rem}
.sc-meses h3{margin:0;font:600 30px/1.2 "Sora","DM Sans",Arial,sans-serif;letter-spacing:.3px;text-align:center}
.sc-bt{justify-self:start;min-height:2.75rem;padding:.5rem 1rem;border:1px solid var(--n-borda);border-radius:999px;background:var(--n-card);color:var(--tinta);font:600 .92rem/1.2 var(--sans);cursor:pointer}
.sc-bt[data-scdir="prox"]{justify-self:end}
.sc-bt:hover:not(:disabled){border-color:var(--n-ouro)}
.sc-bt:focus-visible,.sc-caixa:focus-visible{outline:2px solid var(--n-ouro);outline-offset:2px}
.sc-bt:disabled{opacity:.4;cursor:default}
.sc-dica{display:none;margin:0 0 .5rem;font-size:.85rem;color:var(--suave);text-align:center}
/* Tabela: medidas e cores copiadas do site dos territórios (sempre em fundo branco, mesmo no modo escuro) */
.sc-caixa{box-sizing:border-box;width:fit-content;max-width:100%;margin:0 auto;overflow-x:auto;padding:16px;background:#fff;color:#1d1915;color-scheme:light;border:1px solid rgba(31,122,224,.18);border-radius:16px;box-shadow:0 10px 30px rgba(15,40,80,.08)}
.sc-caixa table{border-collapse:collapse;table-layout:fixed;font-family:"DM Sans",Arial,sans-serif}
.sc-caixa .sc-pg{width:1100px;min-width:1100px}
.sc-pg col.pcl{width:120px}.sc-pg col.pdw{width:110px}.sc-pg col.pds{width:320px}
.sc-pg th{height:24px;padding:2px 5px;border:2px solid #000;font-size:13px;font-weight:700;line-height:normal;text-align:center;color:#111}
.sc-pg td{height:24px;padding:1px 3px;border:1px solid #bbb;font-size:13px;line-height:normal;text-align:center;vertical-align:middle;overflow-wrap:break-word;color:#1d1915}
.sc-pg td.plb,.sc-pg td.pl0{border:none;text-align:left;background:#fff}
.sc-pg tr.pdr td.pdn{border:2px solid #000;font-size:14px}
.sc-pg td.pl2{height:42px}
.sc-pg tr.plr td{border-bottom:2px solid #000}
.sc-pg td.pam{background:#cfe2f3}.sc-pg td.px{background:#fce5cd}.sc-pg td.bu{background:#9fc5e8}.sc-pg td.pk{background:#d5a6bd}
.sc-pg td.pz{font-size:12px}
.sc-pg td.psun{padding:0;vertical-align:top;border:2px solid #000;background:#fff}
.sc-caixa .psu{width:100%;min-width:0}
.sc-pg .psu td{border:none;border-bottom:1px solid #ddd}
.sc-pg .psu td.psg{width:110px;text-align:left;padding-left:6px}
.sc-pg a{color:#1155cc;text-decoration:underline}
/* Com 5 abas no celular: letra um pouco menor para caberem todas sem cortar */
@media (max-width:640px){
  .qabas-trilho.cinco button{flex:1 1 auto;width:min-content;padding:.65rem .2rem .55rem;font-size:.8rem}
  .qabas-trilho.cinco .qaba-etq{font-size:.6rem;padding:.1rem .3rem}
  .sc-meses{gap:.4rem}
  .sc-meses h3{font-size:1.1rem}
  .sc-bt{padding:.45rem .7rem;font-size:.82rem}
}
/* Tela estreita: a tabela rola para o lado e a coluna dos nomes das linhas fica parada */
@media (max-width:1180px){
  .sc-dica{display:block}
  .sc-caixa{padding:12px 12px 12px 0}
  .sc-pg td.plb,.sc-pg td.pl0{position:sticky;left:-2px;z-index:1;padding-left:12px;box-shadow:-3px 0 0 #fff,1px 0 0 #bbb}
}
}`;
    document.head.append(s);
  }

  // ---- leitura ao vivo ----
  function escutar(fs, doc, campo, eh){
    fs.doc("territorios/" + doc).onSnapshot(sn => {
      try { st[campo] = (sn.exists && JSON.parse(sn.data().data || "{}")) || {}; }
      catch (e){ console.warn("Serviço de Campo (" + doc + "):", e); return; }   // fica com o que já tinha
      if (eh){ st.carregado = true; st.erro = false; }
      st.aoMudar();
    }, e => {
      console.warn("Serviço de Campo (" + doc + "):", e && e.code);
      if (eh){ st.erro = true; st.aoMudar(); }
    });
  }

  window.CAMPO = {
    // ctx: { el (painel), firebase (biblioteca), previa, aoMudar (redesenha as abas) }
    iniciar(ctx){
      st.previa = !!ctx.previa;
      st.aoMudar = () => { renderQuadro(ctx.el); ctx.aoMudar(); };
      estilos();
      ctx.el.addEventListener("click", e => {
        const b = e.target.closest("[data-scmes]");
        if (!b) return;
        st.mes = b.dataset.scmes;
        const dir = b.dataset.scdir;
        renderQuadro(ctx.el);
        const igual = ctx.el.querySelector(`[data-scdir="${dir}"]:not(:disabled)`) || ctx.el.querySelector(".sc-bt:not(:disabled)");
        if (igual) igual.focus({ preventScroll: true });
      });
      renderQuadro(ctx.el);
      try {
        const fs = ctx.firebase.app().firestore()  /* projeto novo: territórios no Firestore do projeto-nagoya */;
        escutar(fs, "prog", "prog", true);
        escutar(fs, "geral", "geral", false);
      } catch (e){ console.warn("Serviço de Campo:", e); st.erro = true; st.aoMudar(); }
    },
    temQuadro
  };
})();
