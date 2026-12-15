/* S-89 — Designação para a reunião Nossa Vida e Ministério Cristão
   Preenche o formulário oficial (S-89_T.pdf) e transforma em imagem.
   Usado pela página do coordenador (Baixar / Compartilhar) e pela página do link (s89.html),
   para que a folhinha saia igual nos dois lugares. */
(function(){
  // Posição dos campos (em pontos, do canto de baixo à esquerda), igual ao s89.py do computador
  const S89 = { campos: { nome: [50.0, 264.4, 228.8], ajudante: [70.3, 241.0, 228.8], data: [44.5, 217.9, 228.8], parte: [116.5, 194.7, 228.8] },
                licao: [24.5, 228.8, 184.5, 9], caixa: [24.5, 140.8, 35.1, 151.4], larg: 240.9, alt: 320.3 };

  const carregar = (global, fontes) => {
    if (window[global]) return Promise.resolve(window[global]);
    const tentar = src => new Promise((ok, erro) => {
      const s = document.createElement("script"); s.src = src;
      s.onload = () => window[global] ? ok(window[global]) : erro(); s.onerror = erro; document.head.appendChild(s);
    });
    return fontes.slice(1).reduce((p, src) => p.catch(() => tentar(src)), tentar(fontes[0]));
  };
  let pdfLib = null, pdfJs = null, molde = null;
  function carregarPdfLib(){
    return pdfLib || (pdfLib = carregar("PDFLib", ["https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"])
      .catch(() => { pdfLib = null; throw new Error("não foi possível carregar o gerador de PDF (verifique a internet)"); }));
  }
  function carregarPdfJs(){
    return pdfJs || (pdfJs = carregar("pdfjsLib", ["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"])
      .then(lib => { lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; return lib; })
      .catch(() => { pdfJs = null; throw new Error("não foi possível carregar o leitor de PDF (verifique a internet)"); }));
  }
  function carregarMolde(){
    return molde || (molde = fetch("S-89_T.pdf").then(r => { if (!r.ok) throw new Error("o arquivo S-89_T.pdf não está no site"); return r.arrayBuffer(); })
      .catch(e => { molde = null; throw e; }));
  }
  const limpo = t => String(t || "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").trim();

  // Lição (ex.: "DE CASA EM CASA (lmd lição 3 ponto 3)"): no espaço livre embaixo de "Número da parte", em até 2 linhas
  function linhasLicao(texto, fonte, largura){
    for (let t = S89.licao[3]; t >= 6.5; t -= .5) if (fonte.widthOfTextAtSize(texto, t) <= largura) return { t, linhas: [texto] };
    const t = 7.5, palavras = texto.split(/\s+/), linhas = [""];
    palavras.forEach(p => { const l = linhas[linhas.length - 1], n = l ? l + " " + p : p;
      if (fonte.widthOfTextAtSize(n, t) <= largura || !l) linhas[linhas.length - 1] = n; else linhas.push(p); });
    return { t, linhas: linhas.slice(0, 2) };
  }

  // itens: [{ nome, ajudante, data, parte, licao }] — 1 item = uma folhinha do tamanho do S-89; mais = 4 por folha A4
  async function pdf(itens){
    const L = await carregarPdfLib(), bytesMolde = await carregarMolde();
    const saida = await L.PDFDocument.create();
    const fonte = await saida.embedFont(L.StandardFonts.HelveticaBold), fonteL = await saida.embedFont(L.StandardFonts.Helvetica);
    const base = await L.PDFDocument.load(bytesMolde);
    base.getPages()[0].node.delete(L.PDFName.of("Annots"));          // tira os campos de digitar; o texto vai impresso
    const [pag] = await saida.embedPdf(base, [0]);
    const umaSo = itens.length === 1;
    const A4 = [595.28, 841.89], mx = (A4[0] - 2 * S89.larg) / 2, my = (A4[1] - 2 * S89.alt) / 2;
    const pos = [[mx, my + S89.alt], [mx + S89.larg, my + S89.alt], [mx, my], [mx + S89.larg, my]];
    let folha = null;
    itens.forEach((it, i) => {
      let x0 = 0, y0 = 0;
      if (umaSo){ folha = saida.addPage([S89.larg, S89.alt]); }
      else {
        if (i % 4 === 0){
          folha = saida.addPage(A4);
          pos.forEach(([x, y]) => folha.drawRectangle({ x, y, width: S89.larg, height: S89.alt, borderColor: L.rgb(.6, .6, .6), borderWidth: .4, borderDashArray: [3, 3] }));
        }
        [x0, y0] = pos[i % 4];
      }
      folha.drawPage(pag, { x: x0, y: y0 });
      Object.entries(S89.campos).forEach(([campo, [x, y, xf]]) => {
        const texto = limpo(it[campo]);
        if (!texto) return;
        let t = 11; while (t > 6 && fonte.widthOfTextAtSize(texto, t) > (xf - x - 4)) t -= .5;
        folha.drawText(texto, { x: x0 + x + 2, y: y0 + y + 3, size: t, font: fonte });
      });
      const licao = limpo(it.licao);
      if (licao){
        const [x, xf, y] = S89.licao, { t, linhas } = linhasLicao(licao, fonteL, xf - x - 4);
        linhas.forEach((l, k) => folha.drawText(l, { x: x0 + x + 2, y: y0 + y - k * (t + 2), size: t, font: fonteL }));
      }
      const [a, b, c, e] = S89.caixa;           // Local: Salão principal
      folha.drawLine({ start: { x: x0 + a + 2, y: y0 + b + 2 }, end: { x: x0 + c - 2, y: y0 + e - 2 }, thickness: 1.4 });
      folha.drawLine({ start: { x: x0 + a + 2, y: y0 + e - 2 }, end: { x: x0 + c - 2, y: y0 + b + 2 }, thickness: 1.4 });
    });
    return saida.save();
  }

  // Primeira página do PDF como imagem PNG (escala 4 = nítida no celular e na impressão)
  async function png(bytes, escala = 4){
    const lib = await carregarPdfJs();
    const doc = await lib.getDocument({ data: bytes.slice ? bytes.slice(0) : bytes }).promise;
    const pg = await doc.getPage(1), vp = pg.getViewport({ scale: escala });
    const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    return new Promise((ok, erro) => cv.toBlob(b => b ? ok(b) : erro(new Error("não foi possível criar a imagem")), "image/png"));
  }

  // Link do S-89: código aleatório de 128 bits (difícil de adivinhar)
  function novoCodigo(){
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  // O link para de funcionar depois do domingo da semana da reunião (23:59)
  function expiraDaSemana(segunda){
    const [y, m, d] = segunda.split("-").map(Number);
    return new Date(y, m - 1, d + 6, 23, 59, 59).getTime();
  }

  // O link para de funcionar no fim do dia da reunião (23:59 do dia "aaaa-mm-dd")
  function expiraNoDia(dia){
    const [y, m, d] = dia.split("-").map(Number);
    return new Date(y, m - 1, d, 23, 59, 59).getTime();
  }

  // geo: medidas dos campos, usadas pelo "Imprimir S-89 (4 por folha)" para escrever os nomes por cima do formulário em HTML
  window.S89Folha = { pdf, png, novoCodigo, expiraDaSemana, expiraNoDia, carregarPdfLib, geo: S89 };
})();
