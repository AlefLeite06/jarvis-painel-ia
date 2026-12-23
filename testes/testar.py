"""Testes no navegador. Precisa de internet, do Playwright e do Google Chrome.

pip install playwright
python3 testes/testar.py
"""
import functools
import http.server
import pathlib
import threading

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

    assert not erros, erros
    navegador.close()
print("Tudo certo.")
