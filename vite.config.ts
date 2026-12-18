import react from '@vitejs/plugin-react'
import { defineConfig, runnerImport } from 'vite'

type Renderer = { render(page: string, lang: string): { head: string; app: string } }
const entry = './src/prerender.tsx'
let renderer: Renderer

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'prerender',
      async buildStart() {
        if (this.environment.mode === 'build') {
          renderer = (await runnerImport<Renderer>(entry, { configFile: false })).module
        }
      },
      transformIndexHtml: {
        order: 'pre',
        async handler(html, { server }) {
          const module = server ? await server.ssrLoadModule('/src/prerender.tsx') : renderer
          const page = html.match(/data-page="(\w+)"/)?.[1] ?? ''
          const lang = html.match(/<html lang="(\w+)"/)?.[1] ?? 'it'
          const { head, app } = module.render(page, lang)
          return html.replace(/<title>.*?<\/title>/, () => head)
            .replace('<div id="root"></div>', () => `<div id="root">${app}</div>`)
        },
      },
    },
  ],
  build: {
    rolldownOptions: {
      input: [
        'index.html', 'servizi/index.html', 'lavori/index.html', 'contatti/index.html',
        'en/index.html', 'en/services/index.html', 'en/work/index.html', 'en/contact/index.html', '404.html',
      ],
      // n8ao declares no "sideEffects", so @react-three/postprocessing would ship its unused AO pass.
      treeshake: { moduleSideEffects: [{ test: /[\\/]node_modules[\\/]n8ao[\\/]/, sideEffects: false }] },
      output: {
        // Keep Three.js cacheable separately from the lazy film and portraits.
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three-core', test: /\/three\/build\/three\.core\.js$/ },
            { name: 'three-webgl', test: /\/three\/build\/three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
