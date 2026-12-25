import { defineConfig } from 'vitest/config';

// Next compiles JSX with the automatic runtime; tests that render components need the same. The route files under
// app/ are .js files that hold JSX (Next allows it), so those are read as TSX too, beside the usual .ts, .jsx, .tsx.
// Vite 8 transforms with Oxc; it reads the language from the file extension unless `lang` is set.
export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' }, include: /(\.m?ts|\.[jt]sx|\/app\/.*\.js)$/, exclude: /node_modules/, lang: 'tsx' }
});
