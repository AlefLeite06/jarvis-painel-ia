"""Testes no navegador. Precisa de internet, do Playwright e do Google Chrome.

pip install playwright
python3 testes/testar.py
"""
import base64
import functools
import hashlib
import http.server
import json
import pathlib
import threading
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright

RAIZ = str(pathlib.Path(__file__).resolve().parent.parent)
MAOS = """() => {
  const nucleo = { alvo: 0, giros: 0, girar() { this.giros++ }, desmontar(v) { this.alvo = Math.max(0, Math.min(1, v)) } };
  const mao = (cx, tipo) => {
    const p = Array.from({ length: 21 }, () => ({ x: cx, y: 0.5 }));
    p[0] = { x: cx, y: 0.7 };
    [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([ponta, meio], i) => {
      const x = cx + (i - 1.5) * 0.03;
      p[meio] = { x, y: 0.46 };
      p[ponta] = { x, y: tipo === 'punho' ? 0.59 : 0.35 };
    });
    p[4] = tipo === 'pinca' ? { x: p[8].x + 0.02, y: 0.36 } : { x: cx - 0.15, y: 0.52 };
    return p;
  };
  const ler = JVgestos.criarInterprete(nucleo), r = {};
  r.tipos = ['punho', 'pinca', 'aberta'].map((t) => JVgestos.classificar(mao(0.5, t))).join();
  ler([mao(0.5, 'pinca')]); ler([mao(0.4, 'pinca')]); r.giros = nucleo.giros;
  ler([mao(0.45, 'pinca'), mao(0.55, 'pinca')]); ler([mao(0.25, 'pinca'), mao(0.75, 'pinca')]); r.abriu = nucleo.alvo > 0.8;
  for (let i = 0; i < 12; i++) ler([mao(0.5, 'aberta')]); r.soltarNaoMexe = nucleo.alvo > 0.8 && nucleo.alvo < 1;
  for (let i = 0; i < 5; i++) ler([mao(0.5, 'punho')]); r.fechou = nucleo.alvo === 0;
  for (let i = 0; i < 8; i++) ler([mao(0.5, 'aberta')]); r.maoAbre = nucleo.alvo === 1;
  return r;
}"""


class Servidor(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Servidor, directory=RAIZ))
threading.Thread(target=servidor.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{servidor.server_port}/index.html"
erros = []


def abrir(navegador, endereco):
    pagina = navegador.new_context(viewport={"width": 1440, "height": 860}).new_page()
    pagina.on("pageerror", lambda e: erros.append(str(e)))
    pagina.goto(endereco)
    pagina.wait_for_timeout(1500)
    pular(pagina)
    return pagina


def pular(pagina):
    pagina.evaluate("document.getElementById('boot-skip')?.click()")
    pagina.wait_for_timeout(1500)


def sse(*deltas):
    linhas = [json.dumps({"choices": [{"delta": d}]}) for d in deltas]
    return "".join(f"data: {linha}\n\n" for linha in linhas) + "data: [DONE]\n\n"


def testar_abertura(navegador):
    """Pular a abertura antes de ela começar não pode dar erro."""
    p = abrir(navegador, URL)
    p.add_init_script(
        "addEventListener('DOMContentLoaded', () => { const s = document.getElementById('boot-skip');"
        " s && (s.click(), document.getElementById('boot').remove()) })"
    )
    p.reload()
    p.wait_for_timeout(2500)
    p.context.close()


def testar_ia(navegador):
    """Imita os serviços de IA para conferir conversa, ferramentas, erros, entrada e cópia de segurança."""
    p = abrir(navegador, URL)
    pedidos = []
    livre = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"}
    chamada = {"id": "x1", "type": "function", "extra_content": {"google": {"thought_signature": "abc"}}}

    def servico(rota):
        pedido = rota.request
        if pedido.method == "OPTIONS":
            return rota.fulfill(status=204, headers=livre)
        if pedido.headers.get("authorization") == "Bearer errada":
            return rota.fulfill(status=400, headers=livre, json=[{"error": {"message": "API key not valid"}}])
        if pedido.url.endswith("/models"):
            return rota.fulfill(headers=livre, json={"data": [{"id": "models/gemini-3.8-flash"}, {"id": "models/gemini-embedding"}]})
        corpo = json.loads(pedido.post_data)
        pedidos.append(corpo)
        fala = corpo["messages"][-1]
        if fala["role"] == "tool":
            return rota.fulfill(headers=livre, body=sse({"content": "Guardei "}, {"content": "a decisão."}))
        if "estoura" in fala["content"]:
            return rota.fulfill(status=429, headers=livre, json={"error": {"message": "quota"}})
        if "[Pedido]" not in fala["content"]:  # é o briefing, não a conversa
            resposta = {"titulo": "Bom dia", "texto": "Tudo certo.", "prioridades": ["Loja"], "alertas": []}
            return rota.fulfill(headers=livre, body=sse({"content": "```json\n" + json.dumps(resposta) + "\n```"}))
        args = json.dumps({"tipo": "decisao", "projeto": "geral", "texto": "Lançar em março"})
        return rota.fulfill(
            headers=livre,
            body=sse(
                {"tool_calls": [{**chamada, "function": {"name": "registrar", "arguments": args[:20]}}]},
                {"tool_calls": [{"function": {"arguments": args[20:]}}]},
            ),
        )

    p.context.route("https://generativelanguage.googleapis.com/**", servico)
    p.evaluate("document.getElementById('s-close').click()")
    p.fill("#cfg-p", "Loja")
    p.evaluate("document.getElementById('cfg').requestSubmit()")
    p.wait_for_timeout(800)

    p.click("#b-ia")
    p.fill("#ia-chave", "errada")
    p.click("#ia-form button[type=submit]")
    p.wait_for_function("document.getElementById('ia-msg').textContent.includes('não foi aceita')")
    p.fill("#ia-chave", "certa")
    p.click("#ia-form button[type=submit]")
    p.wait_for_selector("#ia-modelo")
    p.wait_for_timeout(300)
    assert p.locator("#ia-modelo option").all_inner_texts() == ["gemini-3.8-flash"], "só modelos de conversa"
    p.click("#s-close")

    def perguntar(texto):
        p.fill("#c-in", texto)
        p.evaluate("document.getElementById('c-form').requestSubmit()")
        p.wait_for_timeout(300)
        p.wait_for_function("document.getElementById('c-send').textContent === 'Enviar'")
        p.wait_for_timeout(1500)
        return p.locator("#msgs .a").last.inner_text()

    assert "Guardei a decisão." in perguntar("vou lançar em março")
    guardado = p.evaluate("JSON.parse(localStorage.getItem('jarvis-local'))")
    assert [d["texto"] for d in guardado["decisoes"].values()] == ["Lançar em março"], "a ferramenta deve gravar"
    assert pedidos[0]["messages"][0]["role"] == "system"
    assert pedidos[1]["messages"][-2]["tool_calls"][0]["extra_content"], "campos extras devem voltar ao serviço"
    assert "limite grátis" in perguntar("estoura")

    p.click("#b-gerar")
    p.wait_for_function("document.getElementById('b-text').textContent === 'Tudo certo.'")
    assert p.locator("#b-gerar").is_hidden(), "um briefing por dia basta"

    p.evaluate("document.querySelector('[data-open=cfg]').click()")
    with p.expect_download() as baixado:
        p.click("#bk-baixar")
    copia = pathlib.Path(baixado.value.path()).read_text(encoding="utf-8")
    assert "Lançar em março" in copia and "certa" not in copia, "a cópia leva os dados e nunca a chave"

    p.context.close()
    p2 = abrir(navegador, URL)
    p2.evaluate("document.querySelector('[data-open=cfg]').click()")
    p2.set_input_files("#bk-arq", files=[{"name": "c.json", "mimeType": "application/json", "buffer": copia.encode()}])
    p2.wait_for_function("document.getElementById('proj-list').textContent.includes('Loja')")

    # Entrada com o OpenRouter: vai com o desafio e só aceita a volta que tem a mesma marca.
    ida = {}
    p2.context.route("https://openrouter.ai/auth?**", lambda r: (ida.update(url=r.request.url), r.fulfill(body="ok")))
    trocas = []

    def openrouter(rota):
        if rota.request.method == "OPTIONS":
            return rota.fulfill(status=204, headers=livre)
        if rota.request.url.endswith("/auth/keys"):
            trocas.append(json.loads(rota.request.post_data))
            return rota.fulfill(headers=livre, json={"key": "sk-teste"})
        return rota.fulfill(headers=livre, json={"data": [{"id": "openrouter/free"}, {"id": "pago/modelo"}]})

    p2.context.route("https://openrouter.ai/api/**", openrouter)
    p2.click("#b-ia")
    p2.click("#ia-or")
    p2.wait_for_url("https://openrouter.ai/auth**")
    partes = parse_qs(urlparse(ida["url"]).query)
    assert partes["code_challenge_method"] == ["S256"]
    volta = partes["callback_url"][0]
    p2.goto(volta + "&code=abc")
    p2.wait_for_function("document.getElementById('b-ia').textContent.includes('OpenRouter')")
    desafio = base64.urlsafe_b64encode(hashlib.sha256(trocas[0]["code_verifier"].encode()).digest()).decode().rstrip("=")
    assert trocas[0]["code"] == "abc" and [desafio] == partes["code_challenge"]
    assert "code=" not in p2.url, "o código não pode ficar no endereço"
    p2.goto(URL + "?entrada=falsa&code=roubado")
    p2.wait_for_timeout(800)
    assert len(trocas) == 1, "volta que não começou aqui deve ser ignorada"


with sync_playwright() as pw:
    navegador = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])

    p = abrir(navegador, URL)
    assert p.locator("#s-title").inner_text().lower() == "configurar", "a primeira visita deve abrir a configuração"
    p.fill("#cfg-n", "Bia")
    p.fill("#cfg-p", "Loja\n<b>x</b>")
    p.evaluate("document.getElementById('cfg').requestSubmit()")
    p.wait_for_timeout(1500)
    p.reload()
    pular(p)
    assert "Bia" in p.locator("#b-title").inner_text(), "o nome deve continuar salvo"
    assert p.locator("#proj-list .it").count() == 2, "os projetos devem continuar salvos"
    assert p.locator("#proj-list b b").count() == 0, "texto da pessoa não pode virar HTML"

    p = abrir(navegador, URL + "?demo")
    p.wait_for_function("window.JV3D?.ok", timeout=60000)
    assert p.evaluate(MAOS) == {"tipos": "punho,pinca,aberta", "giros": 1, "abriu": True, "soltarNaoMexe": True, "fechou": True, "maoAbre": True}
    p.click("#b-holo")
    p.wait_for_selector("#holo.on", timeout=30000)
    assert p.locator("#holo button").count() == 6, "o holograma deve mostrar seis camadas"

    testar_abertura(navegador)
    testar_ia(navegador)
    assert not erros, erros
    navegador.close()
print("Tudo certo.")
