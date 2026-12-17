# KEEPALIVE

Site em tempo real em que os visitantes mantêm viva, juntos, a transmissão de uma sonda fictícia. Quando há gente suficiente conectada ao mesmo tempo, a mensagem é decodificada e arquivada. Foi criado como site de uma memecoin.

![Estação do KEEPALIVE com o sinal e o número de ouvintes](docs/tela.webp)

## Como funciona

- **Presença real.** O número de ouvintes é o número de WebSockets abertos. Nada é inflado.
- **Um Durable Object coordena tudo.** Ele usa a API de hibernação de WebSocket, para não gastar recursos com conexões paradas.
- **Conexões mortas são removidas.** O cliente manda um sinal a cada 15 segundos; sem resposta por 45 segundos, a conexão cai.
- **Limite de 4 conexões por IP.**
- **O histórico fica no SQLite do Durable Object.**
- **Som e gráficos são gerados no navegador**, com Web Audio e canvas, e respeitam `prefers-reduced-motion`.

## Tecnologias

React 19, TypeScript, Vite, Tailwind CSS v4, Cloudflare Workers e Durable Objects.

## Rodar

```sh
npm install
npm run dev
```

Para testar a decodificação com poucas abas, crie um arquivo `.dev.vars`:

```
DECODE_THRESHOLD=6
TRANSMISSION_SECONDS=2
```

## Onde está cada parte

| Arquivo | Função |
|---|---|
| `worker/index.ts` | Durable Object: conexões, contagem e arquivo de mensagens |
| `src/lib/useStation.ts` | Conexão do navegador com a estação |
| `src/components/` | Osciloscópio, radar, medidores e painéis |
| `src/lib/audio.ts` | Som gerado no navegador |
