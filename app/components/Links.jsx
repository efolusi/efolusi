'use client';

import { useEffect, useRef, useState } from 'react';

import { layerLinks, treeLinks } from '../lib/links.js';

/* The dotted links of a diagram, drawn as one SVG path per link under the boxes they join (app/lib/links.js works the
   paths out). It reads the boxes its frame marks with `data-link`:
   - kind "tree": `data-link="root"` and every `data-link="leaf"`;
   - kind "layers": `data-link="0"`, `"1"`, ... each box linked to every box of the next layer.
   The paths are worked out again whenever the frame or a box changes size (a resize, a font that loads, a layout that
   turns from a row into a column). The dots move with the frame's loop and rest with it (app/site.css, `.links`). */
export default function Links({ kind }) {
  const ref = useRef(null);
  const [paths, setPaths] = useState([]);

  useEffect(() => {
    const svg = ref.current;
    const frame = svg.parentElement;
    const box = (el, f) => {
      const r = el.getBoundingClientRect();
      const left = f.left + frame.clientLeft, top = f.top + frame.clientTop;
      return { left: r.left - left, top: r.top - top, right: r.right - left, bottom: r.bottom - top };
    };
    const marked = () => [...frame.querySelectorAll('[data-link]')];
    let live = true;
    const draw = () => {
      if (!live) return;
      const f = frame.getBoundingClientRect();
      const els = marked();
      if (kind === 'tree') {
        const root = els.find((el) => el.dataset.link === 'root');
        const leaves = els.filter((el) => el.dataset.link === 'leaf').map((el) => box(el, f));
        // the room between the frame's padding and the leaves holds the spine when the leaves stand in one column
        const gutter = Math.min(...leaves.map((b) => b.left)) - (parseFloat(getComputedStyle(frame).paddingLeft) || 0);
        setPaths(root ? treeLinks(box(root, f), leaves, { gutter }).paths : []);
      } else {
        const layers = [];
        for (const el of els) (layers[Number(el.dataset.link)] ??= []).push(box(el, f));
        setPaths(layerLinks(layers.filter(Boolean)).paths);
      }
    };
    draw();
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : null;
    watch?.observe(frame);
    for (const el of marked()) watch?.observe(el);
    document.fonts?.ready.then(draw);
    return () => {
      live = false;
      watch?.disconnect();
    };
  }, [kind]);

  return (
    <svg ref={ref} className="links" aria-hidden="true" focusable="false">
      {/* keyed by place, so a path that is worked out again keeps its loop in step with the others */}
      {paths.map((p, i) => <path key={i} d={p.d} pathLength={p.length} />)}
    </svg>
  );
}
