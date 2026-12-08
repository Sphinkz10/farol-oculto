// Servidor do jogo. No site é a própria origem; na app Android a página vem do site, mas o fallback offline vem do build.
const UA = typeof navigator !== 'undefined' ? navigator.userAgent : '';
/** Número da casca Android (APK) que está instalada, ou null fora da app. */
export const APP_SHELL: number | null = (() => { const m = UA.match(/FarolOcultoApp\/(\d+)/); return m ? Number(m[1]) : null; })();
export const NATIVE = !!import.meta.env.VITE_SERVER_ORIGIN || APP_SHELL !== null || !!(globalThis as any).Capacitor?.isNativePlatform?.();
export const ORIGIN: string = (import.meta.env.VITE_SERVER_ORIGIN as string | undefined) || location.origin;
/** Já está instalada (app Android ou adicionada ao ecrã principal no iPhone)? */
export const INSTALLED = NATIVE || (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
/** O APK descarrega-se pelo GitHub: um endereço de outro domínio abre no navegador do telemóvel, que trata da transferência. */
export const APK_URL = 'https://github.com/Sphinkz10/farol-oculto/raw/main/public/farol-oculto.apk';
