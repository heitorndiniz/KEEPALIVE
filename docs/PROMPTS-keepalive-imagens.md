# $KEEPALIVE — Prompts de Imagem do Site

> Cada bloco está completo. Copie inteiro, cole no ChatGPT, um por mensagem,
> chat novo a cada asset. Anexe a imagem principal aprovada como referência
> de estilo.

---

## COMO RODAR

Todo prompt aqui já traz o bloco de estilo e as duas cláusulas críticas
embutidas. As duas linhas que não podem sair de nenhum prompt:

- `Do NOT draw any user interface, HUD, readouts...` — sem isso o modelo
  desenha painel e barra de sinal, e escreve texto torto
- `no circular vignette, no border, no panels` — sem isso ele entrega recorte
  redondo, que corta mal em quadrado

Formatos: o ChatGPT só entrega **1:1**, **16:9** e **9:16**.

---

## S1 — Sala de controle abandonada

```
The interior of an abandoned ground control room, seen wide from the back of
the room. Rows of consoles and monitoring stations covered in dust sheets,
office chairs pushed back and left askew, one wall dominated by a large dark
display that is switched off. A single monitor at the far end of the room is
still on, glowing faintly and casting weak light across the nearest desk.
Nobody is there. Dust hangs in the air.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines and dot-matrix texture on a
near-black void (#05080B), with one rare amber (#FFB43D) accent. Visible
scanlines, slight phosphor bloom, faint static noise. It looks like it is being
displayed on old monitoring equipment, not rendered in 3D. Flat, technical,
cold, lonely. No chrome, no purple, no neon gradients, no lens flare, no glossy
surfaces.

CRITICAL: Do NOT draw any user interface, HUD, readouts, meters, bars, gauges,
labels, callouts, frames or overlays. No text, no letters, no numbers anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Wide landscape 16:9.
```
**Uso:** seção da lore, full-bleed.

---

## S2 — O último operador

```
A single silhouetted human figure seen from behind, sitting alone at one
console in a vast dark control room, facing a wall of dead monitors. Only the
one screen directly in front of them is lit, casting faint light on their
shoulders and the back of their head. Every other workstation in the room is
empty and dark. The room extends far beyond them into blackness. The figure is
small in the frame.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines and dot-matrix texture on a
near-black void (#05080B). Visible scanlines, slight phosphor bloom, faint
static noise. It looks like it is being displayed on old monitoring equipment,
not rendered in 3D. Flat, technical, cold, lonely. No chrome, no purple, no
neon gradients, no lens flare, no glossy surfaces.

CRITICAL: Do NOT draw any user interface, HUD, readouts, meters, bars, gauges,
labels, callouts, frames or overlays. No text, no letters, no numbers anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Wide landscape 16:9.
```
**Uso:** seção "por que o sinal precisa de gente". É a imagem mais emocional
do conjunto — guarde pra um momento que importe.

---

## S3 — Estados do sinal (folha de referência)

```
A horizontal reference sheet showing the SAME oscilloscope waveform trace
repeated four times in a row, left to right, each isolated on a black
background with a faint reference grid. Identical width and framing in all
four, only the signal quality changes.

From left to right: trace 1 is pure chaotic noise with no discernible pattern;
trace 2 shows faint periodic structure barely emerging from heavy noise;
trace 3 shows a clear repeating waveform with some remaining interference;
trace 4 is a clean, sharp, stable waveform with no noise at all.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines on a near-black void (#05080B).
Visible scanlines, slight phosphor bloom, faint static noise. Thin precise
vector strokes. Flat, technical, cold. No chrome, no purple, no neon gradients,
no glow beyond the phosphor bloom.

CRITICAL: Do NOT draw any user interface, HUD, readouts, meters, bars, gauges,
labels, callouts or overlays. No text, no letters, no numbers anywhere.

Wide landscape 16:9.
```
**Uso:** ilustra os quatro níveis de força do sinal. Recorte em quatro.

---

## S4 — Diagrama de trajetória

```
A technical orbital trajectory diagram on a black background. A long curving
dotted path departs from a small circle at the lower right of the frame and
sweeps outward across the composition, passing three larger circles along its
way, then continues off the upper left edge into empty space. Thin precise
vector lines, small tick marks spaced along the path, a faint reference grid
behind everything. Cold, diagrammatic, engineering-drawing feel.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines on a near-black void (#05080B),
with one rare amber (#FFB43D) accent on the departure point. Visible scanlines,
slight phosphor bloom, faint static noise. Flat, technical, precise. No chrome,
no purple, no neon gradients, no lens flare.

CRITICAL: Do NOT draw any labels, callouts, annotations, legends, axis markings,
frames or overlays. No text, no letters, no numbers anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Square 1:1.
```
**Uso:** seção da sonda, marca d'água de fundo em opacidade baixa.

---

## S5 — A sonda em close

```
An extreme close-up of the battered deep-space probe, cropped tight so its
instrument bus fills most of the frame. Worn and torn thermal foil wrapping,
exposed bolt heads, a pitted and scratched surface scarred by decades of
micrometeorite impacts, one thin boom exiting the frame at an angle. A single
small amber indicator light glows on its side — the only warm point in the
image. Absolute darkness beyond it.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines and dot-matrix texture on a
near-black void (#05080B), with one rare amber (#FFB43D) accent. Visible
scanlines, slight phosphor bloom, faint static noise. It looks like it is being
displayed on old monitoring equipment, not rendered in 3D. Flat, technical,
cold. No chrome, no purple, no neon gradients, no lens flare, no glossy
surfaces.

CRITICAL: Do NOT draw any user interface, HUD, readouts, meters, bars, gauges,
labels, callouts, frames or overlays. No text, no letters, no numbers anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Square 1:1.
```
**Uso:** seção da sonda, coluna lateral.

---

## S6 — Antena de dia, deteriorada

```
An enormous radio telescope dish standing alone in an empty desert in flat
overcast daylight, seen from a middle distance at eye level. The structure is
visibly deteriorated — rust streaks running down the lattice, some panels of
the dish missing entirely leaving gaps, cables hanging slack. Weeds growing
around the concrete base. No lights, no vehicles, no people. The dish is still
aimed upward at an angle.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines and dot-matrix texture on a
near-black void (#05080B). Visible scanlines, slight phosphor bloom, faint
static noise. It looks like it is being displayed on old monitoring equipment,
not rendered in 3D. Flat, technical, cold, lonely. No chrome, no purple, no
neon gradients, no lens flare, no glossy surfaces.

CRITICAL: Do NOT draw any user interface, HUD, readouts, meters, bars, gauges,
labels, callouts, frames or overlays. No text, no letters, no numbers anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Square 1:1.
```
**Uso:** seção do arquivo, ou "como comprar".

---

## S7 — Fita perfurada / cartão de dados

```
A long strip of punched paper tape stretching diagonally across the frame,
seen close up at a slight angle, with rows of small punched holes running along
its length. The tape is slightly curled and worn at the edges. It emerges from
darkness at one corner and disappears into darkness at the other. Nothing else
in the frame.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines and dot-matrix texture on a
near-black void (#05080B). Visible scanlines, slight phosphor bloom, faint
static noise. Flat, technical, cold. No chrome, no purple, no neon gradients,
no lens flare, no glossy surfaces.

CRITICAL: Do NOT draw any user interface, HUD, readouts, labels, callouts,
frames or overlays. No text, no letters, no numbers, no printed characters
anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Wide landscape 16:9.
```
**Uso:** divisor entre seções, full-bleed, altura reduzida.

---

## S8 — Campo de estrelas vazio

```
A wide field of scattered stars in deep black space, unevenly distributed,
some bright and some barely visible. A faint diffuse band of distant stars runs
diagonally across one corner. Absolutely nothing else in the frame — no planet,
no ship, no structure, no nebula, no subject of any kind. Mostly emptiness.

Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) points and dot-matrix texture on a near-black
void (#05080B). Visible scanlines, slight phosphor bloom, faint static noise.
Flat, cold, empty. No chrome, no purple, no neon gradients, no lens flare.

CRITICAL: Do NOT draw any user interface, HUD, readouts, labels, callouts,
frames or overlays. No text, no letters, no numbers anywhere.

Output ONE single unified image, edge to edge, no circular vignette, no border,
no panels. Wide landscape 16:9.
```
**Uso:** fundo global do site, tileado ou esticado, opacidade muito baixa.

---

# Nomes de arquivo

Salve na pasta `IMG/` com estes nomes exatos:

```
IMG/
├─ probe-main.png        (a principal, já aprovada)
├─ antenna-night.png     (a do primeiro post do X, 16:9)
├─ control-room.png      (S1, 16:9)
├─ last-operator.png     (S2, 16:9)
├─ signal-states.png     (S3, 16:9)
├─ trajectory.png        (S4, 1:1)
├─ probe-close.png       (S5, 1:1)
├─ antenna-day.png       (S6, 1:1)
├─ punch-tape.png        (S7, 16:9)
└─ starfield.png         (S8, 16:9)
```

**Ordem de geração:** S3 e S8 primeiro (destravam o sistema visual do site),
depois S1 e S5, e o resto conforme as seções nascerem.

**Se vier com interface mesmo assim:** acrescente
`photographed through a telescope, single subject, empty composition` — empurra
o modelo pra "foto de um objeto" em vez de "tela de um sistema".
