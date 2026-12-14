# Listagem da Chrome Web Store (pt-BR)

[English](STORE_LISTING.md) | Português

> **Uso interno.** Textos do idioma **Português (Brasil)** da listagem no Developer Dashboard. O documento principal, em inglês (idioma padrão da loja), está em [`STORE_LISTING.md`](STORE_LISTING.md): lá ficam a tabela de como a loja monta a página, os assets, o vídeo e o checklist do painel.
>
> Loja: https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim

---

## Nome e resumo (de `_locales/pt_BR/messages.json`)

- **Nome:** `YT Video Viral: views contra inscritos no YouTube` (49/75)
- **Resumo:** `Não perca os vídeos de canais pequenos que fizeram sucesso. Um selo na thumb mostra quantas vezes as views superam os inscritos.` (128/132)

Nome desde a v0.2.3 (08/12/2026); resumo sem emoji desde a v0.2.5. Os motivos estão em "Lead with what the reader gets" e "Say why, in plain words", no [`STORE_LISTING.md`](STORE_LISTING.md). Antes, de v0.2.1 a v0.2.2, era "vídeos que superam o canal"; no teste cego os leitores perguntaram "superam em quê?".

Os dois só mudam com um pacote novo.

---

## Descrição detalhada (pt-BR)

Texto puro: a loja não renderiza Markdown. Copiar o bloco inteiro.

```
Veja quais canais pequenos têm um vídeo popular e acompanhe enquanto eles ainda são pequenos.

Por exemplo, um canal tinha 289 inscritos e um tutorial de piano com 51 mil visualizações. Junto da thumb, o YouTube mostra os 51 mil, mas não os 289, então o vídeo parece igual aos outros e é fácil passar direto. Com a extensão, a thumb também mostra 176x, porque o vídeo tem 176 vezes mais visualizações do que o canal tem inscritos.

Se você cria vídeos, também dá para abrir a aba Vídeos de um canal, ou pesquisar o seu tema, e ver quais vídeos tiveram mais visualizações do que o canal tem inscritos.

O número aparece em canais grandes também. Ele é amarelo a partir de 1x, laranja a partir de 2x e vermelho a partir de 5x. Não diz se o vídeo é bom, e canais de música e compilações longas costumam ter números altos.

É grátis e não precisa de conta. Funciona na página inicial, na busca, nos recomendados, nas páginas de canal e de playlist, em Inscrições, Histórico e Gaming, mas não em Shorts nem em lives.

Se nenhum número aparecer nas thumbs:
- Recarregue (F5) as abas do YouTube que já estavam abertas quando você instalou ou atualizou a extensão.
- Confira o idioma do YouTube. A extensão funciona em português e inglês.
- Alguns vídeos ficam sem número: os que têm menos visualizações do que o canal tem inscritos e os de canais que escondem os inscritos.

O Chrome pede acesso ao youtube.com porque a extensão lê as visualizações na página e o número público de inscritos de cada canal. Ela não se conecta a nenhum outro site, não coleta nada e guarda esses números no seu aparelho por 24 horas.
Política de privacidade: https://wellitonscheer.github.io/yt-video-viral/PRIVACY

O código é aberto (MIT): https://github.com/wellitonscheer/yt-video-viral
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
