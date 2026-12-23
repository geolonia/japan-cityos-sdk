import path from 'node:path';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import scss from 'rollup-plugin-scss';
import json from '@rollup/plugin-json';
import replace from '@rollup/plugin-replace';
import { machglFile } from './scripts/machgl-file.mjs';

/** 地図の土台の import を MachGL 用のファイルに差し替える。 */
const substitutes = {
  'machgl': await machglFile('machgl'),
  'machgl/bld': await machglFile('bld'),
  'maplibre-gl': path.resolve('src/machgl/maplibre.ts'),
  '@geolonia/maps-core': path.resolve('src/machgl/mapsCore.ts'),
};

export default {
  input: 'src/index.ts',
  output: {
    file: 'dist-machgl/api.js',
    format: 'umd',
    sourcemap: true,
    name: 'City',
    inlineDynamicImports: true,
  },
  plugins: [
    { name: 'machgl-substitutes', resolveId: (id) => substitutes[id] ?? null },
    replace({ 'process.env.NODE_ENV': JSON.stringify('production'), preventAssignment: true }),
    resolve({ browser: true, preferBuiltins: false }),
    commonjs({ requireReturnsDefault: 'auto' }),
    typescript({ tsconfig: 'tsconfig.machgl.json' }),
    scss({ output: false, insert: true }),
    json(),
  ],
};
