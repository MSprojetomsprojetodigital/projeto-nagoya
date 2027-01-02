/* Link exato do Google Maps de cada local de encontro (pelo nome).
   Usado só quando o campo "Link do Google Maps" do local está vazio: o link colado na área dos anciãos sempre vale primeiro.
   Nome que não está aqui continua abrindo a busca do Maps pelo nome, como antes.
   1F/2F usam o mesmo link, porque o Maps aponta para o prédio. */
(function(){
  var L = {
    "Valor Inazawa Heiwaten": "10769707917746058955",
    "Pearl City": "17120431297108871229",
    "Yoshizuya Shin Inazawa": "2501683312249467230",
    "Acrossplaza Inazawa": "7200744471288651785",
    "Yoshizuya Kiyosuten 2F": "5693972722052589596",
    "Piago Jimokujiten": "18038882790154927502",
    "YOSHIZUYA Tsushima": "13967325211332734058",
    "FEEL Tsushima": "16195749037180631383",
    "Sun Drug Kamimoriten": "5916210208437109925",
    "Piago Sayaten": "5191909384148108231",
    "Parque de Arakogawa": "13077224547937463370",
    "Parque de Todagawa": "13667205788836865154",
    "Valor Sennonjiten": "5884180173376116666",
    "Aeon de Nanyou": "5937600518655277412",
    "Feel Tomida 2F": "13898951974149456904",
    "CAINZ de Minato 3F": "12826497559314500795",
    "AEON de Chaya": "5953626668659761624",
    "Edion de minato 3F": "7709566153746128005",
    "MaxValu de Minato 2F": "1538529811498990760",
    "Kanesue Kiba": "4677829332724002867",
    "DAISO de Kiba": "3875800228538178638",
    "Super viva home 1F": "10730618543555831013",
    "Super viva home 2F": "10730618543555831013",
    "Apita Minami 1F": "12056108528049794409",
    "Apita Minami 2F": "12056108528049794409",
    "Max Value Shinoharabashi Higashi": "6421628286292851513",
    "Yoshizuya Taiheitoriten 4F": "9964267211033514758",
    "Edion Nagoya Honten 4F": "1034441464802045057",
    "Aoki Super Oharu-minami": "1232666711721741891",
    "Nafco Tomida Shippo": "4126697303585974849",
    "Aeon Yatomi": "17467641769640825640",
    "O segundo estacionamento de Paddy": "988216193610978951", // abre no shopping: o 2o estacionamento nao esta cadastrado no Maps
    "DONKI de Jyushiyama": "17692910062793614707",
    "Biblioteca de Kanie": "6215742382159746766",
    "Aoki Tomiyoshi 2F": "13592717241042741090"
  };
  function chave(n){ return String(n || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  var M = new Map(Object.keys(L).map(function(n){ return [chave(n), "https://maps.google.com/maps?cid=" + L[n]]; }));
  window.localMapa = function(n){ return M.get(chave(n)) || ""; };
})();
