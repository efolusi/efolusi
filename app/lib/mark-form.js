// Which form of a product mark to draw at a size: below 32 px the traces of a full drawing merge, so a mark with a
// small form (brand/logos/<id>-small-*.svg, <id>-box-small-*.svg) shows that one there, and the full form otherwise.
export const SMALL_BELOW = 32;
export const formAt = (px, full, small, id) => (px < SMALL_BELOW && small[id] ? small[id] : full[id]);
