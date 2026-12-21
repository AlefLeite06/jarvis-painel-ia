/*
 * Controle por gestos: a câmera vê as suas mãos e o núcleo obedece.
 * O reconhecimento roda inteiro no navegador (MediaPipe Hands). Nenhuma imagem é enviada nem guardada.
 *
 *   pinça com uma mão   → segura e gira o núcleo
 *   pinça com as duas   → afastar desmonta, aproximar remonta
 *   punho fechado       → remonta tudo
 */
(() => {
  const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/';
  const DEDOS = [
    [0, 1, 2, 3, 4],
    [0, 5, 6, 7, 8],
    [5, 9, 10, 11, 12],
    [9, 13, 14, 15, 16],
    [13, 17, 18, 19, 20],
    [0, 17],
  ];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* Classifica uma mão (21 pontos de 0 a 1) em 'punho', 'pinca' ou 'aberta'. */
  function classificar(p) {
    const palma = dist(p[0], p[9]) || 1e-6;
    const dobrado = (ponta, meio) => dist(p[ponta], p[0]) < dist(p[meio], p[0]);
    if (dobrado(8, 6) && dobrado(12, 10) && dobrado(16, 14) && dobrado(20, 18)) return 'punho';
    return dist(p[4], p[8]) < palma * 0.38 ? 'pinca' : 'aberta';
  }

  /* Transforma quadros de mãos em comandos. Não conhece câmera nem tela, então é fácil de testar. */
  function criarInterprete(nucleo) {
    let antes = null;
    let duas = null;
    let punhos = 0;
    return (maos) => {
      const lidas = maos.map((p) => ({
        tipo: classificar(p),
        x: 1 - (p[4].x + p[8].x) / 2, // espelhado, como num espelho de verdade
        y: (p[4].y + p[8].y) / 2,
      }));
      const pincas = lidas.filter((m) => m.tipo === 'pinca');

      if (pincas.length === 2) {
        const d = dist(pincas[0], pincas[1]);
        if (!duas) duas = { d, abertura: nucleo.alvo };
        nucleo.desmontar(duas.abertura + (d - duas.d) * 2.4);
        antes = null;
        punhos = 0;
        return 'Afaste para desmontar';
      }
      duas = null;

      if (pincas.length === 1) {
        const m = pincas[0];
        if (antes) nucleo.girar((m.x - antes.x) * 5, (m.y - antes.y) * 4);
        antes = m;
        punhos = 0;
        return 'Girando';
      }
      antes = null;

      // Exige alguns quadros seguidos para não confundir com a mão passando.
      punhos = lidas.some((m) => m.tipo === 'punho') ? punhos + 1 : 0;
      if (punhos === 5) nucleo.desmontar(0);
      if (punhos >= 5) return 'Remontando';
      return lidas.length ? 'Mão detectada' : 'Mostre a mão para a câmera';
    };
  }

  const botao = document.getElementById('b-gestos');
  let sessao = null;

  function criarPainel() {
    const el = document.createElement('section');
    el.id = 'gestos';
    el.setAttribute('aria-label', 'Controle por gestos');
    el.innerHTML = `<div class="gh"><span>Câmera ligada</span><button type="button">Desligar</button></div>
      <canvas width="320" height="240" aria-hidden="true"></canvas>
      <div><p role="status"><b>Carregando…</b></p>
      <p>Pinça: girar. Duas pinças: abrir. Punho: fechar. A imagem não sai do seu aparelho.</p></div>`;
    el.querySelector('button').onclick = desligar;
    document.body.append(el);
    return el;
  }

  /* Desenha só o contorno da mão, nunca a imagem da câmera. */
  function desenhar(tela, maos) {
    const c = tela.getContext('2d');
    const cor = getComputedStyle(document.documentElement).getPropertyValue('--interface').trim();
    c.clearRect(0, 0, tela.width, tela.height);
    c.strokeStyle = c.fillStyle = c.shadowColor = cor;
    c.shadowBlur = 10;
    c.lineWidth = 2;
    for (const p of maos) {
      const xy = (i) => [(1 - p[i].x) * tela.width, p[i].y * tela.height];
      for (const linha of DEDOS) {
        c.beginPath();
        linha.forEach((i, k) => c[k ? 'lineTo' : 'moveTo'](...xy(i)));
        c.stroke();
      }
      p.forEach((_, i) => {
        c.beginPath();
        c.arc(...xy(i), i === 4 || i === 8 ? 5 : 2.5, 0, 7);
        c.fill();
      });
    }
  }

  function carregar(src) {
    return new Promise((ok, erro) => {
      if (window.Hands) return ok();
      const s = document.createElement('script');
      s.src = src;
      s.crossOrigin = 'anonymous';
      s.onload = ok;
      s.onerror = () => erro(new Error('rede'));
      document.head.append(s);
    });
  }

  async function ligar() {
    const nucleo = window.JV3D?.holo;
    const painel = criarPainel();
    const aviso = painel.querySelector('[role=status] b');
    const eu = (sessao = { painel, ativo: true });
    botao.setAttribute('aria-pressed', 'true');
    try {
      if (!nucleo) throw Object.assign(new Error('sem 3D'), { name: 'Sem3D' });
      if (!navigator.mediaDevices?.getUserMedia)
        throw Object.assign(new Error('sem câmera'), { name: 'NotFoundError' });
      eu.fluxo = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
      if (!eu.ativo) return encerrar(eu);
      const video = document.createElement('video');
      Object.assign(video, { muted: true, playsInline: true, srcObject: eu.fluxo });
      await video.play();
      await carregar(BASE + 'hands.js');
      const hands = (eu.hands = new window.Hands({ locateFile: (f) => BASE + f }));
      hands.setOptions({ maxNumHands: 2, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5 });
      const interpretar = criarInterprete(nucleo);
      const tela = painel.querySelector('canvas');
      hands.onResults(({ multiHandLandmarks: maos = [] }) => {
        if (!eu.ativo) return;
        desenhar(tela, maos);
        const texto = interpretar(maos);
        if (aviso.textContent !== texto) aviso.textContent = texto;
      });
      while (eu.ativo) {
        const inicio = performance.now();
        if (!document.hidden) await hands.send({ image: video });
        await new Promise((r) => setTimeout(r, Math.max(8, 45 - (performance.now() - inicio))));
      }
    } catch (e) {
      if (!eu.ativo) return;
      console.warn('Gestos:', e);
      encerrar(eu);
      painel.querySelector('.gh span').textContent = 'Câmera desligada';
      aviso.textContent =
        e.name === 'NotAllowedError'
          ? 'A câmera não foi liberada aqui. Libere no navegador ou use o mouse.'
          : e.name === 'NotFoundError'
            ? 'Nenhuma câmera encontrada. Use o mouse para girar e a rolagem para abrir.'
            : e.name === 'Sem3D'
              ? 'O 3D não abriu neste aparelho.'
              : 'Não consegui carregar o reconhecimento de mãos. Confira a internet.';
    }
  }

  function encerrar(s) {
    s.ativo = false;
    s.fluxo?.getTracks().forEach((t) => t.stop());
    s.hands?.close?.();
  }

  function desligar() {
    if (!sessao) return;
    encerrar(sessao);
    sessao.painel.remove();
    sessao = null;
    botao.setAttribute('aria-pressed', 'false');
  }

  botao.onclick = () => (sessao ? desligar() : ligar());
  addEventListener('pagehide', desligar);
  window.JVgestos = { classificar, criarInterprete };
})();
