import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { WhatsAppIcon } from '../landing/shared/WhatsAppIcon';
import { ScreenshotFrame } from '../landing/shared/ScreenshotFrame';
import { SectionHeading } from '../landing/shared/SectionHeading';
import { scrollToSection } from '../landing/shared/scroll';
import { hasAnalyticsConsent } from '../../utils/analytics';
import {
  WHATSAPP_LANDING_IDENTIFIER,
  buildWhatsAppLandingHref,
  buildWhatsAppLandingMessage,
  captureWhatsAppLandingUtm,
  ctaAvailabilityCopy,
  readVisualStateFromSearch,
  resolveWhatsAppLandingState,
  type WhatsAppLandingResolved,
  type WhatsAppLandingUtm,
} from '../../utils/whatsappLanding';
import {
  fetchConversationConfirmation,
  fetchWhatsAppLandingStatus,
} from '../../utils/whatsappLandingClient';
import {
  trackConversationStartedIfConfirmed,
  trackWhatsAppLandingEvent,
} from '../../utils/whatsappLandingAnalytics';
import {
  DEMO_QUESTIONS,
  EXAMPLE_MATCH,
  EXAMPLE_STATS,
  EXAMPLE_VIDEO,
  FAQ_ITEMS,
  HOW_IT_WORKS_STEPS,
  PHONE_DEMO_STEPS,
  PLATFORM_FEATURES,
  REPORT_PREVIEW_ITEMS,
  TRAINING_CHAT,
} from './exampleData';

const NAV = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#demonstracao', label: 'Demonstração' },
  { href: '#exemplo', label: 'Exemplo' },
  { href: '#faq', label: 'FAQ' },
] as const;

function maxStat(home: number, away: number): number {
  return Math.max(home, away, 1);
}

export const WhatsAppLandingPage: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [resolved, setResolved] = useState<WhatsAppLandingResolved>(() =>
    resolveWhatsAppLandingState({
      visualState:
        typeof window !== 'undefined' ? readVisualStateFromSearch(window.location.search) : null,
    }),
  );
  const [utm, setUtm] = useState<WhatsAppLandingUtm>({});
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [phoneStep, setPhoneStep] = useState(0);
  const [activeQuestion, setActiveQuestion] = useState<(typeof DEMO_QUESTIONS)[number]['id']>(
    DEMO_QUESTIONS[0].id,
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [showFloatingCta, setShowFloatingCta] = useState(false);
  const phoneChatRef = useRef<HTMLDivElement>(null);

  const message = useMemo(() => buildWhatsAppLandingMessage(utm), [utm]);
  const liveHref = buildWhatsAppLandingHref({
    number: resolved.number,
    message,
    utm,
    linkEnabled: resolved.linkEnabled,
    canOpenRealConversation: resolved.canOpenRealConversation,
  });

  useEffect(() => {
    setUtm(captureWhatsAppLandingUtm(window.location.search));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const visual =
      typeof window !== 'undefined' ? readVisualStateFromSearch(window.location.search) : null;
    void fetchWhatsAppLandingStatus().then((server) => {
      if (cancelled) return;
      setResolved(resolveWhatsAppLandingState({ server, visualState: visual }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let sent = false;
    const sendView = () => {
      if (sent || !hasAnalyticsConsent()) return;
      sent = trackWhatsAppLandingEvent('scout_whatsapp_landing_view', {
        state: resolved.state,
        link_enabled: resolved.canOpenRealConversation,
      });
    };
    sendView();
    const timer = window.setInterval(sendView, 1000);
    const stop = window.setTimeout(() => window.clearInterval(timer), 60000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [resolved.state, resolved.canOpenRealConversation]);

  useEffect(() => {
    void fetchConversationConfirmation().then((result) => {
      trackConversationStartedIfConfirmed({
        backendConfirmed: result.confirmed,
        conversationId: result.conversationId,
      });
    });
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setPhoneStep(PHONE_DEMO_STEPS.length - 1);
      return;
    }
    const timers = PHONE_DEMO_STEPS.slice(1).map((_, index) =>
      window.setTimeout(() => setPhoneStep(index + 1), 700 * (index + 1)),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  useEffect(() => {
    const chat = phoneChatRef.current;
    if (!chat) return;
    chat.scrollTop = chat.scrollHeight;
  }, [phoneStep]);

  useEffect(() => {
    const onScroll = () => setShowFloatingCta(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const onCta = useCallback(
    (where: string) => (event: React.MouseEvent) => {
      trackWhatsAppLandingEvent('scout_whatsapp_cta_click', {
        where,
        state: resolved.state,
        link_enabled: resolved.canOpenRealConversation,
      });
      if (liveHref) return;
      event.preventDefault();
      if (resolved.state === 'disabled') {
        setDemoNotice('O atendimento pelo WhatsApp está desligado nesta página.');
        return;
      }
      if (resolved.state === 'maintenance') {
        setDemoNotice('O atendimento pelo WhatsApp está em manutenção. Tente de novo mais tarde.');
        return;
      }
      setDemoNotice(
        'Demonstração: o envio real pelo WhatsApp está desativado. A mensagem inicial já está montada com o identificador da conversa.',
      );
      document.getElementById('cta-demo')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    [liveHref, resolved.canOpenRealConversation, resolved.state],
  );

  const question = DEMO_QUESTIONS.find((item) => item.id === activeQuestion) ?? DEMO_QUESTIONS[0];
  const visiblePhoneSteps = PHONE_DEMO_STEPS.slice(0, phoneStep + 1);

  return (
    <div
      className={`landing-page min-h-screen max-w-full overflow-x-hidden bg-black text-white scroll-pb-40 ${showFloatingCta ? 'pb-40' : 'pb-8'} md:pb-0 md:scroll-pb-0`}
      data-testid="whatsapp-landing"
    >
      <a
        href="#conteudo-whatsapp"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[70] focus:bg-[#00f0ff] focus:text-black focus:px-3 focus:py-2 focus:rounded-lg"
      >
        Ir para o conteúdo
      </a>

      <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-950/95 backdrop-blur-lg border-b border-zinc-800/50">
        <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-12 py-3 md:py-4 flex items-center justify-between gap-3">
          <a href="/" className="flex items-center shrink-0" aria-label="SCOUT21 — início">
            <img src="/public-logo.png.png" alt="SCOUT21" className="h-12 md:h-14 w-auto" />
          </a>
          <div className="hidden md:flex items-center gap-6">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => scrollToSection(e, item.href)}
                className="text-sm font-medium text-zinc-400 hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <a href="/login" className="px-4 py-2.5 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold text-sm uppercase tracking-wider rounded-lg">
              Login
            </a>
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <a
              href="/login"
              className="px-3 py-2 bg-[#00f0ff] text-black font-semibold text-xs uppercase rounded-lg"
            >
              Login
            </a>
            <button
              type="button"
              className="p-2 text-zinc-400 hover:text-white rounded-lg"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="md:hidden px-4 pb-4 flex flex-col gap-2 border-t border-zinc-800/50">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  scrollToSection(e, item.href);
                  setMenuOpen(false);
                }}
                className="text-sm font-medium py-2 text-zinc-300"
              >
                {item.label}
              </a>
            ))}
          </div>
        ) : null}
      </nav>

      <main id="conteudo-whatsapp">
        <header className="relative pt-[4.6rem] pb-4 sm:pt-20 sm:pb-10 lg:pt-24 lg:pb-12 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 85% 40%, rgba(0,240,255,0.14) 0%, transparent 55%), linear-gradient(180deg, #000 0%, #09090b 100%)',
            }}
          />
          <div className="relative max-w-7xl mx-auto px-4 md:px-8 lg:px-10 grid lg:grid-cols-[minmax(0,1fr)_260px] xl:grid-cols-2 gap-3 sm:gap-6 lg:gap-8 items-center">
            <div className="space-y-2 sm:space-y-4 lg:space-y-5 max-w-xl">
              <p className="text-lg sm:text-2xl md:text-3xl font-black italic tracking-tight text-[#00f0ff]">SCOUT21</p>
              <p
                className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[10px] leading-snug text-amber-50 sm:px-3 sm:py-1 sm:text-xs"
                data-testid="whatsapp-landing-state"
                data-state={resolved.state}
              >
                {ctaAvailabilityCopy(resolved.state)}
              </p>
              <h1 className="landing-headline text-[1.55rem] sm:text-5xl lg:text-[2.75rem] xl:text-[3.25rem] text-white leading-[1.05]">
                Seu auxiliar técnico de futsal no WhatsApp.
              </h1>
              <p className="landing-body-medium text-xs leading-snug sm:text-base sm:leading-relaxed lg:text-lg text-zinc-400">
                Envie o link do jogo, receba uma análise tática profissional e converse sobre o
                desempenho da sua equipe diretamente pelo WhatsApp.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <a
                  href={liveHref ?? '#cta-demo'}
                  onClick={onCta('hero')}
                  data-testid="whatsapp-cta-hero"
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 sm:py-3.5 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold text-sm rounded-lg whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  Experimentar pelo WhatsApp
                </a>
                <a
                  href="#exemplo"
                  onClick={(e) => scrollToSection(e, '#exemplo')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 sm:py-3.5 border border-zinc-700 text-sm text-zinc-200 rounded-lg hover:border-[#00f0ff] whitespace-nowrap"
                >
                  Ver uma análise de exemplo
                  <ArrowRight size={16} />
                </a>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <div
                className="w-[230px] sm:w-[250px] lg:w-[240px] rounded-[1.6rem] sm:rounded-[2rem] border border-zinc-700 bg-zinc-950 p-1.5 sm:p-2 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.95)]"
                data-testid="whatsapp-phone-demo"
                aria-label="Demonstração ilustrativa no celular"
              >
                <div className="rounded-[1.25rem] sm:rounded-[1.5rem] bg-[#0b141a] overflow-hidden h-[292px] sm:h-[430px] lg:h-[448px] xl:h-[470px] flex flex-col">
                  <div className="px-3 py-1.5 sm:px-4 sm:py-2.5 bg-[#1f2c34] text-xs sm:text-sm font-semibold">Scout21</div>
                  <div
                    ref={phoneChatRef}
                    className="flex-1 p-1.5 space-y-1 text-[10px] leading-tight sm:p-2.5 sm:space-y-1.5 sm:text-[11px] sm:leading-snug overflow-y-auto"
                    data-testid="whatsapp-phone-chat"
                  >
                    {visiblePhoneSteps.map((step, index) => (
                      <div
                        key={`${step.side}-${index}`}
                        className={
                          step.side === 'out'
                            ? 'ml-4 sm:ml-5 rounded-lg rounded-tr-sm bg-[#005c4b] px-2 py-1 sm:px-2.5 sm:py-1.5'
                            : 'mr-4 sm:mr-5 rounded-lg rounded-tl-sm bg-[#1f2c34] px-2 py-1 sm:px-2.5 sm:py-1.5 text-zinc-100'
                        }
                      >
                        {step.text}
                      </div>
                    ))}
                  </div>
                  <p className="px-2.5 pb-1.5 sm:px-3 sm:pb-3 text-[9px] sm:text-[10px] text-zinc-500">
                    Demonstração ilustrativa. Sem IA real nesta tela.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section id="como-funciona" className="py-20 md:py-28 px-4 md:px-8 bg-zinc-950 border-y border-zinc-800">
          <div className="max-w-5xl mx-auto">
            <SectionHeading
              eyebrow="Como funciona"
              title="Três passos até a análise"
              subtitle="Envie o jogo, receba a análise e converse com o Scout21."
            />
            <ol className="grid md:grid-cols-3 gap-4">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <li key={step.n} className="border border-zinc-800 bg-black p-6 space-y-3">
                  <p className="text-[#00f0ff] text-sm font-semibold tracking-[0.2em]">{step.n}</p>
                  <h3 className="landing-headline text-xl text-white">{step.t}</h3>
                  <p className="landing-body text-sm text-zinc-400">{step.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="demonstracao" className="py-20 md:py-28 px-4 md:px-8">
          <div className="max-w-4xl mx-auto">
            <SectionHeading
              eyebrow="Demonstração"
              title="Perguntas preparadas, sem IA real"
              subtitle="Toque numa pergunta e veja a resposta de demonstração. Nada é enviado ao WhatsApp."
            />
            <div className="flex flex-wrap gap-2 mb-6">
              {DEMO_QUESTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`demo-question-${item.id}`}
                  onClick={() => {
                    setActiveQuestion(item.id);
                    trackWhatsAppLandingEvent('scout_whatsapp_demo_interaction', { question: item.id });
                  }}
                  className={`px-3 py-2 rounded-lg text-sm border ${
                    activeQuestion === item.id
                      ? 'border-[#00f0ff] text-white bg-[#00f0ff]/10'
                      : 'border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.q}
                </button>
              ))}
            </div>
            <div className="border border-zinc-800 bg-zinc-950 p-5 md:p-8 space-y-4" data-testid="demo-answer">
              <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200/80">Demonstração</p>
              <p className="text-sm text-zinc-500">Pergunta</p>
              <p className="text-white">{question.q}</p>
              <p className="text-sm text-zinc-500">Resposta preparada</p>
              <p className="text-zinc-300 leading-relaxed">{question.a}</p>
            </div>
          </div>
        </section>

        <section id="exemplo" className="py-20 md:py-28 px-4 md:px-8 bg-zinc-950 border-y border-zinc-800 scroll-mb-32 md:scroll-mb-0">
          <div className="max-w-5xl mx-auto space-y-10">
            <SectionHeading
              eyebrow={EXAMPLE_MATCH.label}
              title={`${EXAMPLE_MATCH.home} ${EXAMPLE_MATCH.scoreHome} × ${EXAMPLE_MATCH.scoreAway} ${EXAMPLE_MATCH.away}`}
              subtitle={EXAMPLE_MATCH.disclaimer}
            />
            <div className="grid md:grid-cols-2 gap-4" data-testid="example-stats">
              {EXAMPLE_STATS.map((stat) => {
                const max = maxStat(stat.home, stat.away);
                return (
                  <div
                    key={stat.key}
                    data-testid={`example-stat-${stat.key}`}
                    className="border border-zinc-800 bg-black p-5 space-y-3 scroll-mb-32 md:scroll-mb-0"
                  >
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">{stat.label}</span>
                      <span className="text-white font-semibold">
                        {stat.home}–{stat.away}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-500 mb-1">
                          <span>{EXAMPLE_MATCH.home}</span>
                          <span>{stat.home}</span>
                        </div>
                        <div className="h-2 bg-zinc-900 rounded">
                          <div
                            className="h-2 bg-[#00f0ff] rounded"
                            style={{ width: `${(stat.home / max) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-500 mb-1">
                          <span>{EXAMPLE_MATCH.away}</span>
                          <span>{stat.away}</span>
                        </div>
                        <div className="h-2 bg-zinc-900 rounded">
                          <div
                            className="h-2 bg-zinc-500 rounded"
                            style={{ width: `${(stat.away / max) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-sm md:text-base text-zinc-300 leading-relaxed" data-testid="example-goal-note">
              {EXAMPLE_MATCH.goalNote}
            </p>

            <figure className="border border-zinc-800 bg-black overflow-hidden scroll-mb-40 md:scroll-mb-0">
              <a
                href={EXAMPLE_VIDEO.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
                data-testid="example-youtube-link"
              >
                <img
                  src={EXAMPLE_VIDEO.thumb}
                  alt={`Thumbnail do vídeo ${EXAMPLE_VIDEO.title}`}
                  className="w-full max-h-[220px] md:max-h-[360px] object-cover"
                  loading="lazy"
                />
              </a>
              <figcaption
                className="p-4 pb-6 text-sm text-zinc-400 space-y-1 scroll-mb-40 md:scroll-mb-0"
                data-testid="example-youtube-caption"
              >
                <p>{EXAMPLE_VIDEO.credit}</p>
                <a
                  href={EXAMPLE_VIDEO.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00f0ff] hover:text-white"
                >
                  Abrir o vídeo no YouTube no lance de {EXAMPLE_VIDEO.goalAt}
                </a>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="relatorio" className="py-20 md:py-28 px-4 md:px-8">
          <div className="max-w-4xl mx-auto">
            <SectionHeading
              eyebrow="Relatório"
              title="Uma folha profissional para a comissão"
              subtitle="O treinador recebe placar, estatísticas, gráficos, momentos importantes, minutagem, análise tática, recomendações e exercícios."
            />
            <div className="border border-zinc-800 bg-zinc-950 p-6 md:p-8 space-y-4" data-testid="pdf-preview-card">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#00f0ff]">Prévia do relatório</p>
              <h3 className="landing-headline text-2xl">Concórdia 0 × 3 Itajaí</h3>
              <ul className="grid sm:grid-cols-2 gap-2 text-sm text-zinc-300">
                {REPORT_PREVIEW_ITEMS.map((item) => (
                  <li key={item} className="border border-zinc-800 bg-black px-3 py-2">
                    {item}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                data-testid="pdf-preview-button"
                onClick={() => {
                  setPdfOpen(true);
                  trackWhatsAppLandingEvent('scout_whatsapp_pdf_preview', { example: 'concordia-itajai' });
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#00f0ff] text-black text-sm font-semibold rounded-lg"
              >
                Ver prévia do relatório
              </button>
              {pdfOpen ? (
                <div className="border border-zinc-800 bg-black p-4 text-sm text-zinc-300 space-y-2" role="region" aria-label="Prévia do relatório">
                  <p>Placar: Concórdia 0 × 3 Itajaí.</p>
                  <p>Estatísticas e gráficos: finalizações 35–19, escanteios 5–2, faltas 3–6, gols 0–3.</p>
                  <p>Momento importante e minutagem: gol de cobertura em 1:28:39.</p>
                  <p>Análise tática: recomposição atrasada depois da perda.</p>
                  <p>Recomendações e exercícios: treino da recomposição, com adaptação para 8 jogadores e 20 minutos.</p>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section id="treino" className="py-20 md:py-28 px-4 md:px-8 bg-zinc-950 border-y border-zinc-800">
          <div className="max-w-4xl mx-auto">
            <SectionHeading
              eyebrow="Do jogo ao treino"
              title="A conversa continua depois do relatório"
              subtitle="Montar o treino da recomposição, adaptar para oito jogadores e vinte minutos, e adaptar de novo se o adversário pressionar alto."
            />
            <div className="border border-zinc-800 bg-black p-5 md:p-8 space-y-3" data-testid="training-chat">
              {TRAINING_CHAT.map((step, index) => (
                <div
                  key={`${step.side}-${index}`}
                  className={
                    step.side === 'out'
                      ? 'ml-8 rounded-2xl rounded-br-sm bg-zinc-800 px-4 py-3 text-sm'
                      : 'mr-8 rounded-2xl rounded-bl-sm border border-[#00f0ff]/25 bg-zinc-950 px-4 py-3 text-sm text-zinc-300'
                  }
                >
                  {step.text}
                </div>
              ))}
              <p className="text-[11px] text-zinc-500 text-center pt-2">
                Demonstração ilustrativa. Sem IA real nesta tela.
              </p>
            </div>
          </div>
        </section>

        <section id="plataforma" className="py-20 md:py-28 px-4 md:px-8">
          <div className="max-w-6xl mx-auto space-y-10">
            <SectionHeading
              eyebrow="Aplicativo"
              title="Comece pelo WhatsApp. Acompanhe toda a temporada no Scout21."
              subtitle="O WhatsApp abre a conversa. No Scout21 a comissão acompanha o elenco, os jogos e a temporada."
            />
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="platform-features">
              {PLATFORM_FEATURES.map((feature) => (
                <li key={feature.label} className="border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-200">
                  {feature.label}
                  {feature.status ? (
                    <span className="ml-2 text-[11px] uppercase tracking-wider text-amber-200/80">
                      {feature.status}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="min-w-0 overflow-hidden">
                <ScreenshotFrame
                  src="/shots/dados-do-jogo.png"
                  alt="Tela de dados do jogo no Scout21"
                  label="scout21.com.br/dashboard"
                  containGlow
                />
              </div>
              <div className="min-w-0 overflow-hidden">
                <ScreenshotFrame
                  src="/shots/scout-coletivo.png"
                  alt="Scout coletivo no Scout21"
                  label="scout21.com.br/dashboard"
                  containGlow
                />
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="py-20 md:py-28 px-4 md:px-8 bg-zinc-950 border-y border-zinc-800">
          <div className="max-w-3xl mx-auto">
            <SectionHeading title="Perguntas frequentes" />
            <div className="space-y-2">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="border border-zinc-800 bg-black">
                    <button
                      type="button"
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span className="landing-body-medium text-sm md:text-base text-white">{item.q}</span>
                      <ChevronDown
                        className={`shrink-0 text-zinc-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        size={18}
                      />
                    </button>
                    {isOpen ? (
                      <p className="px-5 pb-4 landing-body text-sm text-zinc-400 leading-relaxed">
                        {item.a}
                        {'pending' in item && item.pending ? (
                          <span className="block mt-2 text-xs uppercase tracking-wider text-amber-200/80">
                            Aguardando decisão comercial
                          </span>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="cta-demo" className="py-20 md:py-28 px-4 md:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h2 className="landing-headline text-3xl md:text-5xl">
              O próximo jogo pode começar a ser preparado hoje.
            </h2>
            <p className="text-zinc-400">
              O botão registra o clique. A conversa só inicia de verdade quando o servidor confirmar.
            </p>
            <a
              href={liveHref ?? '#cta-demo'}
              onClick={onCta('final')}
              data-testid="whatsapp-cta-final"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold rounded-xl"
            >
              <WhatsAppIcon className="w-5 h-5" />
              Quero analisar meu jogo pelo WhatsApp
            </a>
            {demoNotice ? (
              <div
                role="status"
                data-testid="whatsapp-demo-notice"
                className="text-left border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-300 space-y-2"
              >
                <p>{demoNotice}</p>
                <p className="text-xs text-zinc-500">
                  Identificador {WHATSAPP_LANDING_IDENTIFIER}. A mensagem inicial já está montada.
                </p>
                <p
                  className="whitespace-pre-wrap break-words text-sm text-zinc-200"
                  data-testid="whatsapp-message-preview"
                >
                  {message}
                </p>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="py-10 px-4 border-t border-zinc-800 text-center text-sm text-zinc-500">
        <a href="/" className="text-[#00f0ff] hover:underline">
          Voltar à página inicial
        </a>
        {' · '}
        <a href="/privacidade" className="hover:text-white">
          Privacidade
        </a>
      </footer>

      {showFloatingCta ? (
        <a
          href={liveHref ?? '#cta-demo'}
          onClick={onCta('floating')}
          data-testid="whatsapp-cta-floating"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-center gap-2 bg-black/95 border-t border-zinc-800 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <span className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00f0ff] text-black font-semibold py-3.5 shadow-lg">
            <WhatsAppIcon className="w-5 h-5" />
            Quero analisar meu jogo pelo WhatsApp
          </span>
        </a>
      ) : null}
    </div>
  );
};

export default WhatsAppLandingPage;
