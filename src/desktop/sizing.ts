/**
 * One desktop, two displays. The same desktop is shown on the laptop screen in the 3D room and, once you enter it,
 * full-window. Both use the same *logical* height, so icons, window sizes and text lay out identically in each;
 * the full-window view is simply scaled up to fit the real window. Pure: no DOM.
 */
export const SCREEN_ASPECT = 16 / 9;      // the laptop display
export const BASE_H = 720;                // logical height of the desktop on an ordinary laptop screen
export const DESK_FILL = 1;               // the entered desktop fills the whole window (1 = full; lower leaves a margin around it)
export const UI_ZOOM = 0.8;               // whole interface drawn at 80%, like a browser zoomed to 80% (more room, smaller icons and text)
export const MAX_ZOOM = 1.35;             // bigger windows get a little more room, not a bigger interface

export interface DesktopSize { w: number; h: number; scale: number }

/** Full-window desktop: logical size and the CSS scale that fits it to the window. */
export function fullSize(vw: number, vh: number, fill = 1): DesktopSize {
  vw *= fill; vh *= fill;
  const scale = Math.min(MAX_ZOOM, Math.max(1, vh / BASE_H)) * UI_ZOOM;
  return { w: Math.round(vw / scale), h: Math.round(vh / scale), scale };
}

/** The desktop as it appears on the laptop display: same logical height as the full-window one, screen aspect. */
export function roomSize(vw: number, vh: number, fill = 1): DesktopSize {
  const { h } = fullSize(vw, vh, fill);
  return { w: Math.round(h * SCREEN_ASPECT), h, scale: 1 };
}

export const PHONE_SIDE = 600;   // a touch screen whose shorter side is below this is a phone

/** A phone, upright or sideways. A mouse-driven window is never one, however narrow. */
export const isPhone = (vw: number, vh: number, touch: boolean) => touch && Math.min(vw, vh) < PHONE_SIDE;
/** Phones draw the desktop at its natural size, so text is not shrunk by UI_ZOOM. */
export const phoneSize = (vw: number, vh: number): DesktopSize => ({ w: Math.round(vw), h: Math.round(vh), scale: 1 });
