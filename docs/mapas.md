# Mapas

Escolhe-se no ecrã de modo e nas definições da sala. Vale para os três modos. O treino usa sempre o Clássico.

- **Galáxia nova** (por omissão): gerada a partir da semente da partida. Há três formas: bandas, bandas invertidas e anel, com a capital no centro. As rotas formam um grafo de Gabriel, por isso não passam por cima de planetas. Não há atalhos do Anel Interior para a Orla e os nomes não se sobrepõem.
- **Nebulosa Partida**: um rio de gás corta a galáxia ao meio. Cinco rotas atravessam-no; no início de cada ronda a tempestade fecha 3 delas, sem nunca isolar nenhum sistema. Duas pontes (Trono de Vidro–Sentinela e Cova da Lua–Seara Alta) estão sempre abertas.
- **Clássico**: o mapa original.

## Equilíbrio
Os 14 lugares têm o mesmo papel em todos os mapas: a capital, as bases da Hegemonia, as partidas da Liga, a população e a lealdade não mudam. Numa Galáxia nova os papéis são atribuídos aos pontos de forma a que:
- a soma das distâncias de cada esconderijo à base da Hegemonia mais próxima fique entre 18 e 20 (no Clássico é 20);
- a soma das distâncias da capital aos esconderijos não passe de 29 (no Clássico é 30);
- toda a Orla fique a pelo menos 3 saltos da capital.

Medido com bots, 400–500 partidas por linha (percentagem de vitórias da Liga):

| Mapa | Base | Sangue Novo |
|---|---|---|
| Clássico | 52 % | 45 % |
| Nebulosa Partida | 46 % | 46 % |
| Galáxia nova | 55 % | 49 % |

Ferramenta: `npx vite-node scripts/sim-mapas.ts 400`.

## Compatibilidade
Partidas guardadas antes dos mapas não têm `map` no estado e continuam no Clássico.
