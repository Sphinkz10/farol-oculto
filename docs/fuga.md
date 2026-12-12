# A Fuga do Farol: fatia vertical

Documento de design completo: https://claude.ai/artifact/DF1MVvijxHwmAeGAEyVaTm

## O que está feito (dezembro 2026)
- **Mapa de setores** (`src/fuga/run.ts`): 5 camadas (4 escolhas e o Bloqueio). Nós: patrulha, elite, encontro, estaleiro, mercado, tempestade, bloqueio. Cada salto gasta 1 de combustível; sem combustível custa 2 de casco.
- **Recursos**: casco 10, combustível 4, créditos 5, esperança.
- **Cartas** (`src/data/cartas.ts`, motor em `game.ts`): 14 cartas (4 de base, 8 de líderes, 2 raras). Energia 3 por ronda, compra de 4. Tipos: Manobra, Truque, Missão, Reação. Melhoradas no estaleiro custam menos 1; moral alta −1, moral baixa +1.
- **Objetivos** por partida: aguentar N rondas ou levar o Farol à saída (o Farol começa a 2+ saltos e move-se com Saltar).
- **Tripulação**: moral e ferimentos; à terceira ferida o líder cai e as cartas dele saem do baralho.
- **6 encontros** com escolhas e custos escondidos (`src/fuga/encontros.ts`).
- **O Caçador** Idris Kael (`src/fuga/cacador.ts`): conta hábitos (esconder na Orla, Saltar, Truques). À terceira vez ganha uma contra-medida (Olhos na Orla, Rasto Quente, Contra-Espionagem). Sobe de posto quando te vence, leva cicatrizes quando perde. Persiste entre fugas.
- **Cenas**: salto em hiperespaço entre nós, fala do Caçador antes de elite e Bloqueio, câmara que se aproxima nos combates.

## Equilíbrio (bot de cartas contra bot veterano, `scripts/sim-fuga.ts`)
- Fuga ganha 46% · partidas ganhas 69% · Bloqueio 48% · patrulhas 79%.
- Sem cartas: fuga 39%, patrulhas 36%. As cartas pesam, como devem.
- Alavancas: sondas extra da Hegemonia por nó (`probes`), posto do Caçador (naves na capital), perda de casco (4, ou 5 se o Farol for tomado).

## Por fazer
- Arte pintada por IA (à espera de autorização para gastar créditos do Figma).
- A Caçada (lado da Hegemonia), mais setores, música em camadas, fuga da semana.
