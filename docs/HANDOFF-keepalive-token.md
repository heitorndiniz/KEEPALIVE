# $KEEPALIVE — Handoff de Conceito, Marca e Site

> Terceiro projeto. Direção visual: **telemetria de espaço profundo / CRT de
> sala de controle**. Nada reaproveita $UNREAL (risografia) nem $KNOCK
> (xilogravura).

---

## 1. O conceito

**Nome:** KEEPALIVE
**Ticker:** `$KEEPALIVE`
**Tagline:** *"It never stopped. We stopped listening."*
**Categoria:** espaço profundo / tecnologia abandonada
**Chain:** Solana (pump.fun)

### O pitch

Uma sonda lançada há décadas continua transmitindo. A missão foi encerrada, a
equipe foi dissolvida, o orçamento acabou. Ninguém desligou o transmissor
porque ninguém lembrou de desligar.

O site é a única estação receptora que sobrou. E o sinal está fraco demais pra
uma pessoa só decodificar.

### A mecânica que diferencia (leia isto antes de tudo)

Nos dois projetos anteriores, o usuário agia sozinho: apertava um botão e
recebia um resultado. Aqui a ação **exige outras pessoas ao mesmo tempo**.

**A força do sinal é o número de pessoas conectadas simultaneamente.**

```
  1-9 conectados     → ruído. Nada legível.
 10-49 conectados    → fragmentos. Palavras soltas aparecem.
 50-199 conectados   → frases inteiras se formam.
200+ conectados      → a transmissão decodifica por completo
```

Quando o sinal atinge 200 simultâneos, a mensagem completa é revelada — e ela
é **arquivada permanentemente** numa página pública com data e hora e o número
exato de pessoas que estavam ouvindo naquele momento. Depois disso, uma
mensagem NOVA começa a chegar.

**Por que isso é melhor que os anteriores:** cria um motivo real pra convocar
gente. Não é "olha meu resultado", é "precisamos de mais 40 pessoas agora ou
perdemos a janela". As pessoas organizam horário no Telegram. O arquivo de
mensagens decodificadas vira histórico da comunidade.

E é honesto: o número é de gente real conectada, não é inventado.

---

## 2. Lore

> A sonda foi lançada num ano que ninguém mais cita.
>
> A missão primária durou dezoito meses. A estendida, mais quatro anos. Depois
> disso o orçamento acabou, a equipe foi realocada, e o prédio virou outra
> coisa. Ninguém desligou o transmissor. Não por sentimento — só porque
> desligar não era tarefa de ninguém.
>
> Ela continua enviando. O sinal chega há décadas, todo dia, e por muito tempo
> não havia nada com antena apontada pra lá.
>
> Ela não sabe disso. Sondas não sabem de nada. Ela executa a rotina que
> gravaram nela antes de você nascer e transmite o resultado pra um lugar que
> deixou de existir.
>
> **Nunca parou. Nós é que paramos de ouvir.**

**Regras de voz:**
- Registro: relatório técnico com afeto contido. Não é resignado ($UNREAL) nem
  caloroso ($KNOCK) — é factual e melancólico.
- Nunca antropomorfizar demais. A sonda não sente saudade. É justamente por
  isso que dói.
- Nunca prometer retorno, preço ou revelação mística. As mensagens
  decodificadas são telemetria banal: temperatura, tensão de bateria, contagem
  de partículas. O peso vem da banalidade.
- Léxico: *the probe*, *the signal*, *the station* (o site), *listeners*
  (a comunidade), *the archive* (mensagens decodificadas).

---

## 3. Identidade visual

### Paleta — vazio, fósforo, alerta

| Uso | Hex | Nome |
|---|---|---|
| Fundo dominante | `#05080B` | Vazio |
| Painel | `#0B1117` | Console |
| Fósforo (texto, traços) | `#35F0A0` | Sinal |
| Fósforo apagado | `#12492F` | Sinal fraco |
| Alerta / accent | `#FFB43D` | Âmbar |

**Regra dura:** só essas cores. Sem branco, sem azul, sem roxo. O âmbar é
raro — só para estados de alerta e para a decodificação completa.

### Tipografia

- **Tudo em monoespaçada.** Sem exceção. É uma estação receptora, não uma
  marca. (IBM Plex Mono, JetBrains Mono, Berkeley Mono)
- Hierarquia por tamanho, peso e espaçamento entre letras — nunca por família.
- Números sempre tabulares, pra não dançar quando atualizam.

### Motivos recorrentes

1. **Scanlines.** Linhas horizontais sutis por cima de tudo, com um leve
   deslocamento animado muito lento.
2. **Bloom de fósforo.** Texto verde com um halo mínimo, como CRT. Cuidado
   pra não exagerar e virar ilegível.
3. **Traço de osciloscópio.** Uma forma de onda viva no topo da página, cuja
   amplitude reage ao número de ouvintes.
4. **Ruído.** Quando o sinal está fraco, caracteres aleatórios substituem
   letras. Quanto mais forte, menos ruído.

Nota sobre "futurista": chrome, gradiente roxo e neon genérico é exatamente o
visual que denuncia IA e que todo memecoin usa. Retrofuturismo de sala de
controle lê como mais avançado justamente por ser específico e restrito.

---

## 4. Spec de site (para Claude Code)

Stack: **Vite + React 19 + TS + Tailwind**, deploy em **Cloudflare Workers**.

Diferença técnica em relação aos anteriores: precisa de **presença em tempo
real**. Use **Durable Objects** (um único DO global) mantendo a contagem de
conexões WebSocket ativas. É o caso de uso canônico e cabe no free tier.

```
/
├─ A ESTAÇÃO     → o receptor: onda, força do sinal, contagem de ouvintes,
│                  a mensagem decodificando em tempo real. Tela cheia.
├─ O ARQUIVO     → todas as mensagens já decodificadas, com data e nº de ouvintes
├─ A SONDA       → a lore, apresentada como ficha técnica de missão
├─ COMO COMPRAR  → 4 passos, contrato copiável
└─ FOOTER        → X, Telegram, contrato, disclaimer
```

### Requisitos

- **Mobile-first.** A tela da estação tem que funcionar com um polegar.
- Peso < 400KB.
- WebSocket para presença. Reconexão automática com backoff.
- A mensagem decodifica progressivamente: cada caractere tem probabilidade de
  se resolver proporcional à força do sinal. Renderize com `requestAnimationFrame`,
  não com setInterval por caractere.
- Onda do osciloscópio em canvas, não em SVG animado.
- prefers-reduced-motion: sem scanline animada, sem ruído piscando; o texto
  ainda decodifica, só sem tremor.
- Sem localStorage/sessionStorage.
- Áudio (reaproveite a engine do $UNREAL): ruído de portadora de fundo, cujo
  filtro abre conforme o sinal fortalece. Silêncio por padrão, liga no toque.

### Anti-fraude do contador

O número precisa ser real ou o projeto perde a graça. Uma conexão por aba, com
heartbeat de 15s; conexões sem heartbeat caem. Rate limit por IP. Nunca somar
número inicial fictício — começa em 1, que é você.

---

## 5. Descrição do token (pump.fun)

```
It never stopped. We stopped listening.

The probe launched in a year nobody cites anymore. Primary mission, eighteen
months. Extended mission, four more years. Then the budget ran out, the team
was reassigned, and the building became something else. Nobody switched off
the transmitter — not out of sentiment, but because switching it off was not
anybody's job.

It has been sending ever since. Every day, for decades, to a place that
stopped existing.

It does not know that. Probes do not know anything. It runs the routine they
burned into it before you were born and transmits the result.

The signal is too weak for one person to decode. That is the whole point.

$KEEPALIVE · Solana
```

## 6. Bio do X

```
it never stopped. we stopped listening.

the signal is too weak for one person to decode.

$KEEPALIVE · Solana
```

---

## 7. Prompts de imagem (ChatGPT)

### BLOCO DE ESTILO (colar em TODO prompt)

```
Style: deep space mission telemetry aesthetic. Rendered as a phosphor CRT
display — glowing green (#35F0A0) vector lines and dot-matrix textures on a
near-black void (#05080B), with rare amber (#FFB43D) accents. Visible scanlines,
slight phosphor bloom and screen curvature, faint static noise. Everything
looks like it is being displayed on old monitoring equipment, not rendered in
3D. Flat, technical, precise, cold. No chrome, no purple, no neon gradients,
no lens flare, no glossy surfaces. No text, no letters, no numbers anywhere.

Output ONE single unified image. Do not create panels, grids, borders, or split
frames. One continuous composition filling the entire frame edge to edge.
```

### R1 — A SONDA (asset principal)
```
A small, battered deep-space probe drifting alone in absolute darkness, seen
from a slight angle. It has a wide dish antenna aimed off toward the upper
left, a boxy instrument bus wrapped in worn thermal foil, and one long thin
boom extending behind it. Its surface is pitted and scarred from decades of
micrometeorite impacts. A single faint amber indicator light glows on its body.
It is very small in a very large empty frame.
[+ bloco de estilo] Square 1:1.
```

### R2 — AVATAR / PFP
```
An extreme close-up of the probe's dish antenna seen straight on, filling almost
the entire frame — a circular parabolic dish with visible radial support struts
and a small receiver at its center. Simple, symmetrical, iconic. Must stay
instantly readable at 48x48 pixels.
[+ bloco de estilo] Square 1:1.
```

### R3 — HERO WIDESCREEN
```
An extremely wide composition of empty black space. In the far right portion of
the frame, very small, the battered probe drifts alone. A single thin faint
line traces from its antenna off toward the left edge, growing dimmer as it
goes. The entire left two-thirds of the frame is empty void, reserved for a
headline.
[+ bloco de estilo] Ultra-wide landscape 16:9.
```

### R4 — A ESTAÇÃO ABANDONADA
```
The interior of an abandoned ground control room, seen wide. Rows of consoles
and monitoring stations covered in dust sheets, chairs pushed back and left
askew, one wall dominated by a large dark display. A single monitor at the far
end is still switched on, glowing faint green in the darkness. Nobody is there.
[+ bloco de estilo] Wide landscape 16:9.
```

### R5 — OS ESTADOS DO SINAL
```
A horizontal reference sheet showing the SAME oscilloscope waveform trace
repeated four times in a row, left to right, on a black grid background.
Progressing left to right: trace 1 is pure chaotic noise with no pattern;
trace 2 shows faint periodic structure emerging from the noise; trace 3 shows
a clear repeating waveform with some interference; trace 4 is a clean sharp
stable signal with no noise at all.
[+ bloco de estilo, sem a cláusula de imagem única] Wide 16:9.
```

### R6 — A ANTENA NA TERRA
```
An enormous radio telescope dish standing alone in an empty desert at night,
seen from below at a dramatic low angle, aimed straight up at a dense starfield.
The structure is a skeletal lattice of struts and cables. There are no lights
on it, no vehicles, no people. It is clearly unmanned but still pointed at
something.
[+ bloco de estilo] Vertical 9:16.
```

### R7 — TRAJETÓRIA ORBITAL
```
A technical orbital trajectory diagram: a long curving dotted path departing
from a small circle at the lower right and sweeping outward across the frame,
passing three larger circles along the way, then continuing off the upper left
edge into empty space. Thin precise vector lines, tick marks along the path,
faint reference grid behind it. Cold and diagrammatic.
[+ bloco de estilo] Square 1:1.
```

### R8 — A ÚLTIMA PESSOA
```
A single silhouetted figure seen from behind, sitting alone at one console in a
vast dark control room, facing a wall of dead monitors. Only the one screen in
front of them is lit, casting faint green light on their shoulders. Every other
station is empty. The room extends far beyond them into darkness.
[+ bloco de estilo] Wide landscape 16:9.
```

**Nomes:** `probe-main`, `probe-dish`, `hero-wide`, `control-room`,
`signal-states`, `antenna-night`, `trajectory`, `last-operator`.

---

## 8. O que NÃO fazer

- Não inflar a contagem de ouvintes. O número real é a alma do projeto — um
  contador falso destrói a única coisa que o diferencia.
- Não fazer as mensagens decodificadas serem místicas, proféticas ou fofas.
  São telemetria seca: tensão de bateria, temperatura, contagem de partículas,
  status de instrumento. O peso está na banalidade.
- Nada de contagem regressiva falsa ou "vagas restantes".
- Não inventar holders, volume, market cap ou preço.
- Nada de chrome, roxo, neon ou gradiente — é o visual que denuncia IA.
- Disclaimer no footer: token de meme, sem utilidade, sem valor intrínseco,
  sem expectativa de retorno.
