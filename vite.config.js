import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleApiRequest } from './server/paymentServer.js';

// Server-side API middleware plugin
function storyTimelineServerPlugin() {
  return {
    name: 'story-timeline-server',
    configureServer(server) {
      // Mount Secure Payment, Share Enforcement, & AI Endpoints
      server.middlewares.use(async (req, res, next) => {
        if (req.url.startsWith('/api/')) {
          return handleApiRequest(req, res);
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), storyTimelineServerPlugin()],
  server: {
    host: true,
    port: 3000,
    open: false
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-framer': ['framer-motion'],
          'vendor-icons': ['lucide-react'],
          'vendor-media': ['canvas-confetti', 'gifenc', 'html-to-image']
        }
      }
    }
  }
});
