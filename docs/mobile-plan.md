# Plano mobile

Premissa: o app é pequeno e estático, então a melhor versão mobile é a que **reaproveita o app
web** em vez de reescrevê-lo. Só avançar de etapa se a anterior se mostrar insuficiente.

## Números que sustentam a decisão (medidos em 2026-12-11)

| Item | Tamanho |
|---|---|
| Dados das 3 cidades (`public/data/*.json`) | ~154 KB brutos, **~26 KB** com gzip |
| JS do app (inclui MapLibre) | 1,78 MB bruto, **~515 KB** com gzip |
| CSS | ~26 KB com gzip |
| Tiles do mapa (OpenFreeMap) | varia com o zoom e o pan; é a maior parte do consumo |

Conclusão: os dados são minúsculos, então **não precisa de SQLite**. SQLite só se justifica em
feeds grandes (ônibus de Fortaleza, por exemplo).

## Etapas

### 1. PWA (primeiro, e talvez o único)
O app abre pelo link, sem loja, e pode ser "instalado" na tela inicial. É o que combina com
"nem precisa instalar".

- `vite-plugin-pwa`: manifest (nome, ícones 192/512, `theme_color`) + service worker.
- Cache do app shell e dos `data/*.json` (funciona offline para horários).
- Estratégia de atualização: avisar "nova versão disponível" quando o service worker mudar.
- Mapa offline: os tiles não entram no cache automaticamente. Opções: cachear os tiles já
  vistos (limitado) ou, mais tarde, um arquivo PMTiles só de Fortaleza/Sobral/Cariri.
- Limitações: no iOS a instalação é manual (Compartilhar → Adicionar à Tela de Início) e o
  armazenamento do Safari pode ser limpo se o app ficar sem uso.

### 2. Capacitor (só se quiser loja ou recursos nativos)
Empacota o **mesmo app web** em Android/iOS. O `maplibre-gl` (JS) continua funcionando dentro
da WebView, sem biblioteca nativa.

- Dificuldade: instalar Android Studio, assinar o app e, para iOS, ter um Mac ou um runner
  macOS na CI. Taxas: Google Play ~US$25 (única), Apple ~US$99/ano.
- Ganhos: presença nas lojas, notificações push confiáveis no iOS, geolocalização nativa.
- Manter `VITE_DATA_SOURCE=static` e embutir os JSON no pacote (funciona sem rede).

### 3. React Native / Expo (último recurso)
Exige **reescrever toda a interface** (o app atual é React DOM + Tailwind + shadcn). O mapa usa
`@maplibre/maplibre-react-native`, que tem código nativo: não roda no Expo Go e precisa de
*development build* (EAS Build ou build local) com config plugin. A parte de dados
(`src/static/*`, `lib/time.ts`) é TypeScript puro e dá para reaproveitar. Só vale se a
experiência nativa for decisiva; para este app, não parece.

## Decisão de dados no mobile

- Agora: JSON estático (como no web).
- Se entrar a Etufor/Arce e o volume crescer: SQLite local (expo-sqlite no RN ou
  `@capacitor-community/sqlite`) gerado pelo mesmo pipeline, atualizado por download do arquivo
  novo. O contrato das consultas (`queries.ts`) fica igual.

## Pontos de atenção

- Dados móveis: o JS (~515 KB gzip) e os JSON são baixados uma vez e ficam em cache (os arquivos
  têm hash no nome). O consumo recorrente vem dos tiles do mapa.
- Mapa: o estilo do OpenFreeMap é gratuito, sem chave; leia os termos de uso se o tráfego crescer.
- Se o app crescer para "planejador de rota", reavaliar (API ou cálculo no cliente).

## Checklist do MVP → PWA

- [ ] Ícones e `manifest`
- [ ] `vite-plugin-pwa` com cache de `data/*.json`
- [ ] Teste de instalação no Android (Chrome) e iOS (Safari)
- [ ] Teste offline (modo avião) com horários de uma estação
- [ ] Aviso de nova versão
