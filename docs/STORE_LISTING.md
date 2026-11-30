# Listagem da Chrome Web Store (pt-BR)

> **Uso interno.** Este arquivo é o material de origem do formulário do Chrome Web Store Developer Dashboard. A versão em inglês, que é o idioma padrão da listagem, está em [`STORE_LISTING_EN.md`](STORE_LISTING_EN.md).
>
> Loja: https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim

---

## Como a loja monta a página

| Campo da loja | De onde vem | Limite |
|---|---|---|
| **Nome** (título) | `_locales/<idioma>/messages.json` → `extName` (o manifest usa `__MSG_extName__`) | 75 caracteres |
| **Resumo** (linha abaixo do nome) | `_locales/<idioma>/messages.json` → `extDescription` | 132 caracteres |
| **Descrição detalhada** | painel → Store listing, uma por idioma (texto abaixo) | 16.000 caracteres |
| **Prints, tile e marquee** | painel → Store listing (globais, valem para todos os idiomas) | ver "Assets" |

- **Nome e resumo só mudam com um pacote novo.** O título que você digita no painel não aparece na loja: ela usa o `name` do manifest.
- **Idiomas da listagem.** Cada pasta em `_locales/` vira um idioma no dropdown do painel. `default_locale` é `en`, então o inglês aparece para quem não usa o Chrome em português.

Textos atuais (pt_BR):

- **Nome:** `YT Video Viral: descubra pérolas do YouTube` (43)
- **Resumo:** `Ache pérolas de canais pequenos: um 🔥 nas thumbs do YouTube mostra quando o vídeo tem mais views do que o canal tem inscritos.` (126)

**Outros campos:**
- **Categoria:** Ferramentas (Produtividade)
- **Idiomas:** inglês (padrão) + português (Brasil)

---

## Descrição detalhada (pt-BR)

Texto puro: a loja não renderiza Markdown. Copiar o bloco inteiro.

```
Ache os vídeos que foram muito além do próprio canal.

O YT Video Viral coloca um pequeno 🔥 nas thumbs do YouTube quando o vídeo tem mais visualizações do que o canal tem inscritos. O número mostra quanto: 🔥 15x quer dizer 15 vezes mais visualizações do que inscritos.

POR QUE É ÚTIL

• Pérolas de canais pequenos. Um vídeo com 30 mil visualizações não chama atenção, até você ver que o canal tem só 2 mil inscritos. Isso é 🔥 15x: gente que nem segue o canal assistiu e compartilhou. São vídeos que o algoritmo raramente te mostra.
• O que deu certo num canal. Na aba Vídeos de um canal, o 🔥 marca os vídeos que foram muito além do público de sempre.
• Ideias para criadores. Encontre temas, títulos e thumbnails que se destacaram no seu nicho, direto na busca. Sem planilha e sem abrir outras abas.

COMO LER O BADGE

• 🟡 1x a 2x: mais visualizações do que inscritos
• 🟠 2x a 5x: foi claramente além do público do canal
• 🔴 5x ou mais: viralizou
• Sem badge: menos visualizações do que inscritos

ONDE FUNCIONA

Página inicial, busca, vídeos relacionados, páginas de canal, playlists (inclusive "Assistir mais tarde" e "Vídeos curtidos"), Inscrições, Histórico e Gaming. Não aparece em Shorts, em lives nem na lista da playlist ao lado do player, porque o YouTube não mostra as visualizações ali.

PRIVACIDADE

• Sem conta, sem chave de API, nada para configurar.
• Não coleta nada: sem analytics, sem rastreamento, sem servidores próprios.
• Só conversa com o youtube.com, a partir do seu navegador, para ler o número público de inscritos de cada canal.
• O número de inscritos fica guardado no seu aparelho por 24 horas.
Política de privacidade: https://wellitonscheer.github.io/yt-video-viral/PRIVACY

BOM SABER

• Funciona com o YouTube em português ou inglês.
• Canais que escondem o número de inscritos não recebem badge.
• Canais de música ("Topic", VEVO) têm poucos inscritos para as visualizações que fazem, então os números ficam altos.
• Depois que a extensão atualiza, dê F5 nas abas do YouTube que já estavam abertas.

GRÁTIS E OPEN SOURCE (MIT)
https://github.com/wellitonscheer/yt-video-viral
Bugs e sugestões: https://github.com/wellitonscheer/yt-video-viral/issues
```

---

## Single purpose description (campo obrigatório do painel)

```
Destacar visualmente, no DOM do YouTube, vídeos cujo número de visualizações excede a quantidade de inscritos do canal correspondente.
```

---

## Justificativa de cada permissão (campo obrigatório do painel)

### `storage`

```
Armazenar localmente o cache de contagem de inscritos por canal, com expiração de 24 horas. Isso evita que a extensão precise buscar a página do canal repetidamente a cada card de vídeo visível, reduzindo tráfego e acelerando a renderização do badge.
```

### `host_permissions` para `https://www.youtube.com/*`

```
Necessária para realizar fetch da página pública do canal (e do endpoint oEmbed do YouTube quando o link do canal não está disponível no DOM da sidebar de watch). Sem isso, não há como obter a contagem de inscritos para comparar com as visualizações exibidas. Nenhum outro host é acessado.
```

### Por que NÃO há justificativa de `remote code`

A extensão não executa código baixado remotamente. Todo o JavaScript é estático no pacote. Apenas dados (HTML do canal e JSON do oEmbed) são consumidos das requisições de rede.

---

## URL da política de privacidade

```
https://wellitonscheer.github.io/yt-video-viral/PRIVACY
```

*Servida pelo GitHub Pages (`main` / `docs`). Não usar o link `github.com/.../blob/...`: em 27/11/2026 ele devolvia 503 para acesso anônimo e a loja recusou com "Privacy policy link is not reachable".*

---

## Assets (em `docs/store/`)

A loja reduz os prints para 640×400. Por isso cada print traz uma legenda grande e um recorte ampliado do YouTube: o 🔥 precisa continuar legível nesse tamanho.

| Asset | Tamanho | Arquivo | Conteúdo |
|---|---|---|---|
| Ícone | 128×128 | `icons/128.png` | vem do pacote |
| Print 1 | 1280×800 | `screenshot-1.png` | "Find hidden gems on YouTube": busca *easy bread recipe*, 🔥 56x (5M views, canal de 88,5K) |
| Print 2 | 1280×800 | `screenshot-2.png` | "Small channels, big videos": relacionados, 🔥 60x (8,8K views, canal de 147 inscritos) |
| Print 3 | 1280×800 | `screenshot-3.png` | "See what broke out on any channel": aba Vídeos de um canal de 6,8K (🔥 41x / 🔥 1.6x) |
| Print 4 | 1280×800 | `screenshot-4.png` | "Right in your search results": busca *rain sounds for sleeping*, 🔥 300x |
| Print 5 | 1280×800 | `screenshot-5.png` | "How to read the badge": as 3 cores, "sem badge" e "Free · No account · Collects nothing" |
| Tile promo pequeno | 440×280 | `promo-small-440x280.png` | ícone + nome + badges 1.7x / 3.2x / 22x |
| Marquee | 1400×560 | `marquee-1400x560.png` | ícone + nome + "Find hidden gems on YouTube" + badges |
| Vídeo promo | YouTube | — | ⬜ ainda não existe |

**Como foram feitos (30/11/2026):**
- YouTube real em inglês, deslogado, com a extensão carregada (Chrome for Testing + CDP, `--lang=en-US`, DPR 2);
- composição em HTML renderizada no Chrome headless;
- tiles e prints são globais, então ficam em inglês para todos os idiomas.

---

## Checklist do painel ao subir uma versão

- [ ] Pacote: upload do ZIP (`src/`, `icons/`, `_locales/`, `manifest.json`)
- [ ] Store listing → idioma **English**: descrição de `STORE_LISTING_EN.md`
- [ ] Store listing → idioma **Português (Brasil)**: descrição deste arquivo
- [ ] Prints 1–5, tile 440×280 e marquee 1400×560 (se mudaram)
- [ ] Privacy: justificativas e single purpose (se mudaram)
- [ ] Conferir a prévia nos dois idiomas → **Enviar para revisão**

---

## Notas

- Se mudar de versão, atualizar `manifest.json:version` **antes** de gerar o ZIP. A loja rejeita pacote com versão menor ou igual à publicada.
- **Badge "Featured":** dá para pedir no One Stop Support do painel ("nominate for a Featured badge"). Requisitos: suporte a inglês, estar pública, sem violações e funcionar sem login nem pagamento.
