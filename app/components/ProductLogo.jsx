/* Every mark is drawn on the same 64 by 64 artboard (brand/logos), so every mark
   takes the same square box. It is painted through a mask so its colour comes
   from CSS (currentColor), never from the file. */

/* Logo files are served with a long browser cache. Bump this whenever any SVG
   under public/ changes so visitors never mix old and new geometry. */
const LOGO_VERSION = '2026-11-22b';

/* `id` is one of the eight family marks of brand/logos/, served as public/<id>.svg. */
export default function ProductLogo({ id, size }) {
  return <span
    className="product-glyph"
    aria-hidden="true"
    style={{ width: `${size}px`, height: `${size}px`, '--logo': `url('/${id}.svg?v=${LOGO_VERSION}')` }}
  />;
}
