import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin} from 'vite';

function seoAndAnalyticsPlugin(env: Record<string, string>): Plugin {
  const siteVerification = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
  const appUrl = (env.VITE_APP_URL || env.APP_URL || '').trim();
  const gtmId = (env.VITE_GTM_ID || '').trim();

  return {
    name: 'odatflow-seo-analytics-html',
    transformIndexHtml() {
      const tags: HtmlTagDescriptor[] = [];

      if (siteVerification) {
        tags.push({
          tag: 'meta',
          attrs: {
            name: 'google-site-verification',
            content: siteVerification,
          },
          injectTo: 'head',
        });
      }

      if (appUrl && appUrl !== 'MY_APP_URL') {
        const cleanUrl = appUrl.replace(/\/+$/, '');
        tags.push(
          {
            tag: 'link',
            attrs: { rel: 'canonical', href: cleanUrl },
            injectTo: 'head',
          },
          {
            tag: 'meta',
            attrs: { property: 'og:url', content: cleanUrl },
            injectTo: 'head',
          }
        );
      }

      if (gtmId) {
        tags.push({
          tag: 'noscript',
          children: `<iframe src="https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          injectTo: 'body-prepend',
        });
      }

      return tags;
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    root: path.resolve(import.meta.dirname, 'frontend'),
    publicDir: path.resolve(import.meta.dirname, 'public'),
    plugins: [react(), tailwindcss(), seoAndAnalyticsPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'frontend'),
      },
    },
    build: {
      outDir: path.resolve(import.meta.dirname, 'dist'),
      emptyOutDir: true,
    },
    server: {
      proxy: {
        '/api': {
          target: process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:4000',
          changeOrigin: true,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
