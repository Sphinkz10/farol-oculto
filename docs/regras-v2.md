# Farol Oculto — Regras, versão 2

A v2 dá mais peso a cada decisão e explica-se a si própria. O resto das regras está em docs/regras.md.

## Meta
- **Liga:** chega a 10 de Esperança (11 com Sangue Novo) ou mantém o Farol por tomar até ao fim da ronda 6.
- **Hegemonia:** toma o Farol.

A meta de Esperança subiu de 6 para 10 porque a Liga tem agora mais fontes de Esperança: planos e Santuário.

## A ronda em 3 passos
1. **Planear:** em segredo, líderes em missão ou de reserva.
2. **Agir:** à vez, revelar missões, mover naves com um líder de reserva, opor-se, passar.
3. **Balanço:** contam-se os planos, os Estaleiros dão naves, chegam reforços, sondas e sinal.

## Controlo
Controlas um sistema quando tens lá naves e o rival não, ou quando o sistema te é leal e o rival não tem lá naves.

## Poderes dos planetas
São 8 sistemas, sempre os mesmos lugares em todos os mapas:

| Poder | Onde (lugar) | Efeito |
|---|---|---|
| Estaleiro | Ferrum (base da Hegemonia), Vau | +1 nave por ronda a quem o controla |
| Antena | Nadir, Vigília | Hegemonia: +1 sonda por ronda. Liga: o sinal dessa ronda sai baralhado |
| Fortaleza | Bastião Íris, Cinza Alta | Quem defende lança +2 dados |
| Santuário | Marés | Propaganda +2 Esperança; Repressão −2 |
| Grutas | Rocha Calma | O Varrimento nunca encontra lá o Farol |

O Farol escondido não ativa poderes, porque isso o denunciaria. Os efeitos da Hegemonia são calculados com o que ela vê. Se os reforços de um Estaleiro chegarem a um Farol escondido, ele é descoberto e há combate.

## Planos secretos
- Cada lado tem 2 planos, tirados de um baralho de 8.
- No balanço, cada lado cumpre no máximo 1 plano, revela-o e tira outro do baralho.
- Recompensa da Liga: +1 Esperança.
- Recompensa da Hegemonia: −1 Esperança e 1 sonda.

**Liga:** Bandeira na Faixa (2 sistemas da Faixa Média), Golpe de mão (2 naves destruídas na ronda), Rede de apoio (5 leais), Fogo no palácio (missão ganha no Anel Interior), Estaleiros livres (os 2), Ouvidos no céu (uma Antena), Três frentes (naves em 3 sistemas), Revolta (o Santuário).

**Hegemonia:** Ordem no Interior (os 4), Mão de ferro (Repressão ganha), Cerco à Orla (naves na Orla), Caçada (2 naves destruídas), Vigilância (uma Antena), Indústria (os 2 Estaleiros), Varredura (Varrimento ganho), Ocupação (naves num sistema leal à Liga).

## Ajudas (desligáveis na pausa)
- **Sempre visíveis:** a faixa "Meta" com os planos e o progresso, os poderes no mapa e o passo da ronda no título.
- **Probabilidades:** chance de sucesso de cada missão (sem e com oposição) e de vitória em combate. São exatas, calculadas por binomial.
- **Botão «?»:** a jogada que o bot veterano faria com a tua vista, explicada em linguagem simples, com "Fazer isto".

## Equilíbrio (bots veteranos, 300 partidas por linha, % de vitórias da Liga)
| Mapa | Base | Sangue Novo |
|---|---|---|
| Clássico | 53 % | 56 % |
| Nebulosa Partida | 50 % | 42 % |
| Galáxia nova | 51 % | 52 % |

Ferramentas: `scripts/sim-mapas.ts` (equilíbrio) e `scripts/sim-v2.ts` (como se ganha, que planos se cumprem).

## Compatibilidade
Partidas começadas antes da v2 não têm planos e continuam com as regras antigas até ao fim.
