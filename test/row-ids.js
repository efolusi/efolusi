/* The row ids of the maintainers' planning lists are capital letters followed by a number. This repository is public and
   they mean nothing to its readers. */

// Names of the same shape that are no row id: headings, a paper size, an engine, storage services, encodings,
// language editions, hashes, protocol versions and the prefixes of Google's cookie values.
const ORDINARY = /^(H[1-6]|A4|V8|R2|S3|UTF(8|16|32)|ES\d{4}|SHA(1|256|384|512)|HTTP[23]|GA[14]|GS1)$/;

// Colours and Google's container and measurement ids are taken out first: they too are capitals and digits.
const NOT_WORDS = /#[0-9A-Fa-f]{3,8}\b|\bG(TM)?-[A-Z0-9]+/g;

/* `letters` is the fewest capitals an id may start with: 1 for prose, 2 where drawing path data (a capital and a number)
   stands in the same text. */
export const rowIds = (text, letters) =>
  (text.replace(NOT_WORDS, ' ').match(new RegExp(`\\b[A-Z]{${letters},}\\d+\\b`, 'g')) ?? []).filter((word) => !ORDINARY.test(word));
