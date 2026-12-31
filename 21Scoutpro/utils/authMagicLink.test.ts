/**
 * @vitest-environment happy-dom
 */
import { afterEach, describe, expect, it } from 'vitest';
import { shouldBootPublicApp } from '../publicBoot';

function setPath(pathname: string, search = '') {
  window.history.replaceState({}, '', `${pathname}${search}`);
}

describe('boot público do magic-link e login', () => {
  afterEach(() => {
    localStorage.clear();
    setPath('/');
  });

  it('login, magic-link, reset e verificação entram no shell público', () => {
    setPath('/login');
    expect(shouldBootPublicApp()).toBe(true);

    setPath('/login/magic-link', '?token=abc');
    expect(shouldBootPublicApp()).toBe(true);

    setPath('/login/reset-password', '?token=abc');
    expect(shouldBootPublicApp()).toBe(true);

    setPath('/login/verify-email', '?token=abc');
    expect(shouldBootPublicApp()).toBe(true);
  });

  it('barra final no magic-link continua no shell público', () => {
    setPath('/login/magic-link/');
    expect(shouldBootPublicApp()).toBe(true);
  });

  it('coleta ao vivo e dashboard não caem no PublicApp', () => {
    setPath('/scout-realtime');
    expect(shouldBootPublicApp()).toBe(false);

    setPath('/dashboard');
    expect(shouldBootPublicApp()).toBe(false);
  });

  it('landing comercial /whatsapp entra no shell público', () => {
    setPath('/whatsapp');
    expect(shouldBootPublicApp()).toBe(true);
  });

  it('home com token de sessão hidrata o App autenticado', () => {
    localStorage.setItem('token', 'sessao');
    setPath('/');
    expect(shouldBootPublicApp()).toBe(false);
  });
});
