import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { notifyGuestWish } from './api/_telegram'
import { createGuestWish } from './src/lib/guestWishes'

// Local demo invitations live in browser storage, so only accept alerts from
// the local browser. Deployed invitations send through the authenticated API.
const demoWishAlerts: Plugin = {
  name: 'demo-wish-alerts',
  configureServer(server) {
    if (server.config.env.VITE_API_URL) return
    const env = loadEnv(server.config.mode, server.config.envDir, 'TELEGRAM_')
    server.middlewares.use('/__demo/guest-wish', async (req, res) => {
      const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '')
      if (!local || req.method !== 'POST' || req.headers['sec-fetch-site'] !== 'same-origin'
        || req.headers['content-type'] !== 'application/json') {
        res.writeHead(403).end()
        return
      }
      try {
        let body = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 4096) {
            res.writeHead(413).end()
            return
          }
        }
        const { author, message } = JSON.parse(body)
        if (typeof author !== 'string' || !author.trim()) throw new Error('Missing guest name')
        await notifyGuestWish(createGuestWish(author, message), env)
        res.writeHead(204).end()
      } catch {
        res.writeHead(400).end()
      }
    })
  },
}

export default defineConfig({
  plugins: [react(), demoWishAlerts],
  // `npm run dev:api` serves the Vercel functions on :3000.
  server: { proxy: { '/api': 'http://localhost:3000' } },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
})
