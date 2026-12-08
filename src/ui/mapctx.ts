// Mapa da partida em curso, para a interface. O ecrã de jogo atualiza-o antes de desenhar os filhos.
import { MapDef, Topo, topo } from '../data/mapas';
let cur: Topo = topo();
export function setMap(v: { map?: MapDef; closed?: string[] }) { cur = topo(v); }
export const M = () => cur;
