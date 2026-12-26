import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'three-license',
      transformIndexHtml(html) {
        return html.replace(
          'THREE_LICENSE',
          readFileSync('node_modules/three/LICENSE', 'utf8'),
        )
      },
    },
  ],
  build: { outDir: 'docs' },
})
