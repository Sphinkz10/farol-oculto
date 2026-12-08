# Farol Oculto — regras da missão «Primeira travessia»

Fonte única de verdade. O motor em `src/engine` implementa exatamente isto; os números vivem em `src/data/regras.ts`.

## Premissa

A Liga Livre esconde o Farol, a base que coordena a resistência, e precisa de acender esperança suficiente ou aguentar até a caça acabar. A Hegemonia Carmesim lança sondas, lê sinais imperfeitos e move frotas para encontrar e tomar o Farol antes que a esperança se espalhe.

- **Primeira decisão:** a Liga escolhe onde esconder o Farol; a Hegemonia decide para onde enviar a primeira frota com um único sinal pouco fiável.
- **Porque cada lado quer vencer:** a Liga luta para que os sistemas da Orla voltem a governar-se; a Hegemonia acredita que só a ordem do Anel Interior evita a fome nas rotas.

## Componentes

- Mapa de 14 sistemas em 3 regiões (Anel Interior, Faixa Média, Orla), ligados por rotas.
- Cada fação tem 3 líderes com dois valores: **Comando** (dados extra em combate) e **Intriga** (dados em missões).
- Naves: um único tipo de unidade por fação.
- 4 missões por fação, reutilizáveis: cada uma pode ser usada uma vez por ronda.

## Preparação

- Hegemonia: 3 naves em Coroa Velha, 2 em Ferrum, 2 em Bastião Íris. Estes 3 sistemas são leais à Hegemonia.
- Liga: 1 nave em Fim-de-Linha e 1 em Âmbar Frio (leais à Liga) e 1 nave no Farol.
- A Liga escolhe em segredo o sistema do Farol entre os 11 sistemas que não são leais à Hegemonia.
- O baralho de sondas tem as cartas desses 11 sistemas menos a do Farol (10 cartas), baralhadas.
- Esperança começa em 0. Relógio na ronda 1.

## Ronda

### 1. Atribuição (simultânea e secreta)
Cada fação atribui líderes às suas missões, no máximo um líder por missão. Os líderes não atribuídos ficam **de reserva**. As ordens são seladas; o rival só vê quantos líderes ficaram atribuídos.

### 2. Comando (alternado, a Liga começa)
Na sua vez, cada fação faz uma ação:

- **Revelar missão:** mostra uma missão atribuída e escolhe o alvo, se tiver. Missões de *tentativa* podem ser opostas.
- **Ativar sistema:** coloca um líder de reserva num sistema e move para lá naves de **um** sistema a 1 ou 2 saltos. As naves não saem de um sistema onde esteja um líder seu nesta ronda. Se houver naves das duas fações, há combate.
- **Passar:** a fação fica de fora até ao fim desta fase. Os líderes de reserva que sobrarem ainda podem opor-se.

A fase acaba quando as duas fações passaram.

**Tentativa e oposição.** O atacante lança tantos dados quanto a Intriga do líder; cada 4–6 é um sucesso. Sem oposição, basta 1 sucesso. Se o rival opuser um líder de reserva (que fica usado), lança os dados da Intriga desse líder e o atacante precisa de mais sucessos.

**Combate.** Cada lado lança 1 dado por nave (máximo 6) mais o Comando do seu líder no sistema; o Farol junta 1 dado de escudo à Liga. Cada 5–6 destrói uma nave inimiga. Repete até um lado ficar sem naves, no máximo 3 rondas de combate; se ambos sobreviverem, o atacante recua para o sistema de onde veio. Se a Liga eliminar todas as naves da Hegemonia num combate, ganha 1 de Esperança.

**Farol.** As naves da Liga no Farol estão escondidas. Quando naves da Hegemonia entram no sistema do Farol, ele é revelado e há combate com o escudo. Se a Hegemonia ficar no sistema sem naves da Liga, toma o Farol.

### 3. Renovação (automática)
1. Os líderes regressam.
2. Chegam as naves da fila prontas nesta ronda: as da Liga vão para o Farol, as da Hegemonia para Coroa Velha (ou outro sistema leal com naves suas, se Coroa Velha cair).
3. **Sondas:** a Hegemonia tira 2 cartas do baralho de sondas; o Farol não está nesses sistemas.
4. **Sinal:** a Hegemonia recebe a região do Farol. O sinal é verdadeiro com probabilidade 2/3; se a Liga usou Despiste nesta ronda, é sempre falso.
5. **Construção:** cada fação põe na fila naves iguais ao número de sistemas leais com população (mínimo 1, máximo 3); a Liga soma 1 pelo Farol e a Hegemonia soma 2 pelas forjas do Anel. Ficam prontas na ronda seguinte.
6. O relógio avança.

## Missões

| Fação | Missão | Tipo | Alvo | Efeito |
|---|---|---|---|---|
| Liga | Propaganda | Tentativa (Intriga) | Sistema sem naves da Hegemonia | +1 Esperança; o sistema fica leal à Liga |
| Liga | Sabotagem | Tentativa (Intriga) | Sistema com naves da Hegemonia | Destrói 1 nave |
| Liga | Despiste | Tentativa (Intriga) | — | O sinal desta ronda é falso |
| Liga | Angariar | Resolução automática | — | +1 nave na fila |
| Hegemonia | Varrimento | Tentativa (Intriga) | Qualquer sistema | Revela se o Farol está no alvo ou num vizinho |
| Hegemonia | Interrogatório | Tentativa (Intriga) | — | Tira mais 1 carta de sonda |
| Hegemonia | Repressão | Tentativa (Intriga) | Sistema com naves da Hegemonia | O sistema fica leal à Hegemonia; −1 Esperança |
| Hegemonia | Mobilizar | Resolução automática | — | +2 naves na fila |

## Vitória

- **Liga:** a Esperança chega a 6, em qualquer momento, ou o Farol continua por tomar no fim da ronda 6.
- **Hegemonia:** toma o Farol.

## Equilíbrio medido

`npm run sim` (500 partidas bot veterano contra bot veterano, seeds 1–500): Liga 51 %, Hegemonia 49 %; Farol tomado em 245, Liga por esperança em 181 e por resistência em 74; 4,4 rondas em média. Histórico das variantes testadas em `ESTADO.md`.

## Informação

Cada fação vê: o mapa, as naves visíveis, a Esperança, a ronda, os seus próprios segredos e os resultados das suas sondas, sinais e varrimentos. Nunca vê o Farol rival antes de ser revelado, as naves escondidas, nem as missões do rival antes de serem reveladas.
