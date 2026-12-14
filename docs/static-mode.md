# Modo estático (dados em JSON, sem API)

Plano para o app funcionar **sem backend/Postgres**, lendo o feed GTFS do Metrofor
como JSON por cidade. O modo `api` atual continua existindo; o modo `static` é
adicionado ao lado e escolhido por variável de ambiente.

> Este arquivo vive no repo do **frontend**. O gerador dos JSON vive no repo do
> **backend** (`../backend-gtfs-metrofor`). São repos separados: commits, branches e
> mudanças de cada um são independentes. Não assumir que os dois estão no mesmo estado.

## Princípios

1. O modo `api` continua sendo o padrão (`VITE_DATA_SOURCE` ausente = `api`). O modo `static` é opt-in desde a Fase 5.
2. Cada fase é um commit/branch pequeno, com testes, lint e build verdes antes de seguir.
3. O que o backend faz hoje (SQL) é a **referência**. O modo estático devolve exatamente
   o mesmo formato de resposta.
4. Antes de cada fase: dizer o que vai ser tocado. Depois: dizer o que mudou.
5. Nada de trabalho manual repetível: o que dá para gerar/validar por script, vira script.

## Decisões tomadas

| Tema | Decisão |
|---|---|
| Onde fica o gerador | No backend (`export:static-json`), escrevendo em `../frontend-gtfs-metrofor/public/data/` (mesmo padrão do `export:sqlite`). |
| Entrada do gerador | Lê os `.txt` de `data/gtfs_metrofor/` direto, **sem Postgres**. |
| JSON gerado | Commitado no repo do frontend (build independente do backend; o diff mostra mudanças no feed). |
| Cidades | Carregar as três de uma vez no começo (são pequenas); otimizar só se precisar. |
| Fuso | Tudo em `America/Fortaleza`, em **um único helper** (ver abaixo). |
| Planejador de rota | Fora do escopo por enquanto; só se o app tiver uso. |
| Hospedagem | Decidir na Fase 7. |

### Sobre o fuso

O público é do Ceará, então não é um problema real e **não vira fase**. Mas o "agora"
não pode depender do fuso do aparelho sem querer (viajante, VPN, relógio errado): o
backend já fixa `America/Fortaleza` no SQL e o cliente faz o mesmo com `Intl`, num
helper só (uma função, poucas linhas). O frontend **já tem** esse helper em `lib/time.ts` (`nowMinutes`,
`todayISO`, `hasServiceOn`), todos fixos em `America/Fortaleza`; a Fase 3 só os reaproveita.

## Dados de referência (verificação)

Três arquivos exportados do Google Maps / site do Metrofor (KML → GeoJSON), versionados
no **backend** em `data/reference/` (o `.gitignore` ignora `data/*` mas libera essa pasta):

- `Linha Norte do VLT de Sobral.geojson` — 7 estações + linha
- `Linha Sul do VLT de Sobral.geojson` — 5 estações + linha
- `VLT do Cariri.geojson` — 9 estações + linha

Servem de **verdade de referência** para conferir `stops.txt` (nomes e coordenadas) e
os traçados em `src/data/*.json`, principalmente em Sobral, onde os dados do feed
estavam estranhos e a correção foi manual. Ver Fase 2b. Ainda não há arquivo de
referência para Fortaleza.

## Contrato do JSON (Fase 1)

Tipos em `src/static/types.ts`, validador em `src/static/validate.ts`, fixture real
(Vlt Aeroporto) em `src/static/__fixtures__/miniCity.ts`. Um arquivo por cidade em
`public/data/{fortaleza,sobral,cariri}.json`:

```
StaticCityData {
  schemaVersion: 1
  city: "fortaleza" | "sobral" | "cariri"
  cityId: "1" | "2" | "3"        // city_id do banco; não existe no GTFS
  feed:     { version, startDate, endDate }
  services: [{ serviceId, days: [seg..dom] (boolean), startDate, endDate }]   // calendar.txt
  routes:   [Route + stopCount]  // mesmos campos de GET /api/routes
  stops:    [{ stopId, stopCode, stopName, stopLat, stopLon }]
  trips:    [{ tripId, routeId, directionId, headsign, serviceId,
               stopTimes: [[stopId, "HH:MM:SS", "HH:MM:SS"], ...] }]   // em ordem de stop_sequence
}
```

Escolhas e porquês:

- **Horários como "HH:MM:SS" do feed** (não minutos): o tempo de viagem do backend é
  calculado em segundos e arredondado depois; guardar o original mantém a paridade e
  aceita 24h+.
- **Tuplas em `stopTimes`** para o arquivo ficar pequeno (~3,9 mil passagens no total).
- **`headsign` sem espaços nas pontas.** O backend já faz `TRIM` em trips/timetables,
  mas `getDirections` devolve o label cru (" Parangaba"). Na paridade (Fase 4) essa é
  uma diferença **esperada e inofensiva** (o HTML colapsa o espaço).
- **Sem `calendar_dates`** (o backend também não importa) e sem `shapes` (seguem em
  `src/data/*.json`).
- `stops` só tem as paradas usadas pela cidade; `GET /api/stops` devolve todas, então a
  Fase 4 compara depois de juntar as 3 cidades.
- O mapa rota → cidade que o gerador precisa existe hoje em `src/data/routes.json`
  (rotas 1, 2, 3, 7 → Fortaleza; 4, 5 → Sobral; 6 → Cariri).
- Rodando `validateStaticCityData` no gerador e no cliente, JSON quebrado é rejeitado cedo.

### Gerar / atualizar os JSON

```bash
# no backend
npm run download:gtfs          # opcional: baixa o feed novo
npm run export:static-json     # lê data/gtfs_metrofor, escreve ../frontend-gtfs-metrofor/public/data/*.json
```

Não usa banco. Falha (sem escrever nada válido) se a rota não estiver em `ROUTE_CITY`
(`src/static/build.ts`), se uma parada/horário estiver quebrado ou se o resultado não
passar no validador. Saída determinística: reexecutar sem mudar o feed não gera diff.
Tamanho atual: ~156 kB no total (~27 kB com gzip); totais conferem com o feed
(339 viagens, 64 paradas, 3.877 passagens).

### Resultado da validação contra a referência (histórico, feito na Fase 2b; ver a Fase 2c abaixo)

`npm run validate:reference` (casa por nome, depois por proximidade; limite de 150 m).
Só relata, **nenhum dado foi alterado**. Divergências no feed atual:

| Rota | Parada do feed | Distância do lugar oficial |
|---|---|---|
| 4 (Sobral Norte) | 53 Novo Recanto | 1955 m |
| 4 | 54 Grendene | 788 m |
| 4 | 55 Alto Da Brasilia | 225 m |
| 4 | 56 Campo Dos Velhos | 755 m |
| 4 | 57 Junco | 1244 m |
| 5 (Sobral Sul) | 60 Cohab Ii | 287 m |
| 6 (Cariri) | 48 Escola | 274 m |

Todo o resto fica a ≤ 64 m. Os nomes diferem só em grafia ("Boulevar Do Arco",
"Alto Da Brasilia" x "Alto da Brasil", maiúsculas, sem acento). Conclusão: as
coordenadas do `stops.txt` de Sobral Norte estão claramente fora do lugar. Quem desenha
essas paradas no mapa com a coordenada do feed (API ou JSON estático) as coloca errado;
corrigir isso é uma decisão à parte (não faz parte do plano do modo estático).

### Consultas (Fase 3)

`src/static/queries.ts` — funções puras que devolvem o **mesmo formato da API**; `now` é
parâmetro (padrão `new Date()`), usando os helpers de Fortaleza de `lib/time.ts`.

| Endpoint da API | Função |
|---|---|
| `GET /api/routes` → `routes` | `getRoutes(feed)` |
| `GET /api/stops` → `stops` | `getStops(feed)` |
| `GET /api/routes/:id/stops?directionId` | `getStopsByRouteId(feed, routeId, directionId)` → `{directions, stops, route}` |
| `GET /api/routes/:id/trips?directionId` | `getRouteTrips(feed, routeId, directionId, now)` (só viagens que rodam hoje) |
| `GET /api/routes/:id/travel-time` | `getTravelTime(feed, routeId, from, to, directionId, date?)` |
| `GET /api/stops/:id/timetables` | `getStopTimetables(feed, stopId, directionId?, routeId?, now, next, date?)` |

`createStaticFeed(cities)` junta os JSON das cidades num índice. Erros (404 rota/parada/
trecho sem viagem direta; 400 `from`/`to` ausentes ou iguais) viram `StaticQueryError` com
`status`, o equivalente ao erro do axios. Não portados (código morto no frontend):
`getStopById`, `getRouteById`, `check`. Grade, próximas
partidas, viagens e tempo de viagem só consideram os serviços do dia (`calendar`); `date`
("YYYY-MM-DD", padrão hoje) escolhe outro dia. `calendar_dates` (feriados) não entra.

### Paridade com a API (Fase 4)

`src/static/api.parity.test.ts` compara o módulo estático com a API real: rotas, paradas,
paradas/sentidos por linha, viagens de hoje, **todos** os pares de paradas no tempo de viagem
(com e sem sentido, ~500+ chamadas), grade e próximas partidas de **todas** as paradas (com
e sem filtro de rota, `next` padrão e 20) e os erros 400/404. Fica fora do `npm test`.

Como rodar (um comando, no **backend**):

```bash
npm run parity        # banco descartável + API na porta 3002 + testes do frontend; limpa tudo no fim
npm run parity -- --serve   # só sobe a API de paridade (Ctrl+C apaga o banco)
```

`src/scripts/parity.ts` cria o banco `gtfs_parity_tmp` no mesmo servidor do `DATABASE_URL`
(o seu banco não é tocado), importa `data/gtfs_metrofor`, sobe a API e roda
`npm run test:parity` do frontend contra ela. Assim API e JSON saem do **mesmo feed** e só a
lógica (SQL x TS) é comparada. Se um dia a execução for interrompida à força e sobrar o
banco, o próximo `npm run parity` o recria.

**Resultado (2026-12-09): 9/9 passando** — SQL e TS devolvem respostas idênticas. Diferenças
esperadas e já tratadas no teste: label de sentido sem espaços, `stop` só com os 5 campos
usados e ordem de viagens com a mesma saída (indefinida no SQL).

### ⚠️ O banco local não é igual ao feed (.txt)

Ao rodar a paridade contra o **seu banco local** (`gtfs_fortaleza`, o que a API serve hoje) as
respostas divergem, por causa dos **dados**, não da lógica:

| Diferença | Detalhe |
|---|---|
| Correções manuais de paradas (Sobral) | 53 Novo Recanto (1955 m), 54 Grendene (788 m), 55 Alto da Brasilia (225 m), 56 Campo dos Velhos (755 m), 57 Junco (1244 m), 60 Cohab II (287 m) e nomes "Cohab II/III" (o feed traz "Cohab Ii/Iii"); Parangaba 5 e 31 com ajustes de 8 e 32 m. |
| Tipo da rota | Linha Sul (rota 1): `routeType` 1 no banco, 0 no feed. |
| Banco desatualizado | `routeUrl` das 7 rotas é a versão antiga; horários do **Cariri** (26 viagens, ex.: 43→44 leva 4 min no banco e 5 no feed) e 4 viagens da Linha Sul diferem. O `.txt` (baixado em 25/11) parece mais novo. |
| Ainda errada nos dois | 48 Escola (Cariri), 274 m do lugar oficial. |

Consequência: o JSON gerado do `.txt` **não mostra o mesmo que o app mostra hoje** (paradas de
Sobral nos lugares errados, horários do Cariri diferentes). Antes de entregar o modo estático
é preciso decidir qual é a fonte da verdade (ver "Decisão pendente").

### Decisão (resolvida na Fase 2c): o JSON é uma junção

O JSON estático é a junção de três fontes, nesta ordem de autoridade:

1. **Referência do site** (`backend/data/reference/*.geojson`): nome (capitalização) e posição das
   paradas, onde existe. Hoje cobre as 3 cidades: Sobral e Cariri (arquivos por linha, do site do
   Metrofor) e Fortaleza/região metropolitana (dataset oficial: 42 estações, 4 linhas).
2. **`.txt` do feed** (`backend/data/gtfs_metrofor/`): rotas, viagens e horários.
3. **Overrides** (`ROUTE_OVERRIDES` em `src/static/enrich.ts`): o que estava corrigido à mão no banco e o
   feed não traz (hoje só `routeType` 1 na Linha Sul).

Os traçados continuam em `src/data/*.json` (os de Fortaleza são idênticos às linhas do dataset oficial;
os de Sobral e Cariri vêm dos arquivos do site). A reimportação do feed deixa de apagar correções:
o gerador as refaz sozinho.

### Fase 2c: super check e enriquecimento (2026-12-09)

`npm run validate:reference` (backend) confere, por rota: cada estação da referência tem parada no
feed (nome e distância), toda parada tem estação, **cada parada está a ≤ 100 m do traçado** e **a
sequência anda num só sentido ao longo da linha**. Mostra o feed bruto e o resultado final.

| | Feed bruto | Resultado final (JSON) |
|---|---|---|
| Divergências | 16 | **0** |
| Sobral Norte | 5 paradas a 225–1955 m, 4 fora do traçado, 2 fora de ordem | todas a 0 m, no traçado e em ordem |
| Sobral Sul | Cohab II a 287 m; parada 56 a 557 m da linha | ok |
| Cariri | 48 Escola a 274 m | ok |
| Fortaleza | traçado ok; 16 Conjunto Esperança a 176 m do oficial | ok (as 64 paradas casaram com a referência) |

O gerador (`src/static/enrich.ts`) aplica a referência assim: **coordenada** sempre da referência
(os pontos oficiais ficam sobre a linha); casamento só por proximidade só vale até 300 m;
**nome**: só capitalização/acento ("Cohab Iii" → "Cohab III", "Antonio Vieira" → "Antônio Vieira",
"Campo Dos Velhos" → "Campo dos Velhos"), e só quando a referência está em caixa mista.
Comparado com o seu banco: 61 de 64 nomes iguais; Sobral idêntico (0 m); Fortaleza e Cariri têm
paradas até 30–176 m deslocadas para o ponto oficial (a maior: 16 Conjunto Esperança, 176 m, e
48 Escola, 274 m).

**Nomes (decisão de 2026-12-09):** o nome vem da referência. Fortaleza vem em MAIÚSCULAS e é convertida
para Título (de/da/do em minúscula). Duas correções dos erros da própria referência, em `NAME_OVERRIDES`:
"Alto da Brasil" → **Alto da Brasília** (confere com a página oficial do VLT de Sobral) e
"PONTES VIERA" → **Pontes Vieira** (Av. Pontes Vieira; a página oficial não lista as estações de Fortaleza).
O sufixo do feed nas paradas duplicadas é mantido ("Parangaba - NE", "Expedicionários - AE").
Corrigidos a partir do feed: Rachel de Queiroz, Juscelino Kubitschek, Boulevard do Arco, Cohab II/III,
Expedicionários, Antônio Vieira, Esperança (era "Conjunto Esperança"), além das preposições.

A paridade (`npm run parity`) aplica as mesmas correções ao banco descartável, então API e JSON
continuam saindo dos mesmos dados.

## Baseline (Fase 0, 2026-12-09)

| Repo | Resultado |
|---|---|
| backend | `tsc --noEmit` ok; `npm test`: 3 arquivos, **25 testes passando** (banco mockado; `test:db` não rodado). |
| frontend | `npm test`: 6 arquivos, **50 testes passando**; `npm run build` ok (aviso de chunk > 500 kB e import dinâmico do maplibre, pré-existentes). |
| frontend lint | **19 erros pré-existentes**, todos em `theme-provider.tsx` e em `components/ui/{button,map,sidebar,toggle}.tsx` (shadcn/regras de react-hooks e fast-refresh). Nenhum em código do app. Meta: **não aumentar** esse número. |

Estado do working tree ao começar (não é desta tarefa, não misturar nos commits):

- backend: `README.md`, `package.json` modificados (mudanças de Docker, ainda não commitadas); `.dockerignore`, `.env.example`, `.env.production`, `CLAUDE.md`, `Dockerfile`, `docker-compose.yml` não rastreados.
- frontend: `CLAUDE.md` modificado (só uma frase de workflow; commitado junto com a Fase 0).

## Fases

Marcar `[x]` ao concluir, com o commit/branch.

- [x] **Fase 0 — baseline e este documento.** Sem mudança de código.
- [x] **Fase 1 — contrato do JSON** (`src/static/`). Formato por cidade (rotas, paradas, viagens com horários por parada, direções) e tipos TS. Atenção: `cityId` não existe no GTFS (é coluna do banco); o gerador precisa de um mapa rota → cidade. Só documentação e tipos.
- [x] **Fase 2 — gerador (backend)** (`npm run export:static-json`; JSON em `public/data/`). `export:static-json`, lê os `.txt`, escreve `public/data/{fortaleza,sobral,cariri}.json`. `trim` nos headsigns, chave sempre `stopId`. Com testes. API intacta.
- [x] **Fase 2b — validação contra referência (backend)** (`npm run validate:reference`). Script que compara paradas do feed com os GeoJSON de referência (nomes normalizados e distância entre coordenadas) e aponta divergências. Só relatório: não altera dado nenhum.
- [x] **Fase 3 — consultas puras (frontend)** (`src/static/queries.ts`, ainda não ligado ao app). Porta a lógica de `queries.ts` e dos controllers para funções TS puras, com `now` injetado: rotas, paradas da linha (viagem mais completa por sentido), viagens de hoje (`calendar`), tempo de viagem (mín/mediana/máx), grade e próximos horários. Ainda não ligado ao app. Testes portados, com casos de borda (horário > 24h, parada compartilhada de Sobral).
- [x] **Fase 4 — teste de paridade** (`npm run parity` no backend). Compara, para toda rota e parada, a resposta do módulo estático com a da API real (backend local). Rede de segurança contra divergência.
- [x] **Fase 2c — super check e enriquecimento com a referência** (`validate:reference`, `src/static/enrich.ts`).
- [x] **Fase 5 — seletor de fonte de dados.** `services/*Service.ts` despacha por `VITE_DATA_SOURCE=api|static` (padrão `api`). Hooks, componentes e tipos não mudam.
- [x] **Fase 6 — carregamento e cache.** Estratégia de fetch dos JSON, `staleTime`, helper de "agora" em Fortaleza.
- [ ] **Fase 7 — build e deploy estático.** `build:static`, `base` do Vite, hospedagem, GitHub Action opcional para regenerar JSON quando o feed mudar.
- [ ] **Fase 8 — documentação.** Atualizar os dois `CLAUDE.md` e READMEs; remover código morto só se o dual-mode estiver estável.

## Riscos a vigiar

- Divergência entre as duas implementações (SQL vs TS) — Fase 4 existe para isso.
- Horários após 24:00 devem ser aceitos no parse.
- Rotas sem shape continuam sendo descartadas por `useCompleteRoutes` (comportamento atual).
- Atualizar o feed passa a exigir regenerar o JSON e fazer deploy.
- Dados conhecidos do feed (ver `todo.txt`): `service_id` único, feriados só de 2025, paradas duplicadas em estações de integração (Parangaba), nomes repetidos entre cidades — sempre chavear por `stopId`.

### Fase 6: carregamento e cache (2026-12-09)

- As 3 cidades (~152 kB no total, ~25 kB com gzip) são baixadas **uma vez por sessão, em paralelo**, e validadas; o resultado fica em memória (`getStaticFeed`). Se o download falhar, a próxima consulta tenta de novo (e o erro aparece na tela como nos erros da API).
- O download **começa antes do primeiro render** (`prefetchStaticFeed` em `main.tsx`), só no modo estático.
- `useRoutes` e `useStops` usam `staleTime: Infinity` no modo estático (dados em memória, não mudam na sessão). No modo `api` nada mudou.
- Horários "agora", data de hoje e próximos trens continuam sendo calculados no cliente (`lib/time.ts`, fuso de Fortaleza); a atualização do JSON vem de um novo deploy (Fase 7).
