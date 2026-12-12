// Encontros entre saltos: uma cena curta, 2 ou 3 escolhas, preços à vista e alguns escondidos.
import type { Run } from './run';
import { addCard, addCrew, hasCrew, moral, wound } from './run';

export interface Choice { label: string; cost?: string; need?: (r: Run) => boolean; needText?: string; apply: (r: Run, rnd: () => number) => string }
export interface Encounter { id: string; title: string; text: string; scene: string; choices: Choice[] }

export const ENCOUNTERS: Encounter[] = [
  { id: 'refugiados', scene: 'refugiados', title: 'Refugiados de Cinza',
    text: 'Uma nave de colonos foge do bloqueio de Cinza. Pedem para se juntar ao comboio. Mais gente a bordo é mais combustível gasto, e mais olhos a olhar para o Farol.',
    choices: [
      { label: 'Acolhê-los', cost: '−1 combustível', need: r => r.comb >= 1, apply: r => { r.comb -= 1; r.hope += 2; moral(r, 'mira', +1); return 'Os colonos cantam no porão. Esperança +2 e a Mira ficou de moral alta.'; } },
      { label: 'Dar-lhes mantimentos', cost: '−2 créditos', need: r => r.cred >= 2, apply: r => { r.cred -= 2; r.hope += 1; return 'Seguem viagem com mantimentos para uma semana. Esperança +1.'; } },
      { label: 'Seguir viagem', apply: r => { moral(r, 'mira', -1); return 'Ninguém diz nada na ponte. A Mira ficou de moral baixa.'; } },
    ] },
  { id: 'informador', scene: 'informador', title: 'O informador',
    text: 'Um contrabandista diz conhecer as ordens do Caçador. Quer pagamento adiantado e não olha ninguém nos olhos.',
    choices: [
      { label: 'Pagar', cost: '−3 créditos', need: r => r.cred >= 3, apply: r => { r.cred -= 3; addCard(r, 'rota-fantasma'); return 'As ordens eram verdadeiras. Ganhaste a carta Rota Fantasma.'; } },
      { label: 'Ameaçá-lo', needText: 'Precisa do Bento', need: r => hasCrew(r, 'bento'), apply: (r, rnd) => { if (rnd() < 0.55) { r.cred += 4; return 'O Bento sabe ser convincente. +4 créditos.'; } r.hunter.rank = Math.min(3, r.hunter.rank + 1); return 'O informador fugiu e avisou o Caçador, que subiu de posto.'; } },
      { label: 'Recusar', apply: () => 'Deixaste-o a falar sozinho na doca.' },
    ] },
  { id: 'destrocos', scene: 'destrocos', title: 'Destroços da Vigília',
    text: 'Os restos de uma estação de escuta flutuam numa nuvem de gelo. Há sinais de carga intacta, e de minas antigas.',
    choices: [
      { label: 'Revistar', cost: 'arrisca 2 de casco', apply: (r, rnd) => { if (rnd() < 0.5) { const c = rnd() < 0.5 ? 'eclipse' : 'frota-escondida'; addCard(r, c); return `Carga intacta! Ganhaste a carta rara ${c === 'eclipse' ? 'Eclipse' : 'Frota Escondida'}.`; } r.casco -= 2; return 'Uma mina rebentou junto ao casco. −2 de casco.'; } },
      { label: 'Marcar no mapa e vender a posição', apply: r => { r.cred += 2; return 'Um sucateiro pagou pela posição. +2 créditos.'; } },
    ] },
  { id: 'estacao', scene: 'estacao', title: 'Estação abandonada',
    text: 'Uma estação de reparação da Liga, vazia há anos. As gruas ainda funcionam, e os armazéns também têm coisas para levar.',
    choices: [
      { label: 'Reparar o Farol', cost: '−2 créditos', need: r => r.cred >= 2, apply: r => { r.cred -= 2; r.casco = Math.min(r.cascoMax, r.casco + 3); return 'Placas novas no casco. +3 de casco.'; } },
      { label: 'Saquear os armazéns', apply: (r, rnd) => { r.cred += 3; if (rnd() < 0.35) { const v = wound(r); return `+3 créditos, mas um teto cedeu${v ? ` e ${v} ficou ferido` : ''}.`; } return '+3 créditos sem incidentes.'; } },
    ] },
  { id: 'mensagem', scene: 'mensagem', title: 'Uma mensagem do Caçador',
    text: 'O canal aberto acende-se. O Caçador quer falar contigo, e sabe exatamente onde estás.',
    choices: [
      { label: 'Desafiá-lo', cost: 'o Caçador sobe de posto', apply: r => { r.hunter.rank = Math.min(3, r.hunter.rank + 1); r.hope += 3; for (const c of r.crew) if (!c.fallen) c.moral = 'alta'; return 'A tripulação ouviu tudo. Esperança +3 e moral alta para todos, mas o Caçador subiu de posto.'; } },
      { label: 'Mandar-lhe um eco falso', needText: 'Precisa da Mira', need: r => hasCrew(r, 'mira'), apply: r => { const c = r.hunter.counters.pop(); return c ? 'O Caçador mordeu o isco e esqueceu um dos teus hábitos.' : (addCard(r, 'falso-farol'), 'O eco ficou no arquivo. Ganhaste mais um Falso Farol.'); } },
      { label: 'Desligar o canal', apply: () => 'Silêncio na ponte.' },
    ] },
  { id: 'deriva', scene: 'deriva', title: 'Uma cápsula à deriva',
    text: 'Uma cápsula de salvamento pede socorro. Lá dentro há alguém que conhece bem os estaleiros da Orla.',
    choices: [
      { label: 'Resgatar', cost: '−1 combustível', need: r => r.comb >= 1, apply: r => { r.comb -= 1; const who = !hasCrew(r, 'saul') ? 'saul' : !hasCrew(r, 'nadia') ? 'nadia' : null; if (who && addCrew(r, who)) return who === 'saul' ? 'O Saul junta-se à tripulação, com as cartas dele.' : 'A Nadia junta-se à tripulação, com as cartas dela.'; r.cred += 3; return 'Era um mecânico agradecido. +3 créditos.'; } },
      { label: 'Deixar a cápsula', apply: () => 'O sinal foi ficando mais fraco atrás de vocês.' },
    ] },
];
export const ENC: Record<string, Encounter> = Object.fromEntries(ENCOUNTERS.map(e => [e.id, e]));
