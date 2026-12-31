/**
 * @vitest-environment happy-dom
 */
import { createElement, type ReactElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WhatsAppReviewPage } from './WhatsAppReviewPage';
import { jogosRevisaoSinteticos } from '../../utils/whatsappReview';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('tela de revisão do WhatsApp', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function render(jogos = jogosRevisaoSinteticos(), carregando = false) {
    const element = createElement(WhatsAppReviewPage, {
      onBack: () => {},
      jogos,
      carregando,
    }) as ReactElement;
    act(() => {
      root.render(element);
    });
  }

  function click(testId: string) {
    const node = container.querySelector(`[data-testid="${testId}"]`);
    if (!(node instanceof HTMLElement)) throw new Error(`ausente: ${testId}`);
    act(() => {
      node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
  }

  function setInput(testId: string, value: string) {
    const node = container.querySelector(`[data-testid="${testId}"]`);
    if (!(node instanceof HTMLInputElement)) throw new Error(`input ausente: ${testId}`);
    act(() => {
      const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      proto?.set?.call(node, value);
      node.dispatchEvent(new Event('input', { bubbles: true }));
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  function check(testId: string) {
    const node = container.querySelector(`[data-testid="${testId}"]`);
    if (!(node instanceof HTMLInputElement)) throw new Error(`checkbox ausente: ${testId}`);
    act(() => {
      node.click();
    });
  }

  function selecionarJogo(id: string) {
    const seletor = container.querySelector('[data-testid="seletor-jogo"]');
    if (!(seletor instanceof HTMLSelectElement)) throw new Error('seletor ausente');
    act(() => {
      seletor.value = id;
      seletor.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  it('cabeçalho fica no fluxo e o conteúdo rola abaixo dele', () => {
    render();
    const header = container.querySelector('[data-testid="revisao-cabecalho"]');
    const conteudo = container.querySelector('[data-testid="revisao-conteudo"]');
    expect(header).toBeTruthy();
    expect(conteudo).toBeTruthy();
    expect(header?.className).not.toMatch(/\bsticky\b|\bfixed\b/);
    expect(conteudo?.className).toMatch(/overflow-y-auto/);
    expect(header?.compareDocumentPosition(conteudo as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('mostra fixture sintética, esconde passe e não trata rastreio como atleta', () => {
    render();
    expect(container.querySelector('[data-testid="aviso-sintetico"]')?.textContent).toMatch(
      /Nada é gravado/i,
    );
    expect(container.textContent).not.toMatch(/Joinville|Jaraguá/i);
    expect(container.querySelector('[data-testid="posse-com"]')).toBeNull();
    expect(container.querySelector('[data-testid="placar-nosso"]')).toBeNull();
    expect(container.querySelector('[data-testid="tabela-tracks"]')).toBeNull();
    expect(container.querySelector('[data-testid="lista-lances"]')).toBeNull();
    expect(container.querySelector('[data-testid="revisao-proximo"]')?.textContent).toMatch(/Seguir para o placar/);
    expect(container.querySelector('[data-testid="revisao-proximo"]')?.className).toMatch(/bg-\[#00f0ff\]/);
    expect(container.querySelector('[data-testid="confirmar-revisao"]')?.className).not.toMatch(/bg-\[#00f0ff\]/);
    click('revisao-passo-3');
    expect(container.querySelector('[data-testid="passes-ocultos"]')?.textContent).toMatch(
      /passes do vídeo não entram nesta revisão/i,
    );
    expect(container.textContent?.match(/passes do vídeo não entram nesta revisão/gi)?.length).toBe(1);
    expect(container.textContent).not.toMatch(/Passe não entra nesta revisão/);
    expect(container.querySelector('[data-testid="aviso-rastreio"]')?.textContent).toMatch(
      /não é o atleta/,
    );
    expect(container.textContent).not.toMatch(/até a identidade ser reunida/);
    expect(container.textContent).not.toMatch(/Posse incompleta não vira zero/);
    expect(container.querySelector('[data-testid="tabela-tracks"]')?.textContent).toMatch(/Jogador no vídeo 1/);
    expect(container.querySelector('[data-testid="lista-lances"]')?.children.length).toBe(3);
    expect(container.querySelector('[data-testid="status-lance-troca-1"]')?.textContent).toBe('Pendente');
    expect(container.textContent).not.toMatch(/gravar_banco|clockSnapshot|possessionSecondsWith/);
  });

  it('campos e botões têm altura confortável no celular', () => {
    render();
    const seletor = container.querySelector('[data-testid="seletor-jogo"]');
    const proximo = container.querySelector('[data-testid="revisao-proximo"]');
    expect(seletor?.className).toMatch(/min-h-\[44px\]/);
    expect(proximo?.className).toMatch(/min-h-14/);
    expect(proximo?.className).toMatch(/bg-\[#00f0ff\]/);
    click('revisao-passo-2');
    const posse = container.querySelector('[data-testid="posse-com"]');
    expect(posse?.className).toMatch(/min-h-\[44px\]/);
    expect(container.querySelector('[data-testid="revisao-proximo"]')?.textContent).toMatch(/Seguir para os lances/);
    click('revisao-passo-3');
    const confirmar = container.querySelector('[data-testid="confirmar-revisao"]');
    expect(confirmar?.className).toMatch(/min-h-14/);
    expect(confirmar?.className).toMatch(/bg-\[#00f0ff\]/);
    const aceitar = container.querySelector('[data-testid="aceitar-lance-troca-1"]');
    expect(aceitar?.className).toMatch(/min-h-\[44px\]/);
  });

  it('edita posse e troca o atleta do lance', () => {
    render();
    click('revisao-passo-2');
    setInput('posse-com', '12');
    const posse = container.querySelector('[data-testid="posse-com"]') as HTMLInputElement;
    expect(posse.value).toBe('12');

    click('revisao-passo-3');
    click('editar-lance-troca-1');
    const select = container.querySelector('[data-testid="atleta-lance-troca-1"]');
    if (!(select instanceof HTMLSelectElement)) throw new Error('select de atleta ausente');
    act(() => {
      select.value = 'camisa 7 (sem elenco)';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(container.querySelector('[data-testid="lance-lance-troca-1"]')?.textContent).toMatch(
      /camisa 7 \(sem elenco\)/,
    );
  });

  it('confirmar sem cor, placar e gol decidido não publica', () => {
    render();
    click('revisao-passo-3');
    click('confirmar-revisao');
    const resultado = container.querySelector('[data-testid="resultado-proposta"]');
    expect(resultado?.textContent).toMatch(/bloqueada/i);
    expect(container.querySelector('[data-testid="gravar-banco"]')?.textContent).toMatch(
      /Nada é gravado no banco/,
    );
    expect(container.querySelector('[data-testid="proposta-motivos"]')?.textContent).toMatch(
      /qual cor é a do seu time/i,
    );
    expect(container.querySelector('[data-testid="lineup-proposto"]')).toBeNull();
    expect(container.textContent).not.toMatch(/gravar_banco|cor_do_time_nao_confirmada/);
  });

  it('aceita lances, confirma cor e placar e só então monta a proposta sem gravar', () => {
    render();
    click('cor-azul');
    check('confirmar-cor');
    click('revisao-passo-2');
    check('confirmar-placar');
    setInput('placar-nosso', '0');
    setInput('placar-adversario', '0');
    check('confirmar-placar');
    click('revisao-passo-3');
    click('aceitar-lance-troca-1');
    click('rejeitar-lance-desarme-1');
    click('rejeitar-lance-gol-1');
    click('revisao-passo-3');
    click('confirmar-revisao');

    expect(container.querySelector('[data-testid="proposta-permitido"]')?.textContent).toMatch(
      /Nada foi gravado/,
    );
    expect(container.querySelector('[data-testid="gravar-banco"]')?.textContent).toMatch(
      /Nada é gravado no banco/,
    );
    const lineup = container.querySelector('[data-testid="lineup-proposto"]')?.textContent || '';
    expect(lineup).toMatch(/Segundos com bola/);
    expect(lineup).toMatch(/10/);
    expect(lineup).toMatch(/vídeo/);
    expect(lineup).toMatch(/preservado/);
    expect(lineup).not.toMatch(/possessionSecondsWith|clockSnapshot|possession_seconds_with/);
  });

  it('jogo com coleta existente bloqueia e não sobrescreve', () => {
    render();
    selecionarJogo('sintetico-coleta');
    expect(container.querySelector('[data-testid="aviso-coleta"]')).toBeTruthy();
    click('cor-azul');
    check('confirmar-cor');
    click('revisao-passo-2');
    check('confirmar-placar');
    click('confirmar-revisao');
    expect(container.querySelector('[data-testid="proposta-permitido"]')?.textContent).toMatch(
      /bloqueada/i,
    );
    expect(container.querySelector('[data-testid="proposta-motivos"]')?.textContent).toMatch(
      /não sobrescreve/,
    );
    expect(container.querySelector('[data-testid="lineup-proposto"]')).toBeNull();
  });

  it('rejeitar a análise não monta lineup proposto', () => {
    render();
    click('rejeitar-revisao');
    expect(container.querySelector('[data-testid="resultado-proposta"]')?.textContent).toMatch(
      /bloqueada/i,
    );
    expect(container.querySelector('[data-testid="lineup-proposto"]')).toBeNull();
  });

  it('estado vazio de jogo, jogador no vídeo e lance aparece em português', () => {
    render([]);
    expect(container.querySelector('[data-testid="revisao-cabecalho"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="estado-vazio"]')?.textContent).toMatch(
      /Nenhum jogo para revisar/,
    );

    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    render();
    selecionarJogo('sintetico-sem-lances');
    click('revisao-passo-3');
    expect(container.querySelector('[data-testid="tracks-vazio"]')?.textContent).toMatch(
      /Nenhum jogador identificado neste vídeo/,
    );
    expect(container.querySelector('[data-testid="lances-vazio"]')?.textContent).toMatch(
      /Nenhum lance para revisar/,
    );
    expect(container.querySelector('[data-testid="tabela-tracks"]')).toBeNull();
    expect(container.querySelector('[data-testid="lista-lances"]')).toBeNull();
  });

  it('estado de carregamento mantém o cabeçalho e avisa em português', () => {
    render(jogosRevisaoSinteticos(), true);
    const header = container.querySelector('[data-testid="revisao-cabecalho"]');
    expect(header).toBeTruthy();
    expect(header?.className).not.toMatch(/\bsticky\b|\bfixed\b/);
    expect(container.querySelector('[data-testid="estado-carregando"]')?.textContent).toMatch(
      /Carregando jogos do WhatsApp/,
    );
    expect(container.querySelector('[data-testid="seletor-jogo"]')).toBeNull();
    expect(container.querySelector('[data-testid="tabela-tracks"]')).toBeNull();
    expect(container.querySelector('[data-testid="lista-lances"]')).toBeNull();
  });
});
