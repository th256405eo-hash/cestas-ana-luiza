# Cestas de Presente Ana Luíza

Catálogo estático (HTML, CSS e JavaScript puros, sem build) para as cestas de presente da Ana Luíza, em Formiga - MG. O pedido é montado em um carrinho local e finalizado pelo WhatsApp.

**Produção:** https://cestas-ana-luiza.vercel.app/

## Estrutura

```
index.html            Página única, catálogo, carrinho e dados estruturados (JSON-LD)
style.css             Tema café/dourado, temas por cesta e animações
script.js             Catálogo lido do HTML, carrinho (localStorage), acessibilidade e efeitos
imagens/*.webp        Artes de cada cesta (versões JPEG antigas foram substituídas)
og-image.jpg          Imagem 1200×630 exibida ao compartilhar o link (WhatsApp etc.)
favicon.svg           Ícone da aba
robots.txt            Libera indexação
sitemap.xml           Sitemapa com a URL canônica
.github/workflows/    Deploy automático no GitHub Pages
```

## Catálogo atual

| Produto | Preço | Tema |
| --- | --- | --- |
| Cesta da Felicidade | R$ 80,00 | `coffee` |
| Cesta do Amor | R$ 80,00 | `love` |
| Cesta Natal | R$ 120,00 | `christmas` |
| Cesta Natal 2 | R$ 80,00 | `natal2` |
| Cesta da Felicidade MAX | R$ 150,00 | `amber` |
| Cesta Fitness | R$ 150,00 | `fitness` |
| Mimo Presente | R$ 35,00 | `mimo` |

## Como atualizar valores

> **Atenção:** o preço aparece em três lugares. Mantenha os três em sincronia.

1. **HTML** — na `<section>` do produto, ajuste `data-price` e o texto visível `<span class="basket-price">`. O carrinho e a mensagem do WhatsApp leem o preço daqui automaticamente (não há preço no JavaScript).
2. **JSON-LD** — no `<script type="application/ld+json">` do `<head>`, ajuste `"price"` da oferta correspondente.
3. **Arte da imagem** — as fotos de divulgação têm o preço impresso na arte. Ao mudar um valor, gere uma nova imagem e substitua o `.webp` correspondente.

O resumo do catálogo no JSON-LD (`hasOfferCatalog`) e o `priceRange` também precisam refletir novos produtos ou faixas de preço.

## Como adicionar uma nova cesta

1. Salve a arte em `imagens/nome.webp` (recomendado: até ~1000 px de altura, qualidade ~82).
2. Copie uma `<section class="basket-section theme-section">` existente e ajuste `id`, `data-product`, `data-theme`, `data-price`, textos, itens e os botões (`data-id`).
3. Crie o tema em `style.css` no bloco `body[data-theme="novo-tema"]` (opcionalmente com `--glow-color` para o brilho de fundo).
4. Adicione o link no menu `.nav-links`.
5. Adicione a oferta no JSON-LD e atualize este README.

## Dinamismo e acessibilidade

- Prévia de link (Open Graph/Twitter) com `og-image.jpg` e dados estruturados `Store` + catálogo de ofertas.
- Preços centralizados no HTML (`data-price`).
- Carrinho acessível: foco preso no drawer, `inert` no restante da página, retorno de foco, `Esc` para fechar.
- Navegação mobile em painel suspenso com `aria-expanded`.
- Animações respeitam `prefers-reduced-motion`.
- Sem dependências e sem build: basta abrir `index.html` ou rodar `python3 -m http.server`.

## Hospedagem

Dois destinos estavam ativos (GitHub Pages e Vercel). A URL canônica, o `og:url`, o `og:image`, o sitemap e o robots apontam para a **Vercel**. Se o domínio mudar, atualize esses pontos em `index.html`, `sitemap.xml`, `robots.txt` e `README.md`. Se apenas o GitHub Pages for mantido, troque a URL canônica para `https://analuizaesteticafacial.github.io/...` conforme o caso.
