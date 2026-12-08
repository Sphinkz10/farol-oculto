// Servidor do jogo. No site é a própria origem; na app Android (Capacitor) vem do build.
export const NATIVE = !!import.meta.env.VITE_SERVER_ORIGIN;
export const ORIGIN: string = (import.meta.env.VITE_SERVER_ORIGIN as string | undefined) || location.origin;
/** Já está instalada (app Android ou adicionada ao ecrã principal no iPhone)? */
export const INSTALLED = NATIVE || (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
