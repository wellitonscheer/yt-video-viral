# YT Video Viral

[English](README.md) | Português

Veja quais canais pequenos têm um vídeo popular e acompanhe enquanto eles ainda são pequenos.

Por exemplo, um canal tinha 765 inscritos e um vídeo com 188 mil visualizações. Junto da thumb, o YouTube mostra os 188 mil, mas não os 765, então o vídeo parece igual aos outros. Com o YT Video Viral, uma extensão de navegador grátis, a thumb também mostra 246x, porque o vídeo tem 246 vezes mais visualizações do que o canal tem inscritos.

[**Instalar na Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim)

![Demonstração: a página inicial do YouTube rola, volta até um vídeo, e 246x aparece na thumb dele (188 mil visualizações num canal de 765 inscritos)](docs/demo.gif)

[Vídeo de demonstração (28 s) no YouTube](https://youtu.be/SYdtLswPCwk)

[Site do projeto](https://wellitonscheer.github.io/yt-video-viral/pt-BR), com uma demonstração em que você liga e desliga a extensão

## O que faz

Enquanto você navega no YouTube, um número aparece nas thumbs dos vídeos que têm mais visualizações do que o canal tem inscritos. Ele aparece em canais grandes também e não diz se o vídeo é bom.

Se você cria vídeos, também dá para abrir a aba Vídeos de um canal, ou pesquisar o seu tema, e ver quais vídeos tiveram mais visualizações do que o canal tem inscritos.

O número é amarelo a partir de 1x, laranja a partir de 2x e vermelho a partir de 5x. Ele é arredondado e segue o idioma do YouTube: `3,2x` em português, `3.2x` em inglês.

## Instalação

### Opção 1: Chrome Web Store (recomendado)

[**YT Video Viral na Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim): instala e atualiza sozinha.

### Opção 2: Sideload via GitHub Release

1. Baixar o `.zip` da última release: [Releases](../../releases).
2. Descompactar para uma pasta de sua preferência.
3. Abrir `chrome://extensions/` no Chrome/Brave/Edge.
4. Ativar **Modo desenvolvedor** (canto superior direito).
5. Clicar em **"Carregar sem compactação"** e apontar para a pasta descompactada.

### Opção 3: Sideload via clone

```bash
git clone https://github.com/wellitonscheer/yt-video-viral.git
```

Depois, `chrome://extensions/` → **Modo desenvolvedor** → **Carregar sem compactação** → apontar para a pasta `yt-video-viral/`.

## Como funciona

A extensão observa o DOM do YouTube via `MutationObserver`, extrai de cada card o link do vídeo, o link do canal e o texto de visualizações. Um service worker consulta a página do canal correspondente (com cache local de 24 h) para descobrir o número de inscritos. Se o vídeo tem pelo menos tantas visualizações quanto o canal tem inscritos, o número é desenhado na thumb.

## Onde funciona

Funciona:

- na página inicial e nos resultados de busca
- nos recomendados ao lado de um vídeo, inclusive abaixo de uma playlist ou mix
- nas páginas de canal (abas Início, Vídeos e Ao vivo, e busca no canal)
- nas playlists, inclusive "Assistir mais tarde" e "Vídeos curtidos"
- em Inscrições, Histórico, "Você" e Gaming

Não funciona:

- em Shorts
- em lives e estreias, que não têm contagem de visualizações
- na lista da playlist ao lado do vídeo, onde o YouTube não mostra as visualizações
- no vídeo que está tocando e nos cards de Mix ou playlist

## Privacidade

A extensão não coleta nada. Ela só se conecta ao youtube.com, para descobrir o canal de um vídeo e ler o número público de inscritos. As respostas ficam no seu navegador, expiram em 24 horas e são apagadas quando você desinstala.

Política completa: [`docs/PRIVACY.pt-BR.md`](docs/PRIVACY.pt-BR.md) (em inglês: [`docs/PRIVACY.md`](docs/PRIVACY.md)).

## Limitações conhecidas

- Parsing depende do HTML atual do YouTube em **pt-BR ou inglês** (outros idiomas não são reconhecidos). Redesigns futuros podem quebrar a extração de inscritos até atualização.
- Canais que ocultam contagem de inscritos retornam sem dado — sem badge.
- A primeira visita a um canal novo precisa de um `fetch` da página dele (alguns segundos); visitas subsequentes usam cache.
- Depois de instalar ou atualizar a extensão, dê **F5** nas abas do YouTube que já estavam abertas: até recarregar, elas ficam sem badges.

## Contribuir

Issues e PRs são bem-vindos. Se você usa **Claude Code** ou outro assistente de IA para contribuir, leia primeiro [`CLAUDE.md`](CLAUDE.md) — descreve a arquitetura, armadilhas conhecidas (service worker MV3, parsers duplicados, suporte bilíngue pt-BR + en) e como rodar localmente.

Para reportar um bug ou pedir feature, abra uma [issue](../../issues).

## Licença

[MIT](LICENSE) © Welliton Scheer
