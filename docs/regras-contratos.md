# Rotas de Contrato — Guerra de Fações e Cada um por si

Motor em `src/engine/contratos.ts`; números em `C_RULES`.

## Premissa
Depois da caça ao Farol, as rotas ficaram sem dono. Frotas de várias fações disputam contratos de carga: quem entregar mais ganha a Orla.

## Lugares
- **Guerra de Fações:** 3 ou 4 fações (Liga Livre, Hegemonia, Corsários da Cinza, Guilda Mercante), com 1 ou 2 frotas cada; 6 amigos jogam em três duplas, 8 em quatro duplas. Pontos somados por fação.
- **Cada um por si:** 3 a 8 frotas, cada uma sozinha.

## Ronda (6 rondas)
1. **Ordens secretas e simultâneas.** Cada frota escolhe um destino a até 2 saltos e uma postura: *Comércio* ou *Ataque*.
2. **Movimento.** Todas as frotas chegam ao destino.
3. **Combate.** Cada frota em Ataque luta contra a frota inimiga mais forte no mesmo sistema (exceto fações em tréguas). Um dado por nave, 5–6 destrói uma nave. Uma frota sem naves é afundada: a carga fica à deriva nesse sistema e a frota volta a casa com 2 naves.
4. **Entregas e cargas.** Quem chega ao destino da sua carga ganha os pontos do contrato (distância + 1). Quem está vazio num sistema com contrato carrega o de maior valor. Disputa: mais naves, depois lugar mais baixo.
5. **Reforços.** +1 nave por frota (máximo 6). Aparecem contratos novos.

## Traços (só na Guerra de Fações)
| Fação | Traço |
|---|---|
| Liga Livre | Move até 3 saltos |
| Hegemonia | +1 dado em combate |
| Corsários da Cinza | Ao afundar um cargueiro, rouba a carga |
| Guilda Mercante | +1 ponto por entrega |

## Tréguas (só na Guerra de Fações)
Uma fação propõe, a outra aceita. Dura 2 rondas e impede combate entre as duas. Só as fações envolvidas veem a proposta e a trégua.

## Vitória e desempate
Mais pontos ao fim da ronda 6. Desempate, por esta ordem: entregas, naves, lugar mais baixo. É determinístico e mostrado no ecrã final.

## Informação
Posições, naves, cargas e contratos são públicos. As ordens ficam secretas até todas estarem dadas; cada um vê apenas quem já deu ordem.
