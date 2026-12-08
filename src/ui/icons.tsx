// Ícones sólidos do sistema v3: silhuetas cheias com recortes mecânicos. Herdam a cor (currentColor).
import React from 'react';

const S = ({ children }: { children: React.ReactNode }) => <svg viewBox="0 0 32 32" width="100%" height="100%" aria-hidden="true"><g fill="currentColor">{children}</g></svg>;
const CUT = '#0b0c0f';

export const I = {
  home: <S><path d="M13 28 L14.2 12 H17.8 L19 28 Z" /><rect x="12" y="8" width="8" height="4" rx="1" /><path d="M13 8 L16 4.5 L19 8 Z" /><path d="M20 9 L30 6 V12 L20 10.5 Z" opacity=".55" /><rect x="9" y="27" width="14" height="2.5" rx="1" /><rect x="14.6" y="16" width="2.8" height="2" fill={CUT} /><rect x="14.4" y="21" width="3.2" height="2" fill={CUT} /></S>,
  book: <S><path d="M4 7 C9 5.5 13 6 16 8.5 V27 C13 24.8 9 24.5 4 26 Z" /><path d="M28 7 C23 5.5 19 6 16 8.5 V27 C19 24.8 23 24.5 28 26 Z" opacity=".8" /><path d="M7 11 H12.5 M7 15 H12.5 M7 19 H11" stroke={CUT} strokeWidth="1.6" /></S>,
  crew: <S><circle cx="12" cy="11" r="5" /><path d="M3 27 C3 20 7 17.5 12 17.5 C17 17.5 21 20 21 27 Z" /><circle cx="22.5" cy="12" r="4" opacity=".75" /><path d="M19 18.2 C25 17.8 29 20.5 29 26 H22.5 C22.5 22 21.5 19.8 19 18.2 Z" opacity=".75" /></S>,
  medal: <S><path d="M10 3 H15 L17.5 10 H12.5 Z M22 3 H17 L14.5 10 H19.5 Z" opacity=".75" /><circle cx="16" cy="19.5" r="9" /><path d="M16 13.5 L17.7 17.3 L21.8 17.6 L18.7 20.2 L19.7 24.2 L16 22 L12.3 24.2 L13.3 20.2 L10.2 17.6 L14.3 17.3 Z" fill={CUT} /></S>,
  cog: <S><path d="M14 2 H18 L18.8 5.5 L21.8 6.8 L24.8 4.8 L27.6 7.6 L25.6 10.6 L26.9 13.6 L30.4 14.4 V18.4 L26.9 19.2 L25.6 22.2 L27.6 25.2 L24.8 28 L21.8 26 L18.8 27.3 L18 30.8 H14 L13.2 27.3 L10.2 26 L7.2 28 L4.4 25.2 L6.4 22.2 L5.1 19.2 L1.6 18.4 V14.4 L5.1 13.6 L6.4 10.6 L4.4 7.6 L7.2 4.8 L10.2 6.8 L13.2 5.5 Z" /><circle cx="16" cy="16.4" r="5" fill={CUT} /></S>,
  pause: <S><rect x="8" y="6" width="6" height="20" rx="1" /><rect x="18" y="6" width="6" height="20" rx="1" /></S>,
  log: <S><path d="M7 4 H22 L26 8 V28 H7 Z" /><path d="M11 12 H22 M11 16.5 H22 M11 21 H18" stroke={CUT} strokeWidth="2" /></S>,
  close: <S><path d="M8 6 L16 14 L24 6 L26 8 L18 16 L26 24 L24 26 L16 18 L8 26 L6 24 L14 16 L6 8 Z" /></S>,
  back: <S><path d="M19 5 L21.5 7.5 L13 16 L21.5 24.5 L19 27 L8 16 Z" /></S>,
  ship: <S><path d="M3 17 L19 12 L29 16 L19 20 Z" /><path d="M11 15 L15 6 L19 13 Z M11 18 L15 26 L19 19 Z" opacity=".75" /></S>,
  eye: <S><path d="M2 16 C7 8 25 8 30 16 C25 24 7 24 2 16 Z" /><circle cx="16" cy="16" r="5" fill={CUT} /><circle cx="16" cy="16" r="2" /></S>,
  flame: <S><path d="M16 3 C21 8.5 23.5 12 22 18 C21 22 18.5 25 16 25 C12 25 9 22 9 18 C9 14.5 12 12.5 13 9.5 C14 12 15 13 16 13 C17 10.5 17 7 16 3 Z" /></S>,
  horn: <S><path d="M4 12 H9 L22 5 V27 L9 20 H4 Z" /><path d="M25 11 C27.5 13.5 27.5 18.5 25 21" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d="M6 20 H10 L11.5 27 H8 Z" /></S>,
  bomb: <S><circle cx="14" cy="19" r="9" /><rect x="18" y="8" width="5" height="5" rx="1" transform="rotate(45 20.5 10.5)" /><circle cx="11" cy="16" r="2.5" fill={CUT} opacity=".5" /></S>,
  mask: <S><path d="M3 11 C9 8.5 23 8.5 29 11 C29 17.5 25.5 22 21 22 C18.5 22 17.5 19.5 16 19.5 C14.5 19.5 13.5 22 11 22 C6.5 22 3 17.5 3 11 Z" /><path d="M8 14 H13 M19 14 H24" stroke={CUT} strokeWidth="2.6" strokeLinecap="round" /></S>,
  radar: <S><path d="M16 4 A12 12 0 1 1 4 16 H8 A8 8 0 1 0 16 8 Z" /><path d="M16 16 L26 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><circle cx="16" cy="16" r="3" /></S>,
  lock: <S><path d="M10 14 V10 A6 6 0 0 1 22 10 V14" fill="none" stroke="currentColor" strokeWidth="3" /><rect x="7" y="14" width="18" height="14" rx="2" /><rect x="15" y="19" width="2" height="5" fill={CUT} /></S>,
  hammer: <S><path d="M6 8 L14 4 L18 8 L14 12 Z" /><path d="M13 11 L26 24 L23 27 L10 14 Z" /></S>,
  dish: <S><path d="M6 8 A12 12 0 0 0 22 24 Z" /><path d="M14 16 L22 8" stroke="currentColor" strokeWidth="2.4" /><circle cx="23" cy="7" r="2.6" /><rect x="10" y="25" width="12" height="3" /></S>,
  shield: <S><path d="M16 3 L27 7 V15 C27 21.5 22 26.5 16 29 C10 26.5 5 21.5 5 15 V7 Z" /><path d="M16 8 V24" stroke={CUT} strokeWidth="2" /></S>,
  star: <S><path d="M16 3 L19.5 12 L29 12.5 L21.5 18.5 L24 28 L16 22.7 L8 28 L10.5 18.5 L3 12.5 L12.5 12 Z" /></S>,
  cave: <S><path d="M3 28 C3 14 8.5 5 16 5 C23.5 5 29 14 29 28 Z M11 28 C11 21 13 17.5 16 17.5 C19 17.5 21 21 21 28 Z" fillRule="evenodd" /></S>,
  key: <S><circle cx="10" cy="16" r="6" /><circle cx="10" cy="16" r="2.4" fill={CUT} /><path d="M15 14.5 H29 V17.5 H26 V21 H23 V17.5 H15 Z" /></S>,
  dice: <S><rect x="5" y="5" width="22" height="22" rx="3" /><circle cx="11" cy="11" r="2" fill={CUT} /><circle cx="21" cy="21" r="2" fill={CUT} /><circle cx="16" cy="16" r="2" fill={CUT} /></S>,
};
export type IconId = keyof typeof I;
export const Ico = ({ id, size = 24, style }: { id: IconId; size?: number; style?: React.CSSProperties }) => <span style={{ display: 'inline-grid', width: size, height: size, flex: 'none', ...style }}>{I[id]}</span>;
