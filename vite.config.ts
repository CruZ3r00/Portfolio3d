import react from '@vitejs/plugin-react'
import { defineConfig, runnerImport } from 'vite'

type Renderer = { render(page: string): { head: string; app: string } }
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
          const { head, app } = module.render(page)
          return html.replace(/<title>.*?<\/title>/, () => head)
            .replace('<div id="root"></div>', () => `<div id="root">${app}</div>`)
        },
      },
    },
  ],
  build: {
    rolldownOptions: {
      input: ['index.html', 'servizi/index.html', 'lavori/index.html', 'contatti/index.html'],
    },
  },
})
