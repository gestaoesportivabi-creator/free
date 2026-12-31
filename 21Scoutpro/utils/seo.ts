/**
 * SEO runtime helper: atualiza title/description/canonical/hreflang/OG a cada rota,
 * sem SSR. Bing/DuckDuckGo podem não executar JS, mas o conteúdo estático do
 * index.html garante o fallback canónico + hreflang para `/` e `/blog/{lang}`.
 */

export const CANONICAL_ORIGIN = 'https://scout21.com.br';

export type RouteMeta = {
  title: string;
  description: string;
  path: string; // absolute path, ex "/blog/en/slug"
  lang?: 'pt-BR' | 'en' | 'es';
  image?: string; // absolute URL or /path
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  alternates?: Array<{ hreflang: string; path: string }>;
  robots?: string;
};

const INDEX_ROBOTS = 'index,follow,max-image-preview:large';
const NOINDEX_ROBOTS = 'noindex,nofollow';

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, extra: Record<string, string> = {}) {
  const key = extra.hreflang ? `[rel="${rel}"][hreflang="${extra.hreflang}"]` : `[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(`link${key}`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
  Object.entries(extra).forEach(([k, v]) => el!.setAttribute(k, v));
}

function removeLinks(rel: string, extra?: { hreflang?: string }) {
  const sel = extra?.hreflang
    ? `link[rel="${rel}"][hreflang="${extra.hreflang}"]`
    : `link[rel="${rel}"]`;
  document.head.querySelectorAll(sel).forEach((n) => n.remove());
}

export function applyRouteMeta(meta: RouteMeta): void {
  if (typeof document === 'undefined') return;
  const path = meta.path.startsWith('/') ? meta.path : `/${meta.path}`;
  const url = `${CANONICAL_ORIGIN}${path === '/' ? '/' : path}`;

  document.title = meta.title;
  if (meta.lang) document.documentElement.setAttribute('lang', meta.lang);

  upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
  upsertMeta('meta[name="robots"]', 'name', 'robots', meta.robots ?? INDEX_ROBOTS);

  upsertLink('canonical', url);

  removeLinks('alternate');
  if (meta.alternates && meta.alternates.length) {
    meta.alternates.forEach((a) =>
      upsertLink('alternate', `${CANONICAL_ORIGIN}${a.path}`, { hreflang: a.hreflang }),
    );
    upsertLink('alternate', url, { hreflang: 'x-default' });
  }

  upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', url);
  upsertMeta('meta[property="og:type"]', 'property', 'og:type', meta.type ?? 'website');
  if (meta.image) {
    const img = meta.image.startsWith('http') ? meta.image : `${CANONICAL_ORIGIN}${meta.image}`;
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', img);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', img);
  }
  if (meta.type === 'article') {
    if (meta.publishedTime)
      upsertMeta('meta[property="article:published_time"]', 'property', 'article:published_time', meta.publishedTime);
    if (meta.modifiedTime)
      upsertMeta('meta[property="article:modified_time"]', 'property', 'article:modified_time', meta.modifiedTime);
  }
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
}

export function injectJsonLd(id: string, data: unknown): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(id);
  if (existing) existing.remove();
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.id = id;
  s.textContent = JSON.stringify(data);
  document.head.appendChild(s);
}

export function canonicalUrl(path: string): string {
  return `${CANONICAL_ORIGIN}${path}`;
}

export function normalizeSeoPath(pathname: string): string {
  const trimmed = pathname.replace(/\/$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function currentPathname(): string {
  if (typeof window === 'undefined') return '/';
  return normalizeSeoPath(window.location.pathname);
}

const BLOG_PATH = /^\/blog(?:\/(en|es))?(?:\/([^/]+))?$/;

const KNOWN_EXACT = new Set([
  '/',
  '/login',
  '/entrar',
  '/criar-conta',
  '/cadastro',
  '/signup',
  '/registro',
  '/register',
  '/bem-vindo',
  '/termos',
  '/termos-de-uso',
  '/privacidade',
  '/politica-de-privacidade',
  '/newsletter',
  '/dashboard',
  '/dashboard/assistente',
  '/guia-de-uso',
  '/scout-realtime',
  '/calculadoras/jackson-pollock-7-dobras',
  '/calculadora/jackson-pollock-7-dobras',
  '/whatsapp',
]);

export function isBlogPath(pathname: string): boolean {
  return BLOG_PATH.test(normalizeSeoPath(pathname));
}

export function isKnownAppPath(pathname: string): boolean {
  const path = normalizeSeoPath(pathname);
  if (KNOWN_EXACT.has(path)) return true;
  if (BLOG_PATH.test(path)) return true;
  if (/^\/login\/(reset-password|magic-link|verify-email)$/.test(path)) return true;
  if (path.startsWith('/dashboard/')) return true;
  return false;
}

export function notFoundMeta(pathname: string): RouteMeta {
  const path = normalizeSeoPath(pathname);
  return {
    title: 'Página não encontrada | SCOUT21',
    description: 'Este endereço não existe no SCOUT21. Volte ao início ou ao login.',
    path,
    robots: NOINDEX_ROBOTS,
  };
}

export function blogFallbackMeta(pathname: string): RouteMeta {
  const path = normalizeSeoPath(pathname);
  const match = path.match(BLOG_PATH);
  const langToken = match?.[1];
  const lang: RouteMeta['lang'] = langToken === 'en' ? 'en' : langToken === 'es' ? 'es' : 'pt-BR';
  const isPost = Boolean(match?.[2]);
  return {
    title: isPost ? 'Artigo — SCOUT21' : 'Blog — SCOUT21',
    description:
      lang === 'en'
        ? 'Notes on squad management, data and competitive routine.'
        : lang === 'es'
          ? 'Notas sobre gestión del plantel, datos y rutina competitiva.'
          : 'Artigos sobre gestão de equipe, dados e rotina competitiva.',
    path,
    lang,
    robots: INDEX_ROBOTS,
  };
}

/** Meta inicial por URL, antes do componente da rota hidratar o título final. */
export function seoForPath(pathname: string): RouteMeta | null {
  const path = normalizeSeoPath(pathname);
  if (path === '/') return null;
  if (isBlogPath(path)) return blogFallbackMeta(path);
  if (!isKnownAppPath(path)) return notFoundMeta(path);
  if (path === '/whatsapp') {
    return {
      title: 'Análise experimental — Time A 0 × 3 Time B | SCOUT21',
      description:
        'Landing do Scout21 no WhatsApp. Exemplo anonimizado: Time A 0 × 3 Time B. O envio real permanece desligado nesta demonstração.',
      path,
      robots: INDEX_ROBOTS,
    };
  }
  return {
    title: 'SCOUT21',
    description: 'SCOUT21 — prontidão, scout e carga de treino para futsal.',
    path,
    robots: path.startsWith('/dashboard') || path === '/scout-realtime' || path === '/bem-vindo'
      ? NOINDEX_ROBOTS
      : INDEX_ROBOTS,
  };
}

export function applyPathSeo(pathname?: string): void {
  const meta = seoForPath(pathname ?? currentPathname());
  if (meta) applyRouteMeta(meta);
}
