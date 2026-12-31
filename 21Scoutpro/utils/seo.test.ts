import { describe, expect, it } from 'vitest';
import {
  applyRouteMeta,
  blogFallbackMeta,
  CANONICAL_ORIGIN,
  isKnownAppPath,
  notFoundMeta,
  seoForPath,
} from './seo';

describe('seoForPath', () => {
  it('blog em pt, en e es usa o próprio caminho como canonical', () => {
    expect(seoForPath('/blog')?.path).toBe('/blog');
    expect(seoForPath('/blog/en')?.path).toBe('/blog/en');
    expect(seoForPath('/blog/es/um-artigo')?.path).toBe('/blog/es/um-artigo');
    expect(seoForPath('/blog/titulo-do-post')?.robots).toMatch(/index/);
  });

  it('rota desconhecida vira 404 com noindex e canonical do URL pedido', () => {
    const meta = seoForPath('/esta-pagina-nao-existe');
    expect(meta?.path).toBe('/esta-pagina-nao-existe');
    expect(meta?.robots).toBe('noindex,nofollow');
    expect(meta?.title).toMatch(/não encontrada/i);
  });

  it('home fica para o fallback estático do index.html', () => {
    expect(seoForPath('/')).toBeNull();
  });

  it('login e dashboard são caminhos conhecidos', () => {
    expect(isKnownAppPath('/login')).toBe(true);
    expect(isKnownAppPath('/dashboard')).toBe(true);
    expect(isKnownAppPath('/nao-existe')).toBe(false);
  });

  it('landing comercial /whatsapp é caminho conhecido e indexável', () => {
    expect(isKnownAppPath('/whatsapp')).toBe(true);
    expect(seoForPath('/whatsapp')?.path).toBe('/whatsapp');
    expect(seoForPath('/whatsapp')?.robots).toMatch(/index/);
  });
});

describe('notFoundMeta e blogFallbackMeta', () => {
  it('artigo inexistente no blog não aponta canonical para a home', () => {
    const missing = notFoundMeta('/blog/slug-que-nao-existe');
    expect(missing.path).toBe('/blog/slug-que-nao-existe');
    expect(missing.robots).toBe('noindex,nofollow');
  });

  it('lista do blog em inglês declara lang en', () => {
    expect(blogFallbackMeta('/blog/en').lang).toBe('en');
  });
});

describe('applyRouteMeta', () => {
  it('grava canonical, robots e og:url no documento', async () => {
    const { Window } = await import('happy-dom');
    const window = new Window({ url: 'https://seo.test/blog/exemplo' });
    const g = globalThis as typeof globalThis & { document: Document; window: Window };
    g.document = window.document as unknown as Document;
    g.window = window as unknown as Window & typeof globalThis.window;

    applyRouteMeta({
      title: 'Artigo exemplo — SCOUT21',
      description: 'Resumo do artigo.',
      path: '/blog/exemplo',
      type: 'article',
    });

    expect(window.document.title).toBe('Artigo exemplo — SCOUT21');
    expect(window.document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${CANONICAL_ORIGIN}/blog/exemplo`,
    );
    expect(window.document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      `${CANONICAL_ORIGIN}/blog/exemplo`,
    );
    expect(window.document.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(
      /index/,
    );

    applyRouteMeta(notFoundMeta('/pagina-fantasma'));
    expect(window.document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${CANONICAL_ORIGIN}/pagina-fantasma`,
    );
    expect(window.document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex,nofollow',
    );
  });
});
