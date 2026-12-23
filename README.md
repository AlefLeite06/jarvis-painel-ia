<div align="center">

# J.A.R.V.I.S.

**Seu próprio painel de comando com IA, em português, rodando dentro do Claude.**

![O núcleo do J.A.R.V.I.S. se desmonta em camadas, gira e se remonta](imagens/jarvis.gif)

**Desmonte o holograma com as mãos, no ar, pela webcam.**

Conversa por voz · Mapa neural 3D · Seus projetos em uma tela · Sem instalar nada

### [▶ Teste agora, sem baixar](https://alefleite06.github.io/jarvis-painel-ia/?demo)

[Baixar](#teste-em-1-minuto) · [Instalar no Claude](#instale-no-seu-claude) · [Contribuir](CONTRIBUTING.md)

</div>

## Por que usar

Projetos espalhados em conversas, listas e abas viram bagunça. O J.A.R.V.I.S. junta tudo em uma tela: o que está andando, o que travou e o que **espera por você**.

- **Holograma de verdade útil.** O núcleo se abre em camadas, e cada uma mostra um dado seu: tarefas, memória, saldo.
- **Controle por gestos (experimental).** Um toque em **✋ Usar as mãos** e pronto: mão aberta abre o holograma, punho fecha, pinça gira.
- **Conversa com memória.** Conte uma decisão e ele guarda, com data e motivo.
- **Briefing do dia.** Uma frase com o que mais importa, para ler ou ouvir.
- **Você aprova o que é vital.** Ele é instruído a pedir seu sim antes de gastar, publicar ou falar com alguém.
- **Mapa neural 3D.** Cada projeto é um ponto de luz. Clique para ver estado, pendências e atividade.
- **Automações à vista.** Linha do tempo das suas tarefas agendadas, por projeto.
- **Caixa simples.** O que entrou, o que saiu e de onde.
- **Cinco temas de cor.** Ciano, Forja, Âmbar, Esmeralda e Violeta.
- **Modo discreto.** `Ctrl+Alt+F` troca tudo por um painel claro e comum.
- **Funciona no celular.**

| Mapa neural | Holograma no tema Forja |
|---|---|
| ![Mapa neural 3D com projetos ligados como neurônios](imagens/mapa.jpg) | ![Holograma aberto no tema Forja, com etiquetas de dados](imagens/tema-forja.jpg) |

| Modo discreto | Celular |
|---|---|
| ![Modo discreto, com visual claro de sistema de trabalho](imagens/discreto.jpg) | <img src="imagens/celular.jpg" alt="J.A.R.V.I.S. no celular" width="240"> |

*As imagens usam dados fictícios.*

## Comandos

| O que fazer | Mãos (webcam) | Mouse | Teclado |
|---|---|---|---|
| Girar o núcleo | Pinça com uma mão | Arrastar | |
| Abrir o holograma | Mão aberta | Botão **Holograma** ou rolagem | `H` |
| Fechar o holograma | Punho fechado | Botão **Holograma** ou rolagem | `H` |
| Abrir aos poucos | Duas pinças, afastando | Rolagem | |
| Ligar os gestos | | Botão **✋ Usar as mãos** | `G` |
| Falar | | Botão **Mic** | `Espaço` |

Os gestos são experimentais: se falharem com a sua câmera, conte em uma issue. O reconhecimento das mãos roda no seu aparelho. **A imagem da câmera não é enviada nem guardada**, e a tela mostra só o contorno da mão.

## Teste em 1 minuto

**No navegador:** [abra a demonstração](https://alefleite06.github.io/jarvis-painel-ia/?demo) ou [comece com os seus projetos](https://alefleite06.github.io/jarvis-painel-ia/).

**No seu computador:**

1. Clique em **Code > Download ZIP** e extraia.
2. Abra `index.html` no Chrome ou no Edge.
3. Clique em **Ver com dados de exemplo**, ou cadastre seus projetos.

Precisa de internet para carregar o 3D e as fontes. Nesse modo, os dados ficam só no seu navegador, e a **conversa com a IA fica desligada**.

## Instale no seu Claude

É aqui que ele ganha voz e cérebro. Você precisa de uma conta no [Claude](https://claude.ai) que possa publicar artefatos. A conversa usa o limite do seu próprio plano.

1. Baixe o ZIP e extraia.
2. Em uma conversa nova, anexe o ZIP.
3. Cole este pedido:

```text
Publique este projeto como um artefato novo e privado, chamado J.A.R.V.I.S.
Use index.html, rede.html e as pastas js e css, com os mesmos caminhos e sem mudar o código.
Declare as capacidades db, sample, tts, dictation e camera.
No db, só eu posso ler e escrever: regra na raiz com read "admin" e write "owner".
Depois me diga se deu tudo certo.
```

4. Abra o artefato, diga seu nome e escreva seus projetos.

**Quer mais?**
- **Rotina diária**, que escreve o briefing e resolve as tarefas da fila: [docs/ROTINA.md](docs/ROTINA.md).
- **Memória em todas as conversas**, com uma skill pronta: [skill/SKILL.md](skill/SKILL.md).
- **Drive, Notion e Gmail**: conecte-os no Claude e peça para declarar também a capacidade `mcp`, só com as ferramentas de leitura citadas em `docs/ROTINA.md`.

## Seus dados

- Este repositório não tem servidor, cadastro nem rastreamento.
- No modo local, tudo fica no seu navegador. No Claude, fica no banco do seu artefato.
- A página carrega Three.js, GSAP, MediaPipe Hands (só com os gestos ligados) e fontes de serviços públicos (jsDelivr, cdnjs e Google Fonts).
- Mantenha o artefato **privado** e nunca guarde senhas nele.

## Deixe com a sua cara

- **Cores:** escolha em **Configurar**, ou crie um tema em `const TEMAS`, em `js/app.js`.
- **Personalidade:** o texto em `const SYS`, em `js/app.js`.
- **Trilha sonora:** ponha `ambient.mp3`, `work.mp3` e `boot-music.mp3` na pasta e mude `TRILHAS` para `true`.

## Como é feito

HTML, CSS e JavaScript puros, sem build e sem dependências para instalar.

| Arquivo | O que faz |
|---|---|
| `js/app.js` | Painéis, conversa, ferramentas da IA e banco |
| `js/nucleo3d.js` | Núcleo em Three.js com shaders próprios e o holograma |
| `js/gestos.js` | Leitura das mãos e tradução em comandos |
| `rede.html` | Mapa neural 3D |
| `testes/testar.py` | Testes no navegador |

## Créditos

- O anel de reserva, as partículas, os efeitos de tela e o texto que decodifica foram adaptados de [adewaskar/jarvis](https://github.com/adewaskar/jarvis) (MIT, © 2026 Aditya Dewaskar).
- Feito por [Alef Leite](https://github.com/AlefLeite06) com ajuda do Claude.
- Usa [Three.js](https://threejs.org), [GSAP](https://gsap.com) e [MediaPipe Hands](https://github.com/google-ai-edge/mediapipe).

Projeto de fã, sem vínculo com a Marvel, a Disney ou a Anthropic. Código sob a licença [MIT](LICENSE).

## English

A Portuguese-language, sci-fi style AI command center that runs as a private Claude artifact: chat and voice, webcam hand-gesture control of a 3D hologram, project memory, approvals, automations timeline and a 3D neural map. Open `index.html` to try it with sample data.

---

<div align="center">

**Gostou? Deixe uma ⭐ para mais gente encontrar o projeto.**

</div>
