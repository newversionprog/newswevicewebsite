import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig, type Plugin} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const mpaHtmlRoutes: Record<string, string> = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/gallery': 'gallery/index.html',
  '/gallery/': 'gallery/index.html',
  '/gallery/index.html': 'gallery/index.html',
  '/about-us': 'about-us/index.html',
  '/about-us/': 'about-us/index.html',
  '/about-us/index.html': 'about-us/index.html',
  '/contact': 'contact/index.html',
  '/contact/': 'contact/index.html',
  '/contact/index.html': 'contact/index.html',
  '/blog': 'blog/index.html',
  '/blog/': 'blog/index.html',
  '/blog/index.html': 'blog/index.html',
  '/independent-vs-agency-concierge-karachi': 'independent-vs-agency-concierge-karachi/index.html',
  '/independent-vs-agency-concierge-karachi/': 'independent-vs-agency-concierge-karachi/index.html',
  '/independent-vs-agency-concierge-karachi/index.html': 'independent-vs-agency-concierge-karachi/index.html',
  '/marriott-and-pc-hotel-karachi': 'marriott-and-pc-hotel-karachi/index.html',
  '/marriott-and-pc-hotel-karachi/': 'marriott-and-pc-hotel-karachi/index.html',
  '/marriott-and-pc-hotel-karachi/index.html': 'marriott-and-pc-hotel-karachi/index.html',
  '/404': '404.html',
  '/404.html': '404.html',
};

function mpaDevFallbackPlugin(): Plugin {
  return {
    name: 'mpa-dev-fallback',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || req.method !== 'GET') {
          return next();
        }
        const urlPath = req.url.split('?')[0];
        if (
          urlPath === '/independent-vs-agency-escorts-karachi' ||
          urlPath === '/independent-vs-agency-escorts-karachi/'
        ) {
          res.statusCode = 301;
          res.setHeader('Location', '/independent-vs-agency-concierge-karachi/');
          res.end();
          return;
        }
        if (
          urlPath.startsWith('/@') ||
          urlPath.startsWith('/src/') ||
          urlPath.startsWith('/assets/') ||
          urlPath.startsWith('/node_modules/') ||
          urlPath === '/favicon.svg' ||
          urlPath === '/robots.txt' ||
          urlPath === '/sitemap.xml' ||
          urlPath === '/site.webmanifest' ||
          urlPath === '/llms.txt'
        ) {
          return next();
        }

        const matchedFile = mpaHtmlRoutes[urlPath];
        if (matchedFile) {
          const fullPath = path.resolve(rootDir, matchedFile);
          if (fs.existsSync(fullPath)) {
            const rawHtml = fs.readFileSync(fullPath, 'utf-8');
            const transformed = await server.transformIndexHtml(req.url, rawHtml);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(transformed);
            return;
          }
        }

        if (!path.extname(urlPath) || urlPath.endsWith('.html')) {
          const notFoundPath = path.resolve(rootDir, '404.html');
          if (fs.existsSync(notFoundPath)) {
            const rawHtml = fs.readFileSync(notFoundPath, 'utf-8');
            const transformed = await server.transformIndexHtml(req.url, rawHtml);
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(transformed);
            return;
          }
        }

        return next();
      });
    },
  };
}

export default defineConfig(() => {
  return {
    appType: 'mpa' as const,
    plugins: [
      mpaDevFallbackPlugin(),
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(rootDir, 'index.html'),
          gallery: path.resolve(rootDir, 'gallery/index.html'),
          about: path.resolve(rootDir, 'about-us/index.html'),
          contact: path.resolve(rootDir, 'contact/index.html'),
          blog: path.resolve(rootDir, 'blog/index.html'),
          article: path.resolve(rootDir, 'independent-vs-agency-concierge-karachi/index.html'),
          hotelGuide: path.resolve(rootDir, 'marriott-and-pc-hotel-karachi/index.html'),
          notFound: path.resolve(rootDir, '404.html'),
        },
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
