<div align="center">

# J.A.R.V.I.S.

**Seu próprio painel de comando com IA, em português, grátis e no navegador.**

![O núcleo do J.A.R.V.I.S. se desmonta em camadas, gira e se remonta](imagens/jarvis.gif)

**Desmonte o holograma com as mãos, no ar, pela webcam.**

Conversa por voz · Mapa neural 3D · Seus projetos em uma tela · Sem instalar nada · Sem plano pago

### [▶ Teste agora, sem baixar](https://alefleite06.github.io/jarvis-painel-ia/?demo)

[Ligar a IA grátis](#ligue-a-ia-de-graça) · [Baixar](#teste-em-1-minuto) · [Usar no Claude](#use-dentro-do-claude-opcional) · [Contribuir](CONTRIBUTING.md)

</div>

## Por que usar

Projetos espalhados em conversas, listas e abas viram bagunça. O J.A.R.V.I.S. junta tudo em uma tela: o que está andando, o que travou e o que **espera por você**.

- **Você escolhe a IA.** Gemini, Groq, OpenRouter, uma IA rodando no seu computador ou o Claude.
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

Precisa de internet para carregar o 3D e as fontes. Seus dados ficam só no seu navegador: em **Configurar** dá para baixar uma cópia e restaurar em outro aparelho.

## Ligue a IA, de graça

O painel funciona sem IA. Para conversar com ele, clique em **🧠 Ligar a IA grátis** e escolha:

| Opção | O que precisa | Bom para |
|---|---|---|
| **OpenRouter** | Entrar com uma conta grátis, sem copiar chave | Começar rápido |
| **Google Gemini** | Criar uma chave em [aistudio.google.com](https://aistudio.google.com/apikey) | Quem já tem conta Google |
| **Groq** | Criar uma chave em [console.groq.com](https://console.groq.com/keys) | Respostas rápidas |
| **Ollama** | Instalar no computador (8 GB de memória ou mais) | Privacidade: a conversa não sai da máquina |
| **Outra** | Endereço e chave de um serviço compatível com a API da OpenAI | Quem já usa um |

![Painel Ligar a IA, com as opções grátis](imagens/ligar-ia.jpg)

- Os planos grátis têm limite de uso, definido por cada serviço. Se acabar, espere ou troque de IA.
- O Ollama depende da sua máquina: sem placa de vídeo ele pode ficar bem lento, e modelos pequenos erram mais.
- O Ollama não funciona com o arquivo aberto por dois cliques. Use o [site](https://alefleite06.github.io/jarvis-painel-ia/) ou rode `python3 -m http.server` na pasta e abra `http://localhost:8000`.

## Use dentro do Claude (opcional)

Quem tem conta no [Claude](https://claude.ai) e pode publicar artefatos ganha extras: voz mais natural, dados salvos na conta, rotina diária automática e leitura do Drive, Notion e Gmail. A conversa usa o limite do seu próprio plano.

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
- Fora do Claude, projetos e memória ficam no seu navegador. No Claude, ficam no banco do seu artefato.
- Ao conversar, a sua mensagem e um resumo dos projetos vão para a IA que você escolheu. Alguns planos grátis usam as mensagens para melhorar o serviço: não mande nada confidencial. Com o Ollama, nada disso sai do computador.
- A chave da IA fica só no seu navegador, não entra na cópia de segurança e só é enviada ao próprio serviço. Em computador compartilhado, desmarque **Lembrar neste aparelho**.
- O botão **Mic** usa o reconhecimento de voz do navegador, que pode enviar o áudio ao fabricante dele.
- A página carrega Three.js, GSAP, MediaPipe Hands (só com os gestos ligados) e fontes de serviços públicos (jsDelivr, cdnjs e Google Fonts).
- Nunca guarde senhas no painel. No Claude, mantenha o artefato **privado**.

## Deixe com a sua cara

- **Cores:** escolha em **Configurar**, ou crie um tema em `const TEMAS`, em `js/app.js`.
- **Personalidade:** o texto em `const SYS`, em `js/app.js`.
- **Trilha sonora:** ponha `ambient.mp3`, `work.mp3` e `boot-music.mp3` na pasta e mude `TRILHAS` para `true`.

## Como é feito

HTML, CSS e JavaScript puros, sem build e sem dependências para instalar.

| Arquivo | O que faz |
|---|---|
| `js/app.js` | Painéis, conversa, ferramentas da IA e banco |
| `js/ia.js` | Ligação com OpenRouter, Gemini, Groq, Ollama e compatíveis |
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

A free, sci-fi style AI command center that runs in your browser: chat and voice, webcam hand-gesture control of a 3D hologram, project memory, approvals, automations timeline and a 3D neural map.

- **[Try the live demo](https://alefleite06.github.io/jarvis-painel-ia/?demo)**, no install and no build step.
- **Bring any AI:** OpenRouter (sign in), a free Gemini or Groq key, a local model with Ollama, any OpenAI-compatible API, or Claude.
- **Your data stays in your browser.** Chat messages go only to the AI you pick.

The interface is in Portuguese for now. Translations are welcome.

---

<div align="center">

**Gostou? Deixe uma ⭐ para mais gente encontrar o projeto.**

</div>
