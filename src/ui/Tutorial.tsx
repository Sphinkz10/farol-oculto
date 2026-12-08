// Treino guiado: uma partida a sério em que a Lume pede uma ação de cada vez e só avança quando a fizeres.
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View } from '../engine/game';
import { Faction } from '../data/regras';
import { Lume } from './art';

export interface TutCtx { view: View; me: Faction; ov: string | null; myTurn: boolean; sel: string | null }
interface Step { id: string; title: string; text: string; target?: string; when: (c: TutCtx) => boolean; done?: (c: TutCtx) => boolean; button?: string; top?: boolean }

const moved = (c: TutCtx) => c.view.log.some(e => e.kind === 'mover' && e.faction === c.me && e.round === c.view.round);
export const STEPS: Step[] = [
  { id: 'ola', title: 'Bem-vindo à ponte', text: 'És a Liga Livre. Escondes o Farol, a base da resistência, e tens de o manter vivo 6 rondas ou acender a Esperança da Orla. A Hegemonia vai caçá-lo.', when: c => c.view.phase === 'farol', button: 'Vamos a isso' },
  { id: 'esconder', title: 'Esconde o Farol', text: 'Toca em Rocha Calma, em baixo, na Orla: é longe da capital inimiga e tem grutas que o escondem melhor. Depois toca em «Esconder».', target: '.board', when: c => c.view.phase === 'farol', done: c => c.view.phase !== 'farol', top: true },
  { id: 'meta', title: 'A tua meta', text: 'Esta faixa diz sempre o que tens de fazer. Em baixo estão os teus 2 planos secretos: cumpre um e ganhas +1 de Esperança no fim da ronda.', target: '.goal-strip', when: c => c.view.phase === 'assign' && c.view.round === 1 && !c.ov, button: 'Percebi' },
  { id: 'planear', title: '1 · Planear em segredo', text: 'Cada ronda começa com ordens secretas. Toca em «Atribuir líderes».', target: '.actions', when: c => c.view.phase === 'assign' && !c.view.sealed[c.me] && c.ov !== 'assign', done: c => c.ov === 'assign' || c.view.sealed[c.me] },
  { id: 'mira', title: 'Uma missão para a Mira', text: 'Toca na Mira (Intriga 3: lança 3 dados) e depois em Propaganda. A Ilda e o Bento ficam de reserva para mover naves. No fim, «Selar ordens».', target: '.sheet', when: c => c.ov === 'assign', done: c => c.view.sealed[c.me] },
  { id: 'revelar', title: '2 · A tua vez de agir', text: 'Agora jogam à vez. Toca em «Revelar missão» para tentar a Propaganda.', target: '.actions', when: c => c.myTurn && !c.view.revealed.includes('propaganda') && c.ov !== 'reveal' && Object.keys(c.view.myOrders).includes('propaganda'), done: c => c.ov === 'reveal' || c.view.revealed.includes('propaganda') },
  { id: 'alvo', title: 'Escolhe o alvo', text: 'Escolhe um sistema sem naves inimigas. O número grande é a hipótese de sucesso; se a Hegemonia se opuser, baixa.', target: '.sheet', when: c => c.ov === 'reveal', done: c => c.view.revealed.includes('propaganda') },
  { id: 'mover', title: 'Mover naves', text: 'Os sistemas com anel azul a rodar são onde podes levar naves. Toca num, depois em «Mover naves para aqui», escolhe quem comanda e confirma.', target: '.board', when: c => c.myTurn && c.view.revealed.includes('propaganda') && !moved(c) && c.view.round === 1, done: c => moved(c) || c.view.round > 1, top: true },
  { id: 'passar', title: 'Passar', text: 'Quando não quiseres fazer mais nada, toca em «Passar». A ronda acaba quando os dois lados passam.', target: '.actions', when: c => c.myTurn && moved(c) && c.view.round === 1, done: c => c.view.passed[c.me] || c.view.round > 1 },
  { id: 'balanco', title: '3 · Balanço', text: 'No fim da ronda contam-se os planos, os Estaleiros dão naves, chegam reforços e a Hegemonia lança sondas à procura do Farol. Tudo aparece no registo.', target: '.ticker', when: c => c.view.round === 2 && !c.ov, button: 'Continuar' },
  { id: 'ajudas', title: 'Agora é contigo', text: 'O botão «?» sugere uma jogada e explica porquê, e as percentagens mostram o risco. Joga esta partida até ao fim. Boa sorte, Comandante.', target: '.hint-btn', when: c => c.view.round === 2 && !c.ov, button: 'Jogar' },
];

/** Passo atual do treino; avança sozinho quando a ação pedida acontece. */
export function useTutorial(on: boolean, ctx: TutCtx, onFinish?: () => void) {
  const [i, setI] = useState(() => { try { return Number(localStorage.getItem('farol-tut') ?? 0); } catch { return 0; } });
  const save = (n: number) => { setI(n); try { localStorage.setItem('farol-tut', String(n)); } catch { /* */ } if (n >= STEPS.length) onFinish?.(); };
  const s = on ? STEPS[i] : undefined;
  useEffect(() => { if (s?.done?.(ctx)) save(i + 1); });
  // um passo que já ficou para trás (a partida avançou) salta-se
  useEffect(() => { if (s && !s.button && !s.when(ctx) && s.done && ctx.view.round > 1 && i < STEPS.findIndex(x => x.id === 'balanco')) save(STEPS.findIndex(x => x.id === 'balanco')); });
  const visible = !!s && s.when(ctx);
  return { step: visible ? s : undefined, index: i, total: STEPS.length, next: () => save(i + 1), skip: () => save(STEPS.length) };
}
export function resetTutorial() { try { localStorage.setItem('farol-tut', '0'); } catch { /* */ } }

/** Caixa da Lume, colocada longe do elemento em destaque. */
export function CoachBox({ step, index, total, onNext, onSkip }: { step: Step; index: number; total: number; onNext: () => void; onSkip: () => void }) {
  const [top, setTop] = useState(true);
  useLayoutEffect(() => {
    document.querySelectorAll('.coach-on').forEach(el => el.classList.remove('coach-on'));
    const el = step.target ? document.querySelector(step.target) : null;
    if (el) { el.classList.add('coach-on'); const r = el.getBoundingClientRect(); setTop(step.top ?? r.top + r.height / 2 > innerHeight / 2); }
    else setTop(false);
    return () => { el?.classList.remove('coach-on'); };
  }, [step.id]);
  return (
    <div className="coach tut" role="dialog" aria-label={step.title} style={top ? { top: 'calc(10px + env(safe-area-inset-top))' } : { bottom: 'calc(80px + env(safe-area-inset-bottom))' }}>
      <Lume size={44} /><div><b>{step.title}</b><p>{step.text}</p></div>
      <div className="row3"><button className="skip" onClick={onSkip}>Saltar treino</button><span>Passo {index + 1} de {total}</span>{step.button ? <button className="ok" onClick={onNext}>{step.button}</button> : <span className="todo">Faz isto ▸</span>}</div>
    </div>
  );
}
