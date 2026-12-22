import { defineConfig } from 'vitest/config';

// Next compiles JSX with the automatic runtime; tests that render components need the same. The route files under
// app/ are .js files that hold JSX (Next allows it), so those are read as TSX too, beside the usual .ts, .jsx, .tsx.
export default defineConfig({
  esbuild: { jsx: 'automatic', include: /(\.m?ts|\.[jt]sx|\/app\/.*\.js)$/, exclude: /node_modules/, loader: 'tsx' }
});
