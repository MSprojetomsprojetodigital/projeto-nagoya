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
// Publicadores não veem o link da preparação dos indicadores
document.addEventListener("DOMContentLoaded", function(){
  if (!portalServoOuAnciao()) { var st = document.createElement("style"); st.textContent = '[data-ind="preparar"]{display:none!important}'; document.head.appendChild(st); }
});
// Abrir numa aba: ...#aba=vm  (e "&preparar" abre a Preparação da lista dos indicadores)
window.addEventListener("load", function(){
  var m = location.hash.match(/aba=([a-z]+)/), prep = /preparar/.test(location.hash), n = 0;
  if (!m && !prep) return;
  var t = setInterval(function(){
    n++;
    var b = m && document.querySelector('[data-aba="' + m[1] + '"]');
    if (b && !b.dataset.ponteOk){ b.dataset.ponteOk = 1; b.click(); }
    var p = prep && document.querySelector('[data-ind="preparar"]');
    if (p && !p.dataset.ponteOk){ p.dataset.ponteOk = 1; p.click(); clearInterval(t); return; }
    if ((!m || (b && b.dataset.ponteOk)) && !prep){ clearInterval(t); }
    if (n > 60) clearInterval(t);
  }, 300);
});
