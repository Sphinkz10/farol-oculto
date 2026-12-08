// Regras v2: controlo de sistemas e progresso dos planos secretos. Funciona sobre o estado ou sobre a vista
// do próprio dono (os planos de cada lado só dependem do que esse lado vê).
import { Faction, PLANS, PlanDef, PlanId, other, traitOf, TraitId } from '../data/regras';
import { MapDef, topo } from '../data/mapas';

export interface RoundStats { kills: number; ok: { m: string; t: string | null }[] }
export const blankRS = (): Record<Faction, RoundStats> => ({ liga: { kills: 0, ok: [] }, heg: { kills: 0, ok: [] } });
export interface PlanCtx { map?: MapDef; closed?: string[]; ships: Record<string, Record<Faction, number>>; loyalty: Record<string, Faction | null>; rs?: Record<Faction, RoundStats> }

export const PLAN: Record<string, PlanDef> = Object.fromEntries(PLANS.map(p => [p.id, p]));
/** Controla: tem naves e o rival não, ou o sistema é leal e o rival não tem lá naves. */
export const controls = (x: PlanCtx, f: Faction, id: string) => x.ships[id][other(f)] === 0 && (x.ships[id][f] > 0 || x.loyalty[id] === f);
export const withTrait = (x: PlanCtx, t: TraitId) => topo(x).ids.filter(id => traitOf(id) === t);

export function planProgress(x: PlanCtx, id: PlanId): { have: number; need: number } {
  const T = topo(x); const ids = T.ids; const rs = x.rs ?? { liga: { kills: 0, ok: [] }, heg: { kills: 0, ok: [] } };
  const inRegion = (r: string) => ids.filter(i => T.sys[i].region === r);
  const ctl = (f: Faction, list: string[]) => list.filter(i => controls(x, f, i)).length;
  const okIn = (f: Faction, pred: (o: { m: string; t: string | null }) => boolean) => rs[f].ok.filter(pred).length;
  switch (id) {
    case 'faixa': return { have: ctl('liga', inRegion('media')), need: 2 };
    case 'golpe': return { have: rs.liga.kills, need: 2 };
    case 'rede': return { have: ids.filter(i => x.loyalty[i] === 'liga').length, need: 5 };
    case 'palacio': return { have: okIn('liga', o => !!o.t && T.sys[o.t].region === 'interior'), need: 1 };
    case 'estaleiro': return { have: ctl('liga', withTrait(x, 'estaleiro')), need: withTrait(x, 'estaleiro').length };
    case 'antena': return { have: ctl('liga', withTrait(x, 'antena')), need: 1 };
    case 'frentes': return { have: ids.filter(i => x.ships[i].liga > 0).length, need: 3 };
    case 'revolta': return { have: ctl('liga', withTrait(x, 'santuario')), need: 1 };
    case 'ordem': return { have: ctl('heg', inRegion('interior')), need: inRegion('interior').length };
    case 'mao': return { have: okIn('heg', o => o.m === 'repressao'), need: 1 };
    case 'cerco': return { have: inRegion('orla').filter(i => x.ships[i].heg > 0).length, need: 1 };
    case 'caca': return { have: rs.heg.kills, need: 2 };
    case 'vigilancia': return { have: ctl('heg', withTrait(x, 'antena')), need: 1 };
    case 'industria': return { have: ctl('heg', withTrait(x, 'estaleiro')), need: withTrait(x, 'estaleiro').length };
    case 'varredura': return { have: okIn('heg', o => o.m === 'varrimento'), need: 1 };
    case 'ocupacao': return { have: ids.filter(i => x.loyalty[i] === 'liga' && x.ships[i].heg > 0).length, need: 1 };
  }
}
export const planDone = (x: PlanCtx, id: PlanId) => { const p = planProgress(x, id); return p.have >= p.need; };
