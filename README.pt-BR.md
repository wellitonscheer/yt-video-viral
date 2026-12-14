# YT Video Viral

[English](README.md) | Português

> Não perca os vídeos de canais pequenos do YouTube que fizeram sucesso. Esta extensão de navegador coloca um 🔥 nas thumbs quando o vídeo tem **mais visualizações do que o canal tem inscritos**, e o número diz quantas vezes mais (88 mil views num canal de 989 inscritos mostrou 🔥 89x).

[**Instalar na Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim)

![Demonstração: o 🔥 89x numa busca do YouTube (88K views num canal de 989 inscritos) e os 🔥 aparecendo nos recomendados ao lado de um vídeo](docs/demo.gif)

[Vídeo de demonstração (28 s) no YouTube](https://youtu.be/qM3x2G6szOE)

## O que faz

Enquanto você navega no YouTube (home, busca, vídeos relacionados, canais, playlists), um badge 🔥 aparece em cima das thumbs cujo `views / inscritos ≥ 1×`. Para que serve:

- **Escolher o que assistir:** os cards de vídeo do YouTube mostram as views, mas não os inscritos do canal, então o sucesso de um canal pequeno parece um resultado qualquer. Canais de qualquer tamanho podem ganhar um 🔥, e os números mais altos costumam vir de canais pequenos.
- **Ver o que deu certo num canal:** na aba Vídeos, o 🔥 marca os vídeos com mais visualizações do que o canal tem inscritos.
- **Pesquisar um nicho:** se você cria vídeos, pesquise o seu tema e veja quais vídeos fizeram sucesso para o tamanho do canal, direto nos resultados.

O número compara visualizações com inscritos, então não diz nada sobre a qualidade do vídeo.

A cor indica a magnitude:

- 🟡 **Amarelo:** `1× a 2×`, mais visualizações do que inscritos
- 🟠 **Laranja:** `2× a 5×`, bem além dos inscritos do canal
- 🔴 **Vermelho:** `≥ 5×`, fora da curva para o canal

O número exibido é o múltiplo arredondado (ex.: `🔥 3,2x`; com o YouTube em inglês, `🔥 3.2x`).

## Instalação

### Opção 1 — Chrome Web Store (recomendado)

[**YT Video Viral na Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim): instala e atualiza sozinha.

### Opção 2 — Sideload via GitHub Release

1. Baixar o `.zip` da última release: [Releases](../../releases).
2. Descompactar para uma pasta de sua preferência.
3. Abrir `chrome://extensions/` no Chrome/Brave/Edge.
4. Ativar **Modo desenvolvedor** (canto superior direito).
5. Clicar em **"Carregar sem compactação"** e apontar para a pasta descompactada.

### Opção 3 — Sideload via clone

```bash
git clone https://github.com/wellitonscheer/yt-video-viral.git
```

Depois, `chrome://extensions/` → **Modo desenvolvedor** → **Carregar sem compactação** → apontar para a pasta `yt-video-viral/`.

## Como funciona

A extensão observa o DOM do YouTube via `MutationObserver`, extrai de cada card o link do vídeo, o link do canal e o texto de visualizações. Um service worker consulta a página do canal correspondente (com cache local de 24 h) para descobrir o número de inscritos. Se a razão `views / inscritos` cruzar o limiar, o badge é renderizado sobre a thumbnail.

## Onde funciona

- ✅ Página inicial do YouTube (`/`)
- ✅ Resultados de busca (`/results`)
- ✅ Vídeos relacionados na página de watch (`/watch`), inclusive abaixo de uma playlist/mix
- ✅ Páginas de canal (abas Início, Vídeos e Ao vivo, e busca no canal)
- ✅ Playlists (`/playlist`), inclusive "Assistir mais tarde" e "Vídeos curtidos"
- ✅ Inscrições, Histórico, "Você" e Gaming
- ❌ Shorts
- ❌ Lista lateral da playlist/mix no `/watch` (o YouTube não mostra as views dos itens ali) e o vídeo em reprodução
- ❌ Lives e estreias (sem contagem de visualizações) e cards de Mix/playlist

## Privacidade

- **Nenhum dado é coletado.** A extensão não envia nada para servidores próprios — não há "próprios".
- O único tráfego de rede é para `https://www.youtube.com/` (endpoint oEmbed do próprio YouTube e a página HTML pública do canal), feito a partir do seu navegador como se você estivesse navegando manualmente.
- O cache de inscritos por canal fica em `chrome.storage.local` do seu próprio browser, com expiração de 24 h (1 h quando o canal não tem contagem disponível), e é apagado ao desinstalar a extensão.
- Sem analytics, sem terceiros, sem rastreamento.

Política completa: [`docs/PRIVACY.pt-BR.md`](docs/PRIVACY.pt-BR.md) (em inglês: [`docs/PRIVACY.md`](docs/PRIVACY.md)).

## Limitações conhecidas

- Parsing depende do HTML atual do YouTube em **pt-BR ou inglês** (outros idiomas não são reconhecidos). Redesigns futuros podem quebrar a extração de inscritos até atualização.
- Canais que ocultam contagem de inscritos retornam sem dado — sem badge.
- A primeira visita a um canal novo precisa de um `fetch` da página dele (alguns segundos); visitas subsequentes usam cache.
- Não funciona em YouTube Shorts.
- Depois de instalar ou atualizar a extensão, dê **F5** nas abas do YouTube que já estavam abertas: até recarregar, elas ficam sem badges.

## Contribuir

Issues e PRs são bem-vindos. Se você usa **Claude Code** ou outro assistente de IA para contribuir, leia primeiro [`CLAUDE.md`](CLAUDE.md) — descreve a arquitetura, armadilhas conhecidas (service worker MV3, parsers duplicados, suporte bilíngue pt-BR + en) e como rodar localmente.

Para reportar um bug ou pedir feature, abra uma [issue](../../issues).

## Licença

[MIT](LICENSE) © Welliton Scheer
