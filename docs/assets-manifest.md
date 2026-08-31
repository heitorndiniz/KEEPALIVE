# $KEEPALIVE — Assets Manifest

> Fonte: conteúdo real encontrado no repo em 2026-08-30. A pasta `IMG/` não
> existia; havia 3 PNGs soltos na raiz com nome UUID. Foram movidos para
> `IMG/` e renomeados conforme identificação visual. Docs movidos para
> `docs/`.

Pipeline: `IMG/` (fonte, commitada) → `scripts/build-images.mjs` →
`public/img/` (gerada no build, ignorada no git). PNG/JPG viram WebP
redimensionado; SVG passa direto. O script nunca faz upscale e nunca quebra o
build por asset ausente.

## Presentes (arte real)

| Arquivo | Origem | Dimensões reais | Saída | Uso |
|---|---|---|---|---|
| `IMG/probe-main.png` | `4e5501ed…png` (raiz) | 1254×1254 (1:1) | `probe-main.webp` @1200px | Asset principal (R1). Seção A SONDA; candidato a hero. |
| `IMG/antenna-night.png` | `672b2e35…png` (raiz) | 1672×941 (~16:9) | `antenna-night.webp` @1600px | Seção do arquivo / momento emocional. Nota: handoff pedia 9:16 (R6); o arquivo real é wide — usar em contexto horizontal. |
| `IMG/og-social.png` | `dc893ec2…png` (raiz) | 1254×1254 (1:1) | `og-social.jpg` @1200px | **Só meta OG / posts em redes.** Contém texto e HUD renderizados (SIGNAL STRENGTH / LISTENERS 047/200 / DECODING…) — não usar dentro da UI do site: conflita com os números reais ao vivo. |

## Faltando (placeholder SVG na paleta criado em `IMG/`)

| Esperado | Placeholder | Prompt | Uso planejado |
|---|---|---|---|
| `control-room.png` (16:9) | `control-room.svg` | S1 | Seção da lore, full-bleed |
| `last-operator.png` (16:9) | `last-operator.svg` | S2 | Seção "por que o sinal precisa de gente" |
| `signal-states.png` (16:9) | `signal-states.svg` | S3 | Os 4 níveis de força do sinal (recortar em 4) |
| `trajectory.png` (1:1) | `trajectory.svg` | S4 | Substituído por componente animado `TrajectoryRadar` (canvas) na seção da sonda; arte estática não é mais necessária |
| `probe-close.png` (1:1) | `probe-close.svg` | S5 | Seção da sonda, coluna lateral |
| `antenna-day.png` (1:1) | `antenna-day.svg` | S6 | Arquivo ou "como comprar" |
| `punch-tape.png` (16:9) | `punch-tape.svg` | S7 | Divisor entre seções |
| `starfield.png` (16:9) | `starfield.svg` | S8 | Fundo global, opacidade baixa |

Quando a arte real chegar: salvar o PNG em `IMG/` com o nome esperado acima e
apagar o `.svg` correspondente. O build passa a gerar o WebP automaticamente.

## Regras aplicadas no código

- Nenhum `<img>` aponta para asset inexistente — componente é omitido.
- Nenhum filtro de cor CSS sobre imagem; variação de intensidade só por opacidade.
- Exibição nunca maior que a largura real do arquivo (sem upscale).
