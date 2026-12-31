/* A page's elements as Markdown. It runs where pages are built, on the same components a reader gets, so a copy cannot
   say something the page does not. It keeps headings, text, links, lists, tables and questions; it leaves out pictures,
   buttons, forms and whatever is hidden from a screen reader. A client component cannot run here: it is read by its
   children, or by the stand-in the caller names for it (`parts`). One with neither stops the build, because what it
   shows would be missing from the copy without a word. */
import { Fragment, Suspense } from 'react';

const CLIENT = Symbol.for('react.client.reference');
const SKIP = new Set(['svg', 'script', 'style', 'template', 'form', 'button', 'input', 'nav']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'figure', 'figcaption', 'ul', 'ol', 'dl', 'details', 'table', 'main']);

const oneLine = (text) => text.replace(/\s+/g, ' ').trim();
const escape = (text) => text.replace(/[\\`*[\]<]/g, '\\$&');

/** Blank lines between blocks, no space at a line's end, no doubled space inside a line. */
export const tidy = (text) => text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/(\S)[ \t]{2,}/g, '$1 ').trim();

/* Side by side elements, such as a bold name and its text in two spans, are apart on the page by layout alone, so they
   get a space; text beside an element carries its own. */
async function join(nodes, ctx) {
  let out = '';
  let afterElement = false;
  for (const node of nodes.flat(Infinity)) {
    const text = await walk(node, ctx);
    if (!text) continue;
    const element = typeof node === 'object';
    if (element && afterElement && !ctx.plain && !/\s$/.test(out) && !/^[\s.,;:!?)]/.test(text)) out += ' ';
    out += text;
    afterElement = element;
  }
  return out;
}

async function host(type, props, ctx) {
  if (SKIP.has(type) || props.hidden || props['aria-hidden'] === true || props['aria-hidden'] === 'true') return '';
  const classes = String(props.className ?? '').split(' ');
  if (classes.includes('crumb')) return '';
  if (type === 'br') return ', ';
  if (type === 'img') return props.alt ? `![${escape(props.alt)}](${new URL(props.src, ctx.base).href})` : '';
  if (type === 'pre') return `\n\n\`\`\`\n${(await walk(props.children, { ...ctx, plain: true })).trim()}\n\`\`\`\n\n`;

  const text = await walk(props.children, ctx);
  if (ctx.plain) return text;
  if (type === 'a') {
    const label = oneLine(text) || escape(props['aria-label'] ?? '');
    if (!label || !props.href) return text;
    const href = new URL(props.href, ctx.base).href;
    // A card is one link around a heading and text: its words stay blocks, and the address follows them.
    return text.trim().includes('\n') ? `\n\n${text}\n\n<${href}>\n\n` : `[${label}](${href})`;
  }
  if (!text.trim()) return '';
  if (/^h[1-6]$/.test(type)) return `\n\n${'#'.repeat(Number(type[1]))} ${oneLine(text)}\n\n`;
  if (type === 'li') return `\n- ${tidy(text).replace(/\n(?=[^\n])/g, '\n  ')}`;
  if (type === 'dt') return `\n\n**${oneLine(text)}:** `;
  if (type === 'dd') return `${text.trim()}\n\n`;
  if (type === 'summary') return `\n\n**${oneLine(text)}**\n\n`;
  if (type === 'th' || type === 'td') return ` ${oneLine(text).replace(/\|/g, '\\|')} |`;
  if (type === 'tr') return `\n|${text}`;
  if (type === 'thead') return `${text}\n|${' --- |'.repeat(text.split(/(?<!\\)\|/).length - 2)}`;
  if (type === 'b' || type === 'strong') return text.includes('\n') ? text : `**${text.trim()}**`;
  if (type === 'code') return `\`${text}\``;
  // A badge stands beside a name ("Komando (v1.2.3)") or alone on its line.
  if (classes.includes('badge')) return ` (${oneLine(text)})`;
  if (BLOCK.has(type)) return `\n\n${/^\([^()\n]*\)$/.test(text.trim()) ? text.trim().slice(1, -1) : text}\n\n`;
  return text;
}

/** The Markdown of a node. `ctx.base` is the page's address, `ctx.frame` the component whose children are the page, and
    `ctx.parts` maps a client component to a function from its props to what the copy shows for it, or to null for a
    control that says nothing a reader of text needs. */
async function walk(node, ctx) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return ctx.plain ? String(node) : escape(String(node));
  if (Array.isArray(node)) return join(node, ctx);
  const { type, props } = node;
  if (typeof type === 'string') return host(type, props, ctx);
  if (type === Fragment || type === Suspense || type === ctx.frame) return walk(props.children, ctx);
  if (type?.$$typeof === CLIENT) {
    // The home page's statement comes as text with <strong> parts.
    if (typeof props.html === 'string') return `\n\n${props.html.replace(/<\/?strong>/g, '**')}\n\n`;
    if (ctx.parts.has(type)) {
      const standIn = ctx.parts.get(type);
      return standIn ? walk(standIn(props), ctx) : '';
    }
    if (props.children === undefined) throw new TypeError(`a client component with no stand-in in the Markdown copy (props: ${Object.keys(props).join(', ')})`);
    return walk(props.children, ctx);
  }
  if (typeof type !== 'function') throw new TypeError('an element of a kind the Markdown copy does not know');
  return walk(await type(props), ctx);
}

export async function toMarkdown(node, { base, frame, parts = new Map() }) {
  return tidy(await walk(node, { base, frame, parts, plain: false }));
}
