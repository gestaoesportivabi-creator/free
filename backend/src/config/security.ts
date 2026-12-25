import helmet from 'helmet';

/**
 * Headers da API JSON.
 * CORP fica cross-origin para o SPA em outra origem (dev) conseguir ler a resposta
 * depois do CORS. frame-ancestors none + X-Frame-Options DENY impedem embed.
 */
export const apiHelmet = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'none'"],
    },
  },
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'no-referrer' },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  xContentTypeOptions: true,
});
