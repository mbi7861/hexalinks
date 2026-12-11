/**
 * Brand assets — shared by the on-page <Logo />, the favicons, the Apple touch
 * icon, the schema.org logo and the social share image, so all of them change
 * together.
 *
 * The full Hexalinks logo (truck + wordmark) lives in /public/brand:
 *   hexalinks-logo.png        — for light surfaces (nav, admin)
 *   hexalinks-logo-light.png  — outlines/letters lightened, for dark surfaces (footer)
 *
 * The square "mark" (favicons, small badges) is drawn below: a red hexagon with
 * a gold H, taken from the logo's hexagon and HEXA lettering. To use an exported
 * square mark instead, set LOGO_MARK_SRC to its /public path (SVG or transparent PNG).
 */
export const LOGO_MARK_SRC: string | null = null;

/** Full horizontal logo, intrinsic size of the PNG files. */
export const LOGO_FULL = { src: "/brand/hexalinks-logo.png", lightSrc: "/brand/hexalinks-logo-light.png", width: 553, height: 216 } as const;

/** Brand palette (see globals.css for the full token set). */
export const BRAND_DEEP = "#B5121B"; // red, dark
export const BRAND_BRIGHT = "#E51B23"; // logo red
export const BRAND_GOLD = "#FFC400"; // logo gold
export const BRAND_INK = "#242424";
export const BRAND_PAPER = "#ffffff";

/** Mark geometry, on a 32×32 grid. */
export const MARK_VIEWBOX = "0 0 32 32";
export const MARK_HEX_PATH = "M16 1.5 28.6 8.75v14.5L16 30.5 3.4 23.25V8.75Z";
export const MARK_H_PATH = "M11 9.5v13M21 9.5v13M11 16h10";
export const MARK_STROKE = 3.4;

/** The mark as a standalone SVG document (used for generated images). */
export function fallbackMarkSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEWBOX}" fill="none"><path d="${MARK_HEX_PATH}" fill="${BRAND_BRIGHT}" stroke="${BRAND_DEEP}" stroke-width="1.2" stroke-linejoin="round"/><path d="${MARK_H_PATH}" stroke="${BRAND_GOLD}" stroke-width="${MARK_STROKE}" stroke-linecap="square"/></svg>`;
}
