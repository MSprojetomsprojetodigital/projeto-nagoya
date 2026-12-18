/* Ponte com o portal da congregação (projeto-nagoya).
   O portal grava em localStorage "portal_papel" = {papel, coordDP, nome} quando a pessoa entra.
   As permissões de verdade estão nas regras do Firestore; aqui é só para a tela. */
window.PORTAL = (function(){ try { return JSON.parse(localStorage.getItem("portal_papel") || "null") || {}; } catch (e) { return {}; } })();
window.portalServoOuAnciao = function(){ return PORTAL.papel === "servo" || PORTAL.papel === "anciao"; };
// Espera o Firebase dizer quem está conectado (a conta do portal)
window.portalAuth = function(){
  return new Promise(function(r){
    try {
      var a = firebase.auth(), feito = false;
      var t = setTimeout(function(){ if (!feito){ feito = true; var u = a.currentUser; r(u && !u.isAnonymous ? u : null); } }, 10000);
      var parar = a.onAuthStateChanged(function(u){ if (feito) return; feito = true; clearTimeout(t); parar(); r(u && !u.isAnonymous ? u : null); });
    } catch (e) { r(null); }
  });
};
// Na preparação, entrou pelo portal: sem PIN, então o botão de bloquear (Sair) não aparece
document.addEventListener("DOMContentLoaded", function(){
  if (/coordenador\.html$/.test(location.pathname) && PORTAL.coordDP){ var st = document.createElement("style"); st.textContent = "#btn-login{display:none!important}"; document.head.appendChild(st); }
});
// O link "Preparação da lista" não aparece no quadro: a preparação fica só na área dos servos/anciãos (Programação dos Indicadores)
document.addEventListener("DOMContentLoaded", function(){
  { var st = document.createElement("style"); st.textContent = '[data-ind="preparar"]{display:none!important}'; document.head.appendChild(st); }
});
// Abrir numa aba do quadro: ...#aba=quadro|vm|ag|ind  (e "&preparar" abre a Preparação da lista dos indicadores)
// No portal cada aba mostra só a sua parte do quadro (sem a barra de abas de dentro).
var PONTE_QABA = { quadro: "dp", dp: "dp", vm: "vm", ag: "ag", ind: "ind", campo: "campo" };
(function(){
  var m = location.hash.match(/aba=([a-z]+)/), k = m && PONTE_QABA[m[1]];
  if (!k || /coordenador\.html$/.test(location.pathname)) return;
  var vazio = { dp: "Ainda não há discurso público programado.", vm: "Ainda não há programação da Vida e Ministério para mostrar. Ela aparece aqui a partir da data marcada pelo coordenador em Mostrar no quadro a partir de, e só as semanas que já têm nomes.",
    ag: "Nenhum anúncio no momento.", ind: "Ainda não há programação dos indicadores.", campo: "Ainda não há programação do serviço de campo." };
  var st = document.createElement("style");
  st.textContent = "#quadro-abas{display:none!important}"
    + "@media screen{#ag-quadro.ativo{display:block!important}}"
    + ".qpainel.ativo:empty::before{content:'" + vazio[k] + "';display:block;padding:1.5rem 0;opacity:.75}";
  document.head.appendChild(st);
  try { localStorage.setItem("dp_quadro_aba", k); } catch (e) {}
  window.addEventListener("load", function(){
    var n = 0, t = setInterval(function(){
      n++;
      if (typeof window.quadroAbaAtual === "function" && !window.quadroAbaAtual.ponte){
        var f = function(){ return k; }; f.ponte = 1; window.quadroAbaAtual = f;
      }
      try { if (typeof renderQuadroAbas === "function") renderQuadroAbas(); } catch (e) {}
      if (n > 40) clearInterval(t);
    }, 250);
  });
})();
// Na página do coordenador: ...coordenador.html#aba=vm abre direto a aba (espera a pessoa entrar)
window.addEventListener("load", function(){
  var m = location.hash.match(/aba=([a-z]+)/);
  if (!m || !/coordenador\.html$/.test(location.pathname)) return;
  var t = setInterval(function(){
    var b = document.querySelector('[data-aba="' + m[1] + '"]');
    if (b && b.offsetParent){ b.click(); clearInterval(t); }
  }, 400);
  setTimeout(function(){ clearInterval(t); }, 600000);
});
window.addEventListener("load", function(){
  if (!/preparar/.test(location.hash)) return;
  var n = 0, t = setInterval(function(){
    n++;
    var p = document.querySelector('[data-ind="preparar"]');
    if (p && !p.dataset.ponteOk){ p.dataset.ponteOk = 1; p.click(); clearInterval(t); }
    if (n > 60) clearInterval(t);
  }, 300);
});
// Anciãos: os anúncios do Coordenador do Corpo de Anciãos aparecem embaixo do quadro da Vida e Ministério desta semana
window.addEventListener("load", function(){
  var P; try { P = window.parent; if (P === window || !P.inicioSemana || !P.ptAnuncios || PORTAL.papel !== "anciao") return; } catch (e) { return; }
  var st = document.createElement("style");
  st.textContent = ".anc-anuncios{margin:12px 0 18px;border:1.5px solid #d4af37;border-radius:12px;padding:14px 16px;background:rgba(212,175,55,.07)}"
    + ".anc-anuncios h4{margin:0 0 8px;font-size:1.05rem;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}"
    + ".anc-anuncios .cad{font-size:.75rem;font-weight:600;color:#b8901f;background:rgba(212,175,55,.18);border-radius:999px;padding:2px 10px}"
    + ".anc-anuncios .um{border-top:1px dashed rgba(212,175,55,.5);padding-top:8px;margin-top:8px}"
    + "@media print{.anc-anuncios{display:none!important}}";
  document.head.appendChild(st);
  function caixa(seg, atual){
    var ini = new Date(seg + "T00:00:00"), fim = new Date(ini); fim.setDate(fim.getDate() + 6);
    var a = P.iso(ini), b = P.iso(fim), lista = (P.ptAnuncios() || []).filter(function(x){ return x.data && x.data >= a && x.data <= b; });
    if (!lista.length && !atual) return "";
    var h = '<div class="anc-anuncios" data-ponte="1"><h4><span>📢 Anúncios desta semana</span><span class="cad">🔒 Só os anciãos veem</span></h4>';
    if (!lista.length) h += '<p style="opacity:.75;margin:0">Nenhum anúncio do coordenador para esta semana.</p>';
    lista.forEach(function(x, i){
      h += '<div class="' + (i ? 'um' : '') + '"><div class="anuncio-txt">' + P.textoAnuncio(x) + '</div>'
        + (x.pdfs || []).map(function(p, j){ return '<div style="margin-top:6px">📄 <a href="' + P.urlDe(p, x.id + '-' + j) + '" data-topo="1">' + P.esc(p.nome) + '</a></div>'; }).join('')
        + '</div>';
    });
    if (lista.length) h += P.ptRodape();
    return h + '</div>';
  }
  var ultimo = "";
  function poe(){
    var q = document.getElementById("vm-quadro"); if (!q || typeof vmLista !== "function") return;
    var cards = q.querySelectorAll(".vm-semana"), sem = vmLista(); if (!cards.length) return;
    var hoje = P.iso(P.inicioSemana(new Date())), partes = [];
    for (var i = 0; i < cards.length && i < sem.length; i++) partes.push(caixa(sem[i].id, sem[i].id === hoje || (i === 0 && sem[0].id > hoje)));
    var chave = partes.join("|"), ja = q.querySelectorAll('[data-ponte="1"]');
    if (chave === ultimo && (ja.length || !chave.replace(/\|/g, ""))) return;
    ja.forEach(function(e){ e.remove(); }); ultimo = chave;
    for (var k = 0; k < partes.length; k++) if (partes[k]) cards[k].insertAdjacentHTML("afterend", partes[k]);
    q.querySelectorAll('a[data-topo]').forEach(function(l){ l.onclick = function(e){ e.preventDefault(); var hr = l.getAttribute("href"); var m = hr.match(/^#arq-([a-z]+)-(.+)$/); if (m && P.verArquivo) P.verArquivo(m[1], m[2], l.textContent.trim()); else P.open(hr, "_blank"); }; });
  }
  setInterval(poe, 1500); poe();
});
// Cada coisa no seu lugar (portal): coordenador.html#so=dp → sem Vida e Ministério e sem Indicadores
// (ficam em Sup. da Escola e em Programação dos Indicadores); #so=vm → só a Vida e Ministério (Sup. da Escola)
(function(){
  if (!/coordenador\.html$/.test(location.pathname)) return;
  var m = location.hash.match(/so=([a-z]+)/); if (!m) return;
  var st = document.createElement("style");
  st.textContent = m[1] === "vm" ? '#nav [data-aba]:not([data-aba="vm"]){display:none!important}'
                : m[1] === "ag" ? '#nav [data-aba]:not([data-aba="ag"]){display:none!important}#btn-login{display:none!important}'
                                 : '#nav [data-aba="vm"],#nav [data-aba="ind"],#nav [data-aba="ag"],#nav [data-aba="quadro"]{display:none!important}';
  document.head.appendChild(st);
  if (m[1] === "dp") setInterval(function(){
    try { if (S && (S.aba === "vm" || S.aba === "ind" || S.aba === "ag" || S.aba === "quadro")) { var q = document.querySelector('#nav [data-aba="prog"]'); if (q) q.click(); } } catch (e) {}
  }, 700);
})();
