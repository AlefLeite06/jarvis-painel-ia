/*
 * Cérebros: liga o J.A.R.V.I.S. a uma IA quando ele roda fora do Claude.
 *
 * Todas as opções viram a mesma função: conversar(mensagens, { tools, onText, signal }) → { text }.
 * É o mesmo formato que o Claude oferece à página, então o resto do app não sabe qual IA está respondendo.
 *
 * A chave fica só neste navegador e vai direto para o serviço escolhido. Não há servidor no meio.
 */
(() => {
  const CEREBROS = {
    openrouter: {
      nome: 'OpenRouter',
      url: 'https://openrouter.ai/api/v1',
      modelo: 'openrouter/free',
      ok: (id) => id === 'openrouter/free' || id.endsWith(':free'),
    },
    gemini: {
      nome: 'Google Gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      modelo: 'gemini-3.8-flash',
      chaveEm: 'https://aistudio.google.com/apikey',
      ok: (id) => /gemini.*flash|gemini-4-hydrogen/.test(id) && !/image|tts|live|audio|embed/.test(id),
    },
    groq: {
      nome: 'Groq',
      url: 'https://api.groq.com/openai/v1',
      modelo: 'openai/gpt-oss-120b',
      chaveEm: 'https://console.groq.com/keys',
      ok: (id) => /gpt-oss-\d|qwen/.test(id),
    },
    ollama: { nome: 'Ollama', url: 'http://localhost:11434', modelo: 'qwen3.5:4b', local: true, ok: () => true },
    outro: { nome: 'Outra IA', url: '', modelo: '', ok: () => true },
  };
  const GUARDA = 'jarvis-ia';
  const LIMITE_DE_RODADAS = 6;
  const ESSENCIAIS = new Set([
    'registrar',
    'atualizar_no',
    'criar_pendencia',
    'delegar_tarefa',
    'lancar_caixa',
    'controlar_interface',
    'buscar_memoria',
  ]);
  const falha = (code, message) => Object.assign(new Error(message), { code });

  /* ---------- configuração ---------- */
  function ler() {
    for (const onde of [sessionStorage, localStorage]) {
      try {
        const c = JSON.parse(onde.getItem(GUARDA));
        if (c && CEREBROS[c.tipo]) return c;
      } catch (e) {}
    }
    return null;
  }
  function guardar(c) {
    try {
      sessionStorage.removeItem(GUARDA);
      localStorage.removeItem(GUARDA);
      if (c) (c.lembrar ? localStorage : sessionStorage).setItem(GUARDA, JSON.stringify(c));
    } catch (e) {}
  }

  /* ---------- rede ---------- */
  async function pedir(c, caminho, corpo, signal) {
    let r;
    try {
      r = await fetch(c.url.replace(/\/+$/, '') + caminho, {
        method: corpo ? 'POST' : 'GET',
        headers: {
          ...(corpo ? { 'Content-Type': 'application/json' } : {}),
          ...(c.chave ? { Authorization: 'Bearer ' + c.chave } : {}),
        },
        body: corpo && JSON.stringify(corpo),
        signal,
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw falha(
        'rede',
        c.tipo === 'ollama'
          ? 'Não encontrei o Ollama. Veja se ele está aberto e se este site foi liberado, em Ligar a IA.'
          : 'Não consegui falar com ' + CEREBROS[c.tipo].nome + '. Confira a internet e o endereço.',
      );
    }
    if (r.ok) return r;
    let detalhe = '';
    try {
      const j = await r.json();
      const e = Array.isArray(j) ? j[0]?.error : j.error;
      detalhe = String(e?.message || e || j.message || '').slice(0, 220);
    } catch (e) {}
    if (r.status === 429)
      throw falha('rate_limited', 'O limite grátis acabou por agora. Espere um pouco ou troque de modelo.');
    if (r.status === 401 || r.status === 403 || /api key/i.test(detalhe))
      throw falha(
        'chave',
        c.tipo === 'ollama'
          ? 'O Ollama está aberto, mas ainda não liberou este site.'
          : 'A chave não foi aceita. Confira e cole de novo.',
      );
    if (r.status === 404 && c.tipo === 'ollama')
      throw falha('modelo', 'O modelo ' + c.modelo + ' não está baixado no Ollama.');
    throw falha('http_' + r.status, 'A IA respondeu com erro ' + r.status + (detalhe ? ': ' + detalhe : '.'));
  }

  async function modelos(c) {
    if (c.tipo === 'ollama') return ((await (await pedir(c, '/api/tags')).json()).models || []).map((m) => m.name);
    // O catálogo do OpenRouter é aberto, então a chave precisa ser conferida à parte.
    if (c.tipo === 'openrouter') await pedir(c, '/key');
    const lista = ((await (await pedir(c, '/models')).json()).data || []).map((m) => m.id.replace(/^models\//, ''));
    return lista.filter(CEREBROS[c.tipo].ok).sort();
  }

  /* Lê a resposta aos pedaços, linha por linha (SSE nos serviços, NDJSON no Ollama). */
  async function* linhas(r) {
    const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = '';
    for (;;) {
      const { value, done } = await leitor.read();
      const partes = (resto + (value || '')).split('\n');
      resto = done ? '' : partes.pop();
      for (const p of partes) {
        const t = p.replace(/^data:\s*/, '').trim();
        if (!t || t === '[DONE]' || t[0] !== '{') continue;
        try {
          yield JSON.parse(t);
        } catch (e) {}
      }
      if (done) return;
    }
  }

  /* ---------- conversa ---------- */
  const semPensamento = (t) => t.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart();
  const ferramenta = (t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.inputSchema || { type: 'object', properties: {} },
    },
  });

  async function rodadaOllama(c, mensagens, tools, aoFalar, signal) {
    const r = await pedir(
      c,
      '/api/chat',
      {
        model: c.modelo,
        messages: mensagens,
        tools,
        stream: true,
        think: false,
        keep_alive: '30m',
        options: { num_ctx: 8192 },
      },
      signal,
    );
    let texto = '';
    const chamadas = [];
    for await (const p of linhas(r)) {
      if (p.error) throw falha('ollama', String(p.error).slice(0, 220));
      if (p.message?.content) aoFalar((texto += p.message.content));
      for (const x of p.message?.tool_calls || [])
        chamadas.push({ id: '', nome: x.function.name, args: x.function.arguments || {} });
    }
    const minha = { role: 'assistant', content: texto };
    if (chamadas.length) minha.tool_calls = chamadas.map((x) => ({ function: { name: x.nome, arguments: x.args } }));
    return {
      texto,
      chamadas,
      minha,
      resultado: (x, conteudo) => ({ role: 'tool', tool_name: x.nome, content: conteudo }),
    };
  }

  async function rodadaAberta(c, mensagens, tools, aoFalar, signal) {
    const corpo = { model: c.modelo, messages: mensagens, stream: true };
    if (tools.length) corpo.tools = tools;
    const r = await pedir(c, '/chat/completions', corpo, signal);
    let texto = '';
    const cru = [];
    for await (const p of linhas(r)) {
      if (p.error) throw falha('ia', String(p.error.message || p.error).slice(0, 220));
      const d = p.choices?.[0]?.delta;
      if (d?.content) aoFalar((texto += d.content));
      for (const x of d?.tool_calls || []) {
        // Alguns serviços não mandam o índice: um id novo significa chamada nova.
        const i = x.index ?? (x.id ? cru.length : Math.max(0, cru.length - 1));
        const alvo = (cru[i] ||= { type: 'function', function: { name: '', arguments: '' } });
        const { function: f, index, ...extra } = x;
        Object.assign(alvo, extra); // o Gemini exige receber de volta os campos extras
        if (f?.name) alvo.function.name = f.name;
        if (f?.arguments) alvo.function.arguments += f.arguments;
      }
    }
    const pedidos = cru.filter(Boolean);
    pedidos.forEach((x, i) => (x.id ||= 'chamada_' + Date.now().toString(36) + i));
    const chamadas = pedidos.map((x) => {
      let args = {};
      try {
        args = JSON.parse(x.function.arguments || '{}');
      } catch (e) {
        args = null;
      }
      return { id: x.id, nome: x.function.name, args };
    });
    const minha = { role: 'assistant', content: texto };
    if (pedidos.length) minha.tool_calls = pedidos;
    return {
      texto,
      chamadas,
      minha,
      resultado: (x, conteudo) => ({ role: 'tool', tool_call_id: x.id, content: conteudo }),
    };
  }

  function criar(c) {
    const rodada = c.tipo === 'ollama' ? rodadaOllama : rodadaAberta;
    return async (entrada, { tools = [], onText, signal } = {}) => {
      const mensagens = (typeof entrada === 'string' ? [{ role: 'user', content: entrada }] : entrada).map((m) => ({
        ...m,
      }));
      // IA no próprio computador: só as ferramentas essenciais, para ler menos texto e responder antes.
      if (c.tipo === 'ollama') tools = tools.filter((t) => ESSENCIAIS.has(t.name));
      const lista = tools.map(ferramenta);
      let dito = '';
      for (let i = 0; i < LIMITE_DE_RODADAS; i++) {
        const antes = dito;
        const junta = (t) => [antes, semPensamento(t)].filter(Boolean).join('\n\n');
        // Na última volta vai sem ferramentas, para ele ter de responder.
        const r = await rodada(
          c,
          mensagens,
          i < LIMITE_DE_RODADAS - 1 ? lista : [],
          (t) => onText?.({ text: junta(t) }),
          signal,
        );
        dito = junta(r.texto);
        if (!r.chamadas.length) break;
        mensagens.push(r.minha);
        for (const x of r.chamadas) {
          const t = tools.find((f) => f.name === x.nome);
          let saida;
          try {
            if (!t) throw new Error('ferramenta desconhecida');
            if (!x.args) throw new Error('argumentos inválidos: mande um JSON completo');
            saida = await t.execute(x.args);
          } catch (e) {
            saida = { erro: String(e?.message || e) };
          }
          mensagens.push(r.resultado(x, typeof saida === 'string' ? saida : JSON.stringify(saida ?? { ok: true })));
        }
      }
      return { text: dito || 'Feito.', truncated: false };
    };
  }

  /* ---------- entrar com o OpenRouter (OAuth PKCE): sem copiar chave ---------- */
  const b64 = (bytes) =>
    btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  const podeEntrar = () => /^https?:$/.test(location.protocol) && !!window.crypto?.subtle;
  async function entrarOpenRouter(lembrar) {
    const segredo = b64(crypto.getRandomValues(new Uint8Array(48)));
    const marca = b64(crypto.getRandomValues(new Uint8Array(12)));
    const desafio = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segredo))));
    sessionStorage.setItem('jarvis-entrada', JSON.stringify({ segredo, marca, lembrar }));
    const volta = new URL(location.href);
    volta.hash = '';
    volta.searchParams.set('entrada', marca);
    location.href =
      'https://openrouter.ai/auth?callback_url=' +
      encodeURIComponent(volta.href) +
      '&code_challenge=' +
      desafio +
      '&code_challenge_method=S256';
  }
  async function voltarDoOpenRouter() {
    const u = new URL(location.href);
    const code = u.searchParams.get('code');
    const marca = u.searchParams.get('entrada');
    if (!marca) return null;
    const limpo = u.search
      .slice(1)
      .split('&')
      .filter((p) => p && !/^(code|entrada)=/.test(p))
      .join('&');
    history.replaceState(null, '', u.pathname + (limpo ? '?' + limpo.replace(/^demo=$/, 'demo') : ''));
    let ida = null;
    try {
      ida = JSON.parse(sessionStorage.getItem('jarvis-entrada'));
      sessionStorage.removeItem('jarvis-entrada');
    } catch (e) {}
    if (!code || !ida || ida.marca !== marca) return null;
    const base = {
      tipo: 'openrouter',
      url: CEREBROS.openrouter.url,
      modelo: CEREBROS.openrouter.modelo,
      lembrar: ida.lembrar,
    };
    const r = await pedir(base, '/auth/keys', { code, code_verifier: ida.segredo, code_challenge_method: 'S256' });
    const { key } = await r.json();
    if (!key) throw falha('chave', 'O OpenRouter não devolveu a chave. Tente entrar de novo.');
    const c = { ...base, chave: key };
    guardar(c);
    return c;
  }

  /* ---------- painel "Ligar a IA" ---------- */
  function painel(b, { esc, aoMudar }) {
    const c = ler();
    const origem = location.protocol === 'file:' ? null : location.origin;
    const lembrar = `<label class="lb"><input type="checkbox" id="ia-lembrar" checked> Lembrar neste aparelho (desmarque em computador compartilhado)</label>`;
    if (c) {
      b.innerHTML = `<div class="card"><h3>${esc(CEREBROS[c.tipo].nome)} ligado</h3><p class="meta">${c.tipo === 'ollama' ? 'A conversa não sai do seu computador.' : 'Suas mensagens e o estado dos projetos vão para este serviço.'}</p>
        <label for="ia-modelo">Modelo</label><select id="ia-modelo"><option>${esc(c.modelo)}</option></select>
        <div class="row"><button id="ia-testar">Testar</button><button class="ghost" id="ia-sair">Desligar e apagar a chave</button></div><p class="meta" id="ia-msg" role="status"></p></div>`;
      const msg = b.querySelector('#ia-msg');
      const sel = b.querySelector('#ia-modelo');
      modelos(c)
        .then((l) => {
          if (!l.includes(c.modelo)) l.unshift(c.modelo);
          sel.innerHTML = l.map((m) => `<option${m === c.modelo ? ' selected' : ''}>${esc(m)}</option>`).join('');
        })
        .catch((e) => (msg.textContent = e.message));
      sel.onchange = () => {
        c.modelo = sel.value;
        guardar(c);
        aoMudar(c);
      };
      b.querySelector('#ia-testar').onclick = async () => {
        msg.textContent = c.tipo === 'ollama' ? 'Pensando… a primeira resposta demora mais.' : 'Pensando…';
        try {
          msg.textContent = '✓ ' + (await criar(c)('Responda só com: Sistemas online.')).text.slice(0, 120);
        } catch (e) {
          msg.textContent = e.message;
        }
      };
      b.querySelector('#ia-sair').onclick = () => {
        guardar(null);
        aoMudar(null);
        painel(b, { esc, aoMudar });
      };
      return;
    }

    b.innerHTML = `<p class="note">Escolha um cérebro. Dá para usar de graça, e você troca quando quiser.</p>
      ${
        podeEntrar()
          ? `<div class="card"><h3>1 clique: OpenRouter</h3><p class="meta">Entre com a sua conta grátis e pronto. Usa modelos abertos sem custo, com limite por dia. Alguns podem usar as mensagens para melhorar o serviço.</p>${lembrar}<div class="row"><button class="pri" id="ia-or">Entrar e ligar</button></div></div>`
          : ''
      }
      <div class="card"><h3>Com uma chave grátis</h3><p class="meta">Google Gemini e Groq têm plano grátis. No grátis do Gemini, o Google pode usar as mensagens para melhorar os produtos dele.</p>
        <form id="ia-form"><label for="ia-tipo">Serviço</label><select id="ia-tipo"><option value="gemini">Google Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option><option value="outro">Outro (compatível com OpenAI)</option></select>
        <p class="meta" id="ia-onde"></p>
        <div id="ia-outro" hidden><label for="ia-url">Endereço da API</label><input id="ia-url" type="url" placeholder="https://…/v1"><label for="ia-nome">Nome do modelo</label><input id="ia-nome"></div>
        <label for="ia-chave">Chave</label><input id="ia-chave" type="password" autocomplete="off" spellcheck="false">
        ${podeEntrar() ? '' : lembrar}
        <div class="row"><button class="pri" type="submit">Conferir e ligar</button></div><p class="meta" id="ia-msg" role="status"></p></form></div>
      <div class="card"><h3>No seu computador: Ollama</h3><p class="meta">Grátis, sem conta e sem limite. A conversa não sai da máquina. Pede pelo menos 8 GB de memória; sem placa de vídeo, é mais lento.</p>
        ${
          origem
            ? `<ol class="passos"><li>Instale: <a href="https://ollama.com/download" target="_blank" rel="noopener">ollama.com/download</a></li>
        <li>Abra o Terminal (no Windows, o PowerShell) e cole:<pre id="ia-cmd"></pre><button type="button" id="ia-copiar">Copiar</button></li>
        <li>Feche o Ollama pelo ícone perto do relógio, abra de novo e clique em Ligar. Se o navegador pedir acesso à rede local, permita.</li></ol>
        <div class="row"><button class="pri" id="ia-ol">Ligar</button></div><p class="meta" id="ia-msg2" role="status"></p>`
            : '<p class="meta">Para usar o Ollama, abra pelo site do projeto ou por um servidor local. O navegador não deixa um arquivo aberto com dois cliques falar com ele.</p>'
        }</div>`;
    const el = (id) => b.querySelector('#' + id);
    const quer = () => el('ia-lembrar')?.checked ?? true;
    const ligar = async (novo, msg, botao) => {
      msg.textContent = 'Conferindo…';
      botao.disabled = true;
      try {
        const l = await modelos(novo);
        if (!novo.modelo || (l.length && !l.includes(novo.modelo))) {
          if (novo.tipo === 'ollama') {
            // Quem baixou "qwen3.5:9b" tem outro tamanho do mesmo modelo: usa o que existe.
            novo.modelo = l.find((m) => m.startsWith('qwen3.5')) || l[0];
          } else if (novo.tipo !== 'outro') novo.modelo = l.filter((m) => !/lite|preview/.test(m)).pop() || l[0];
        }
        if (!novo.modelo || (novo.tipo === 'ollama' && !l.length))
          throw falha('modelo', 'O Ollama está aberto, mas sem nenhum modelo. Rode a linha "ollama pull" do passo 2.');
        guardar(novo);
        aoMudar(novo);
        painel(b, { esc, aoMudar });
      } catch (e) {
        msg.textContent = e.message;
        botao.disabled = false;
      }
    };
    if (el('ia-or'))
      el('ia-or').onclick = () => {
        el('ia-or').textContent = 'Abrindo…';
        entrarOpenRouter(quer());
      };
    const tipo = el('ia-tipo');
    const mostrar = () => {
      const p = CEREBROS[tipo.value];
      el('ia-outro').hidden = tipo.value !== 'outro';
      const link = p.chaveEm || (tipo.value === 'openrouter' ? 'https://openrouter.ai/settings/keys' : '');
      el('ia-onde').innerHTML = link
        ? `Crie a chave em <a href="${link}" target="_blank" rel="noopener">${link.replace('https://', '')}</a> e cole abaixo.`
        : 'O serviço precisa aceitar chamadas direto do navegador.';
    };
    tipo.onchange = mostrar;
    mostrar();
    el('ia-form').onsubmit = (e) => {
      e.preventDefault();
      const p = CEREBROS[tipo.value];
      const msg = el('ia-msg');
      const url = tipo.value === 'outro' ? el('ia-url').value.trim() : p.url;
      const chave = el('ia-chave').value.trim();
      if (!/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url))
        return void (msg.textContent = 'O endereço precisa começar com https://');
      if (!chave && tipo.value !== 'outro') return void (msg.textContent = 'Cole a chave primeiro.');
      ligar(
        {
          tipo: tipo.value,
          url,
          modelo: tipo.value === 'outro' ? el('ia-nome').value.trim() : p.modelo,
          chave,
          lembrar: quer(),
        },
        msg,
        e.submitter,
      );
    };
    if (origem) {
      const win = /Windows/.test(navigator.userAgent);
      const mac = /Mac/.test(navigator.userAgent);
      const libera = win
        ? `setx OLLAMA_ORIGINS "${origem}"`
        : mac
          ? `launchctl setenv OLLAMA_ORIGINS "${origem}"`
          : `OLLAMA_ORIGINS="${origem}" ollama serve`;
      const cmd =
        win || mac
          ? `ollama pull ${CEREBROS.ollama.modelo}\n${libera}`
          : `ollama pull ${CEREBROS.ollama.modelo}\n# pare o serviço do Ollama e rode:\n${libera}`;
      el('ia-cmd').textContent = cmd;
      el('ia-copiar').onclick = async () => {
        try {
          await navigator.clipboard.writeText(cmd);
          el('ia-copiar').textContent = 'Copiado';
        } catch (e) {
          getSelection().selectAllChildren(el('ia-cmd'));
        }
      };
      el('ia-ol').onclick = () =>
        ligar(
          { tipo: 'ollama', url: CEREBROS.ollama.url, modelo: CEREBROS.ollama.modelo, lembrar: true },
          el('ia-msg2'),
          el('ia-ol'),
        );
    }
  }

  window.JVia = { CEREBROS, ler, guardar, criar, modelos, painel, voltarDoOpenRouter };
})();
