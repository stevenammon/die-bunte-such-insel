import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';

const root = process.cwd();

// Build a single inlineable bundle with no code-splitting chunks
await build({
  configFile: false,
  root,
  base: './',
  logLevel: 'silent',
  build: {
    outDir: 'dist-standalone',
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'bundle.js',
        assetFileNames: 'bundle.[ext]',
      },
    },
  },
});

const html = readFileSync(resolve(root, 'dist-standalone/index.html'), 'utf8');
const css = readFileSync(resolve(root, 'dist-standalone/bundle.css'), 'utf8');
const js = readFileSync(resolve(root, 'dist-standalone/bundle.js'), 'utf8');

const inlined = html
  .replace(
    /<link[^>]+rel="stylesheet"[^>]+href="\.\/bundle\.css"[^>]*>/i,
    `<style>\n${css}\n</style>`,
  )
  .replace(
    /<script[^>]+type="module"[^>]+src="\.\/bundle\.js"[^>]*><\/script>/i,
    `<script type="module">\n${js}\n</script>`,
  );

const outPath = resolve(root, 'die-bunte-such-insel-standalone.html');
writeFileSync(outPath, inlined, 'utf8');
console.log(`Standalone HTML written to ${outPath} (${(inlined.length / 1024).toFixed(1)} kB)`);
