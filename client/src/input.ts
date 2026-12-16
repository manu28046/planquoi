// Clavier (positions physiques : ZQSD sur AZERTY, WASD sur QWERTY, sans réglage) et souris.
export const keys = new Set<string>();
export interface InputHooks { key(code: string, e: KeyboardEvent): void; look(dx: number, dy: number): void; fire(): void; wheel(d: number): void; lock(on: boolean): void; active(): boolean }
let labels: Map<string, string> | null = null;
const fr = navigator.language.toLowerCase().startsWith('fr');
const AZ: Record<string, string> = { KeyW: 'Z', KeyA: 'Q', KeyQ: 'A', KeyZ: 'W' };
void (navigator as any).keyboard?.getLayoutMap?.().then((m: Map<string, string>) => { labels = m; }).catch(() => {});
export const keyName = (c: string) => (labels?.get(c) ?? (fr && AZ[c]) ?? c.replace('Key', '').replace('Digit', '')).toString().toUpperCase();
export const moveKeys = () => ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyName).join(' ');

export let fallbackMouse = false; // si le navigateur refuse la capture du pointeur : on tourne en glissant la souris
export function setupInput(canvas: HTMLElement, h: InputHooks) {
  const typing = () => { const a = document.activeElement; return a instanceof HTMLInputElement || a instanceof HTMLSelectElement || a instanceof HTMLTextAreaElement; };
  addEventListener('keydown', e => {
    if (typing()) return;
    if (h.active() && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat || e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return;
    keys.add(e.code); h.key(e.code, e);
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  addEventListener('mousemove', e => { if (document.pointerLockElement === canvas || (fallbackMouse && e.buttons && h.active())) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) h.look(e.movementX, e.movementY); } });
  canvas.addEventListener('mousedown', e => { if (e.button !== 0 || !h.active()) return; if (document.pointerLockElement === canvas || fallbackMouse) h.fire(); else grab(canvas); });
  addEventListener('wheel', e => { if (h.active() && (document.pointerLockElement === canvas || fallbackMouse)) h.wheel(Math.sign(e.deltaY)); }, { passive: true });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => h.lock(document.pointerLockElement === canvas));
}
export function grab(canvas: HTMLElement) {
  if (!canvas.requestPointerLock) { fallbackMouse = true; return; }
  try { const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.((e: DOMException) => { if (e?.name === 'NotSupportedError') fallbackMouse = true; }); } catch { fallbackMouse = true; }
}
