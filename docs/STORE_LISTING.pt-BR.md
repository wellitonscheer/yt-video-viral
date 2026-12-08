# Listagem da Chrome Web Store (pt-BR)

[English](STORE_LISTING.md) | Português

> **Uso interno.** Textos do idioma **Português (Brasil)** da listagem no Developer Dashboard. O documento principal, em inglês (idioma padrão da loja), está em [`STORE_LISTING.md`](STORE_LISTING.md): lá ficam a tabela de como a loja monta a página, os assets, o vídeo e o checklist do painel.
>
> Loja: https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim

---

## Nome e resumo (de `_locales/pt_BR/messages.json`)

- **Nome:** `YT Video Viral: vídeos que superam o canal` (42/75)
- **Resumo:** `Um 🔥 nas thumbs do YouTube mostra quando o vídeo tem mais views do que o canal tem inscritos, e quantas vezes mais.` (115/132)

Desde a v0.2.1 (01/12/2026). O motivo da troca está em "Positioning", no [`STORE_LISTING.md`](STORE_LISTING.md).

**Próximo pacote (v0.2.3, depois do Product Hunt de 09/12):** resumo `Não perca os vídeos de canais pequenos que fizeram sucesso. Um 🔥 na thumb mostra quantas vezes as views superam os inscritos.` (126/132). No mesmo envio, tirar a primeira linha da descrição detalhada, que repete a frase até lá. Os motivos estão em "Lead with what the reader gets", no [`STORE_LISTING.md`](STORE_LISTING.md).

Os dois só mudam com um pacote novo.

---

## Descrição detalhada (pt-BR)

Texto puro: a loja não renderiza Markdown. Copiar o bloco inteiro.

```
Não perca os vídeos de canais pequenos que fizeram sucesso.

Os cards de vídeo do YouTube mostram as visualizações, mas não quantos inscritos o canal tem. Um vídeo com 88 mil visualizações parece igual aos outros resultados, mesmo quando o canal tinha só 989 inscritos.

O YT Video Viral compara os dois números para você. Quando um vídeo tem mais visualizações do que o canal tem inscritos, ele ganha um 🔥 e o múltiplo. Aquele resultado de busca mostrou 🔥 89x. Nos recomendados, um tutorial de piano com 51 mil visualizações, de um canal com 289 inscritos, mostrou 🔥 176x.

PARA QUE SERVE

• Escolher o que assistir. Canais de qualquer tamanho podem ganhar um 🔥, e os números mais altos costumam vir de canais pequenos, em que o vídeo teve muitas vezes mais visualizações do que o canal tem inscritos.
• Ver o que deu certo num canal. Na aba Vídeos de um canal, o 🔥 marca os vídeos com mais visualizações do que o canal tem inscritos.
• Pesquisar um nicho. Se você cria vídeos, pesquise o seu tema e veja quais vídeos fizeram sucesso para o tamanho do canal, direto nos resultados.

COMO LER O BADGE

• 🟡 1x a 2x: mais visualizações do que inscritos
• 🟠 2x a 5x: bem além dos inscritos do canal
• 🔴 5x ou mais: fora da curva para o canal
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
• O número compara visualizações com inscritos, então não diz nada sobre a qualidade do vídeo. Canais de música ("Topic", VEVO) e compilações longas costumam ter números altos.
• Depois que a extensão atualiza, dê F5 nas abas do YouTube que já estavam abertas.

GRÁTIS E OPEN SOURCE (MIT)
https://github.com/wellitonscheer/yt-video-viral
Bugs e sugestões: https://github.com/wellitonscheer/yt-video-viral/issues
```

---

## Single purpose description (campo obrigatório do painel; é o texto que está hoje no painel)

```
Destacar visualmente, no DOM do YouTube, vídeos cujo número de visualizações excede a quantidade de inscritos do canal correspondente.
```

---

## Justificativa de cada permissão (texto que está hoje no painel)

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
