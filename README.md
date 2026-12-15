# Trens BR – horários e linhas

Mapa e horários do transporte sobre trilhos: Fortaleza, Sobral e Cariri (Metrofor, Ceará) e
Recife (CBTU). Projeto independente, sem vínculo com as operadoras.

- Mapa com as linhas e estações de cada cidade
- Busca por linha ou estação e botão "estação perto de mim"
- Próximos trens e grade de horários por estação (em horário de Fortaleza)
- Itinerário da linha, por sentido, e tempo de viagem
- Tema claro/escuro; funciona no celular (painel inferior) e no desktop (painel lateral)

## Como funciona

É um app estático: não há backend em produção. O feed GTFS do Metrofor é convertido em um
JSON por cidade (`public/data/{fortaleza,sobral,cariri}.json`) e o navegador faz as consultas
(`src/static/queries.ts`). O modo com API (backend separado) ainda existe, mas não é o padrão
de produção.

Stack: React 19, TypeScript, Vite, Tailwind v4, MapLibre GL (mapa base do OpenFreeMap),
TanStack Query, Vitest.

## Rodando localmente

```bash
npm install
npm run dev
```

Crie um `.env` (ele não vai para o Git):

```env
# "static" lê public/data/*.json; qualquer outro valor (ou ausente) usa a API
VITE_DATA_SOURCE=static
# Só no modo api: URL do backend GTFS
# VITE_API_URL=http://localhost:3000
```

Outros comandos: `npm test`, `npm run lint`, `npm run build`, `npm run test:parity`
(compara o modo estático com a API real; exige o backend no ar).

## Deploy (Vercel)

Defina `VITE_DATA_SOURCE=static` em Project Settings → Environment Variables. Variáveis `VITE_*`
entram no build, então mudar o valor exige um novo deploy. O `vercel.json` só define o cache de
`/data/*`.

## Dados

- Feed GTFS do Metrofor, licença
  [Creative Commons Attribution (CC BY)](https://opendefinition.org/licenses/cc-by/).
  Os JSON em `public/data/` são derivados dele (com correções e dados de referência), então a
  atribuição continua valendo.
- `public/data/itdp.json` (cidades sem GTFS, ainda sem tela no app): mapa de transporte de média
  e alta capacidade do ITDP Brasil (MobiliDADOS 2025).
- Mapa base: © OpenStreetMap contributors, via OpenFreeMap e OpenMapTiles.
- Os JSON são gerados pelo repositório do backend (`npm run export:static-json`). Detalhes do
  formato e das decisões em [`docs/static-mode.md`](docs/static-mode.md).

## Apoie

Se o app te ajuda, dá para apoiar a hospedagem pela janela "Sobre e fontes" dentro do app.

## Licença

A definir. Enquanto não houver um arquivo `LICENSE`, valem os direitos autorais padrão sobre o
código. Os dados seguem a licença do feed original (CC BY).
