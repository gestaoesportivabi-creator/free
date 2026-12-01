import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LandingShell, LANDING_SHELL_ID } from './components/landing/LandingShell';

/**
 * Pré-renderiza nav + hero da homepage no index.html (só no build). Um script
 * inline só os insere em `/` sem sessão (mesma regra de `shouldBootPublicApp`);
 * `LandingPage` remove o shell ao montar. O CSS da landing vai no CSS de entrada.
 */
function landingShell(): Plugin {
  return {
    name: 's21-landing-shell',
    apply: 'build',
    transformIndexHtml(html) {
      const markup = renderToStaticMarkup(React.createElement(LandingShell));
      const inject = `<template id="${LANDING_SHELL_ID}-tpl">${markup}</template>
    <script>
      (function () {
        try {
          var p = location.pathname.replace(/\\/$/, '') || '/';
          if (p !== '/' || localStorage.getItem('token')) return;
          var tpl = document.getElementById('${LANDING_SHELL_ID}-tpl');
          var shell = document.createElement('div');
          shell.id = '${LANDING_SHELL_ID}';
          shell.className = 's21';
          shell.appendChild(tpl.content.cloneNode(true));
          tpl.parentNode.insertBefore(shell, tpl);
        } catch (e) {}
      })();
    </script>
    <div id="root"></div>`;
      if (!html.includes('<div id="root"></div>')) throw new Error('landingShell: #root não encontrado');
      return html.replace('<div id="root"></div>', inject);
    },
  };
}

/** Substitui %VITE_*% no index.html pelo valor do env (fallback string vazia). */
function htmlEnvPlaceholders(mode: string): Plugin {
  return {
    name: 'html-env-placeholders',
    transformIndexHtml(html) {
      const env = loadEnv(mode, process.cwd(), 'VITE_');
      return html.replace(/%VITE_([A-Z0-9_]+)%/g, (_match, key: string) => {
        const full = `VITE_${key}`;
        return env[full] ?? '';
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), htmlEnvPlaceholders(mode), landingShell()],
  server: {
    proxy: {
      '/api': {
        target: 'https://scout21.com.br',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        // Forma de função: com o objeto `{ vendor: [...], charts: [...] }` o React
        // caía dentro de `charts` e toda rota pública baixava o recharts.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor';
          if (/[\\/]node_modules[\\/]recharts[\\/]/.test(id)) return 'charts';
          return undefined;
        },
      },
    },
    chunkSizeWarningLimit: 1000,
    minify: 'esbuild',
  },
}));
