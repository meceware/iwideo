import { readFileSync } from 'node:fs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';

const { version } = JSON.parse( readFileSync( new URL( './package.json', import.meta.url ), 'utf8' ) );

const banner =
  '/* \n' +
  ' * iwideo v' + version + '\n' +
  ' * https://github.com/meceware/iwideo \n' +
  ' * \n' +
  ' * Made by Mehmet Celik (https://www.meceware.com/) \n' +
  ' */';

const minified = ( file ) => ( {
  name: 'iwideo',
  file,
  format: 'umd',
  banner,
  plugins: [
    terser( {
      format: {
        comments: /Made by Mehmet Celik/,
      },
    } ),
  ],
} );

export default {
  input: 'src/index.js',
  plugins: [
    nodeResolve(),
  ],
  output: [
    {
      name: 'iwideo',
      file: 'dist/iwideo.js',
      format: 'umd',
      banner,
    },
    minified( 'dist/iwideo.min.js' ),
    // GitHub Pages serves only the docs folder
    minified( 'docs/assets/iwideo.min.js' ),
  ],
};
