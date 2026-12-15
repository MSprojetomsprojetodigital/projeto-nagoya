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
