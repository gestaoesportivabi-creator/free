import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Pencil, X } from 'lucide-react';
import {
  anotacaoDoJogo,
  atletasSinteticosParaTroca,
  formatarMedida,
  jogosRevisaoSinteticos,
  jogoTemColeta,
  motivoLabel,
  proporPublicacao,
  rotuloRastreio,
  rotuloStatusLance,
  type JogoRevisaoWhatsApp,
  type LanceStatus,
  type LanceWhatsApp,
  type PropostaPublicacao,
  type RevisaoHumana,
  type TrackWhatsApp,
} from '../../utils/whatsappReview';

interface WhatsAppReviewPageProps {
  onBack: () => void;
  jogos?: JogoRevisaoWhatsApp[];
  carregando?: boolean;
}

const PAGINA =
  'platform-font flex h-[100dvh] max-h-[100dvh] min-h-0 flex-col overflow-hidden bg-black text-zinc-100';
const CONTEUDO =
  'min-h-0 flex-1 overflow-y-auto max-w-5xl w-full mx-auto px-4 sm:px-6';
const SECAO = 'rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5 space-y-3';
const TITULO = 'text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#00f0ff]';
const AJUDA = 'text-sm leading-relaxed text-zinc-400';
const ROTULO = 'block text-sm font-medium text-zinc-300';
const CAMPO =
  'mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-base text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#00f0ff]/50';
const CHECKBOX = 'h-7 w-7 shrink-0 rounded border-zinc-600 accent-[#00f0ff]';
const CHECK_LABEL = 'flex min-h-[44px] items-center gap-3 text-sm leading-snug text-zinc-100';
const BOTAO_LANCE =
  'min-h-[44px] w-full sm:w-auto px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-1';

function pediuCarregamento(carregando?: boolean): boolean {
  if (carregando) return true;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('carregando');
}

function cloneJogos(jogos: JogoRevisaoWhatsApp[]): JogoRevisaoWhatsApp[] {
  return jogos.map((jogo) => ({
    ...jogo,
    tracks: jogo.tracks.map((track) => ({ ...track })),
    times: jogo.times.map((time) => ({ ...time })),
    lances: jogo.lances.map((lance) => ({ ...lance })),
    jogoAtual: {
      ...jogo.jogoAtual,
      lineup: jogo.jogoAtual.lineup ? { ...jogo.jogoAtual.lineup } : jogo.jogoAtual.lineup,
      post_match_event_log: jogo.jogoAtual.post_match_event_log
        ? [...jogo.jogoAtual.post_match_event_log]
        : jogo.jogoAtual.post_match_event_log,
    },
    cores: [...jogo.cores],
  }));
}

function parseSegundos(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function parsePlacar(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n < 0) return null;
  return n;
}

function CabecalhoRevisao({ onBack }: { onBack: () => void }) {
  return (
    <header
      className="relative z-10 flex shrink-0 items-center gap-3 min-h-14 px-3 sm:px-4 py-2 border-b border-zinc-800 bg-zinc-950"
      data-testid="revisao-cabecalho"
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
    >
      <button
        type="button"
        onClick={onBack}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center -ml-1 text-zinc-400 hover:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00f0ff]/50"
        aria-label="Voltar"
      >
        <ArrowLeft size={22} />
      </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-white truncate leading-tight">
            Revisão do WhatsApp
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 truncate leading-snug">
            Nada entra no scout sem a sua confirmação
          </p>
        </div>
      </header>
  );
}

function medidaOuVazio(valor: unknown): string {
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor);
  return 'não medido';
}

function ResumoProposta({ lineup }: { lineup: Record<string, unknown> }) {
  const origem = lineup.possessionSource === 'video' ? 'vídeo' : 'não informada';
  const relogio = lineup.clockSnapshot != null ? 'preservado' : 'não havia relógio neste jogo';
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm" data-testid="lineup-proposto">
      <div className="rounded-lg border border-zinc-800 px-3 py-2">
        <dt className="text-xs uppercase tracking-wider text-zinc-400">Segundos com bola</dt>
        <dd className="text-white font-bold">{medidaOuVazio(lineup.possessionSecondsWith)}</dd>
      </div>
      <div className="rounded-lg border border-zinc-800 px-3 py-2">
        <dt className="text-xs uppercase tracking-wider text-zinc-400">Segundos sem bola</dt>
        <dd className="text-white font-bold">{medidaOuVazio(lineup.possessionSecondsWithout)}</dd>
      </div>
      <div className="rounded-lg border border-zinc-800 px-3 py-2">
        <dt className="text-xs uppercase tracking-wider text-zinc-400">Origem da posse</dt>
        <dd className="text-white font-bold">{origem}</dd>
      </div>
      <div className="rounded-lg border border-zinc-800 px-3 py-2">
        <dt className="text-xs uppercase tracking-wider text-zinc-400">Relógio da partida</dt>
        <dd className="text-white font-bold">{relogio}</dd>
      </div>
    </dl>
  );
}

function EstadoCarregando({ onBack }: { onBack: () => void }) {
  return (
    <div className={PAGINA} data-testid="whatsapp-review-page">
      <CabecalhoRevisao onBack={onBack} />
      <main className={`${CONTEUDO} space-y-5 py-5`} data-testid="revisao-conteudo">
        <div
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-6 space-y-4"
          data-testid="estado-carregando"
          aria-busy="true"
          aria-live="polite"
        >
          <h2 className="text-base font-bold text-white">Carregando jogos do WhatsApp</h2>
          <p className={AJUDA}>Aguarde. Nada entra no scout sem a sua confirmação.</p>
          <div className="space-y-3" aria-hidden="true">
            <div className="h-11 rounded-lg bg-zinc-900 border border-zinc-800" />
            <div className="h-28 rounded-xl bg-zinc-900 border border-zinc-800" />
            <div className="h-28 rounded-xl bg-zinc-900 border border-zinc-800" />
          </div>
        </div>
      </main>
    </div>
  );
}

function CartoesRastreio({ tracks }: { tracks: TrackWhatsApp[] }) {
  return (
    <div className="space-y-2 sm:hidden" data-testid="cards-tracks">
      {tracks.map((track) => (
        <article key={track.track_id} className="rounded-lg border border-zinc-800 p-3 space-y-2">
          <p className="font-bold text-white">{rotuloRastreio(track.track_id, track.rotulo)}</p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Cor</dt>
              <dd className="text-zinc-200">{track.cor_camisa || 'não informada'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Número</dt>
              <dd className="text-zinc-200">{formatarMedida(track.numero_camisa) || 'não medido'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Posse (s)</dt>
              <dd className="text-zinc-200">{formatarMedida(track.posse_s) || 'não medido'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Trocas</dt>
              <dd className="text-zinc-200">{formatarMedida(track.trocas) || 'não medido'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Desarmes</dt>
              <dd className="text-zinc-200">{formatarMedida(track.desarmes) || 'não medido'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Disputas</dt>
              <dd className="text-zinc-200">{formatarMedida(track.disputas) || 'não medido'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-zinc-400">Certeza</dt>
              <dd className="text-zinc-200">{track.confianca == null ? 'não medido' : `${Math.round(track.confianca * 100)}%`}</dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  );
}

export const WhatsAppReviewPage: React.FC<WhatsAppReviewPageProps> = ({
  onBack,
  jogos = jogosRevisaoSinteticos(),
  carregando,
}) => {
  const [lista, setLista] = useState(() => cloneJogos(jogos));
  const [jogoId, setJogoId] = useState(lista[0]?.id ?? '');
  const [revisao, setRevisao] = useState<RevisaoHumana>({
    status: 'pendente',
    cor_confirmada: false,
    cor_escolhida: null,
    placar_confirmado: false,
  });
  const [proposta, setProposta] = useState<PropostaPublicacao | null>(null);
  const [editandoLance, setEditandoLance] = useState<string | null>(null);
  const [passo, setPasso] = useState<1 | 2 | 3>(1);
  const rodapeRef = useRef<HTMLDivElement>(null);
  const [alturaRodape, setAlturaRodape] = useState(0);

  const jogo = lista.find((item) => item.id === jogoId) ?? lista[0];
  const coletaExistente = jogo ? jogoTemColeta(jogo.jogoAtual) : false;
  const atletas = atletasSinteticosParaTroca();

  const preview = useMemo(() => {
    if (!jogo) return null;
    return proporPublicacao(anotacaoDoJogo(jogo), jogo.jogoAtual, revisao, jogo.lances);
  }, [jogo, revisao]);

  useLayoutEffect(() => {
    const rodape = rodapeRef.current;
    if (!rodape) {
      setAlturaRodape(0);
      return;
    }
    const medir = () => setAlturaRodape(Math.ceil(rodape.getBoundingClientRect().height));
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(rodape);
    return () => observer.disconnect();
  }, [passo, jogo?.id, carregando]);

  if (pediuCarregamento(carregando)) {
    return <EstadoCarregando onBack={onBack} />;
  }

  if (!jogo) {
    return (
      <div className={PAGINA} data-testid="whatsapp-review-page">
        <CabecalhoRevisao onBack={onBack} />
        <main className={`${CONTEUDO} space-y-5 py-5`} data-testid="revisao-conteudo">
          <div
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 sm:px-5 py-8 space-y-2 text-center"
            data-testid="estado-vazio"
          >
            <h2 className="text-base font-bold text-white">Nenhum jogo para revisar</h2>
            <p className={`${AJUDA} max-w-md mx-auto`}>
              Quando chegar um jogo do WhatsApp, ele aparece aqui. Nada entra no scout sem a sua
              confirmação.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const atualizarJogo = (patch: Partial<JogoRevisaoWhatsApp>) => {
    setLista((atual) => atual.map((item) => (item.id === jogo.id ? { ...item, ...patch } : item)));
    setProposta(null);
    setRevisao((atual) => ({ ...atual, status: 'pendente' }));
  };

  const atualizarLance = (lanceId: string, patch: Partial<LanceWhatsApp>) => {
    atualizarJogo({
      lances: jogo.lances.map((lance) => (lance.id === lanceId ? { ...lance, ...patch } : lance)),
    });
  };

  const marcarLance = (lanceId: string, status: LanceStatus) => {
    atualizarLance(lanceId, { status });
    setEditandoLance(null);
  };

  const confirmarRevisao = () => {
    const proxima: RevisaoHumana = { ...revisao, status: 'aceito' };
    setRevisao(proxima);
    setProposta(proporPublicacao(anotacaoDoJogo(jogo), jogo.jogoAtual, proxima, jogo.lances));
  };

  const rejeitarRevisao = () => {
    const proxima: RevisaoHumana = { ...revisao, status: 'rejeitado' };
    setRevisao(proxima);
    setProposta(proporPublicacao(anotacaoDoJogo(jogo), jogo.jogoAtual, proxima, jogo.lances));
  };

  const bloqueiosPrevios =
    preview && revisao.status !== 'aceito'
      ? preview.motivos.filter((motivo) => motivo !== 'revisao_humana_pendente')
      : [];

  return (
    <div className={PAGINA} data-testid="whatsapp-review-page">
      <CabecalhoRevisao onBack={onBack} />

      <main
        className={`${CONTEUDO} ${passo === 2 ? 'space-y-2 py-2 max-sm:px-3' : 'space-y-5 py-5'}`}
        data-testid="revisao-conteudo"
        style={{ paddingBottom: alturaRodape > 0 ? alturaRodape + 16 : undefined }}
      >
        <div
          className="rounded-xl border border-amber-700/50 bg-amber-950/30 px-4 py-3 text-sm text-amber-100"
          data-testid="aviso-sintetico"
        >
          Exemplo de treino. Nada é gravado.
        </div>

        <label className={ROTULO}>
          Jogo vindo do WhatsApp
          <select
            className={CAMPO}
            value={jogo.id}
            data-testid="seletor-jogo"
            onChange={(event) => {
              setJogoId(event.target.value);
              setRevisao({
                status: 'pendente',
                cor_confirmada: false,
                cor_escolhida: null,
                placar_confirmado: false,
              });
              setProposta(null);
              setEditandoLance(null);
              setPasso(1);
            }}
          >
            {lista.map((item) => (
              <option key={item.id} value={item.id}>
                {item.titulo}
              </option>
            ))}
          </select>
        </label>

        {coletaExistente && (
          <div
            className="rounded-xl border border-rose-800/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-100"
            data-testid="aviso-coleta"
          >
            Este jogo já tem coleta humana. A análise do vídeo fica ao lado e não sobrescreve o scout.
          </div>
        )}

        <div className="flex flex-wrap gap-2" data-testid="revisao-passos">
          {([
            [1, 'Cor'],
            [2, 'Placar'],
            [3, 'Lances'],
          ] as const).map(([numero, rotulo]) => (
            <button
              key={numero}
              type="button"
              data-testid={`revisao-passo-${numero}`}
              aria-current={passo === numero ? 'step' : undefined}
              onClick={() => setPasso(numero)}
              className={`min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-bold ${
                passo === numero
                  ? 'border-[#00f0ff] bg-[#00f0ff] text-black'
                  : 'border-zinc-700 text-zinc-300'
              }`}
            >
              {numero}. {rotulo}
            </button>
          ))}
        </div>

        {passo === 1 && (
        <section className={SECAO}>
          <h2 className={TITULO}>Cor do time</h2>
          <p className={AJUDA}>
            Marque a cor do seu time.
          </p>
          <div className="flex flex-wrap gap-2">
            {jogo.cores.map((cor) => (
              <button
                key={cor}
                type="button"
                data-testid={`cor-${cor}`}
                onClick={() => {
                  setRevisao((atual) => ({
                    ...atual,
                    cor_escolhida: cor,
                    cor_confirmada: false,
                    status: 'pendente',
                  }));
                  setProposta(null);
                }}
                className={`min-h-[44px] min-w-[44px] flex-1 sm:flex-none px-4 rounded-lg border text-sm font-bold uppercase tracking-wider ${
                  revisao.cor_escolhida === cor
                    ? 'border-[#00f0ff] bg-[#00f0ff] text-black'
                    : 'border-zinc-700 text-zinc-300'
                }`}
              >
                {cor}
              </button>
            ))}
          </div>
          <label className={CHECK_LABEL}>
            <input
              type="checkbox"
              className={CHECKBOX}
              data-testid="confirmar-cor"
              checked={revisao.cor_confirmada}
              disabled={!revisao.cor_escolhida}
              onChange={(event) => {
                setRevisao((atual) => ({
                  ...atual,
                  cor_confirmada: event.target.checked,
                  status: 'pendente',
                }));
                setProposta(null);
              }}
            />
            Confirmo que {revisao.cor_escolhida || 'esta cor'} é a do meu time
          </label>
        </section>
        )}

        {passo === 2 && (
        <>
        <section className={`${SECAO} max-sm:p-3 max-sm:space-y-2`}>
          <h2 className={TITULO}>Posse estimada</h2>
          <p className={`${AJUDA} max-sm:hidden`}>
            Campo vazio: a posse não foi medida.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <label className={ROTULO}>
              Segundos com bola
              <input
                data-testid="posse-com"
                className={CAMPO}
                inputMode="decimal"
                placeholder="não medido"
                value={formatarMedida(jogo.possessionSecondsWith)}
                onChange={(event) =>
                  atualizarJogo({ possessionSecondsWith: parseSegundos(event.target.value) })
                }
              />
            </label>
            <label className={ROTULO}>
              Segundos sem bola
              <input
                data-testid="posse-sem"
                className={CAMPO}
                inputMode="decimal"
                placeholder="não medido"
                value={formatarMedida(jogo.possessionSecondsWithout)}
                onChange={(event) =>
                  atualizarJogo({ possessionSecondsWithout: parseSegundos(event.target.value) })
                }
              />
            </label>
          </div>
        </section>

        <section className={`${SECAO} max-sm:p-3 max-sm:space-y-2`}>
          <h2 className={TITULO}>Placar</h2>
          <p className={`${AJUDA} max-sm:hidden`}>Gol e placar só mudam com a sua confirmação.</p>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <label className={ROTULO}>
              Nosso
              <input
                data-testid="placar-nosso"
                className={CAMPO}
                inputMode="numeric"
                placeholder="em branco"
                value={formatarMedida(jogo.placarNosso)}
                onChange={(event) => {
                  atualizarJogo({ placarNosso: parsePlacar(event.target.value) });
                  setRevisao((atual) => ({ ...atual, placar_confirmado: false }));
                }}
              />
            </label>
            <label className={ROTULO}>
              Adversário
              <input
                data-testid="placar-adversario"
                className={CAMPO}
                inputMode="numeric"
                placeholder="em branco"
                value={formatarMedida(jogo.placarAdversario)}
                onChange={(event) => {
                  atualizarJogo({ placarAdversario: parsePlacar(event.target.value) });
                  setRevisao((atual) => ({ ...atual, placar_confirmado: false }));
                }}
              />
            </label>
          </div>
          <label className={CHECK_LABEL}>
            <input
              type="checkbox"
              className={CHECKBOX}
              data-testid="confirmar-placar"
              checked={revisao.placar_confirmado}
              onChange={(event) => {
                setRevisao((atual) => ({
                  ...atual,
                  placar_confirmado: event.target.checked,
                  status: 'pendente',
                }));
                setProposta(null);
              }}
            />
            Confirmo o placar
          </label>
        </section>
        </>
        )}

        {passo === 3 && (
        <>
        <section className={SECAO}>
          <h2 className={TITULO}>Quem aparece no vídeo</h2>
          <p className={AJUDA} data-testid="aviso-rastreio">
            O número que o vídeo achou ainda não é o atleta. A tabela por jogador fica vazia até você dizer quem é quem.
          </p>
          {jogo.tracks.length === 0 ? (
            <div
              className="rounded-lg border border-dashed border-zinc-700 bg-black/40 px-4 py-5"
              data-testid="tracks-vazio"
            >
              <p className="text-sm font-bold text-white">Nenhum jogador identificado neste vídeo</p>
              <p className={`${AJUDA} mt-1`}>
                Sem essa identificação, a tabela por atleta continua vazia.
              </p>
            </div>
          ) : (
            <>
              <CartoesRastreio tracks={jogo.tracks} />
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm" data-testid="tabela-tracks">
                  <thead className="text-zinc-400 text-left">
                    <tr>
                      <th className="py-2 pr-3">No vídeo</th>
                      <th className="py-2 pr-3">Cor</th>
                      <th className="py-2 pr-3">Número</th>
                      <th className="py-2 pr-3">Posse (s)</th>
                      <th className="py-2 pr-3">Trocas</th>
                      <th className="py-2 pr-3">Desarmes</th>
                      <th className="py-2 pr-3">Disputas</th>
                      <th className="py-2">Certeza</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jogo.tracks.map((track) => (
                      <tr key={track.track_id} className="border-t border-zinc-800">
                        <td className="py-2 pr-3">{rotuloRastreio(track.track_id, track.rotulo)}</td>
                        <td className="py-2 pr-3">{track.cor_camisa || 'não informada'}</td>
                        <td className="py-2 pr-3">{formatarMedida(track.numero_camisa) || 'não medido'}</td>
                        <td className="py-2 pr-3">{formatarMedida(track.posse_s) || 'não medido'}</td>
                        <td className="py-2 pr-3">{formatarMedida(track.trocas) || 'não medido'}</td>
                        <td className="py-2 pr-3">{formatarMedida(track.desarmes) || 'não medido'}</td>
                        <td className="py-2 pr-3">{formatarMedida(track.disputas) || 'não medido'}</td>
                        <td className="py-2">{track.confianca == null ? 'não medido' : `${Math.round(track.confianca * 100)}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <p className="text-xs leading-relaxed text-zinc-400" data-testid="passes-ocultos">
            Os passes do vídeo não entram nesta revisão. Confira chute, desarme e os outros lances.
          </p>
        </section>

        <section className={SECAO}>
          <h2 className={TITULO}>Lances</h2>
          {jogo.lances.length === 0 ? (
            <div
              className="rounded-lg border border-dashed border-zinc-700 bg-black/40 px-4 py-5"
              data-testid="lances-vazio"
            >
              <p className="text-sm font-bold text-white">Nenhum lance para revisar neste jogo</p>
              <p className={`${AJUDA} mt-1`}>Quando o vídeo trouxer lances, eles aparecem aqui para aceitar ou rejeitar.</p>
            </div>
          ) : (
            <ul className="space-y-3" data-testid="lista-lances">
              {jogo.lances.map((lance) => (
                <li
                  key={lance.id}
                  className="rounded-lg border border-zinc-800 p-3 space-y-3"
                  data-testid={`lance-${lance.id}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-white">
                        {lance.tipo} · {lance.tempo}
                      </p>
                      <p className="text-xs leading-relaxed text-zinc-400">
                        {rotuloRastreio(lance.track_id)}
                        {lance.numero_camisa != null ? ` · camisa ${lance.numero_camisa}` : ' · sem número'}
                        {lance.atleta ? ` · ${lance.atleta}` : ' · atleta ainda não identificado'}
                        {lance.confianca != null ? ` · certeza ${Math.round(lance.confianca * 100)}%` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-xs uppercase tracking-wider font-bold ${
                        lance.status === 'aceito'
                          ? 'text-emerald-400'
                          : lance.status === 'rejeitado'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }`}
                      data-testid={`status-${lance.id}`}
                    >
                      {rotuloStatusLance(lance.status)}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid={`aceitar-${lance.id}`}
                      onClick={() => marcarLance(lance.id, 'aceito')}
                      className={`${BOTAO_LANCE} bg-emerald-600 text-white`}
                    >
                      <Check size={16} /> Aceitar
                    </button>
                    <button
                      type="button"
                      data-testid={`rejeitar-${lance.id}`}
                      onClick={() => marcarLance(lance.id, 'rejeitado')}
                      className={`${BOTAO_LANCE} bg-zinc-800 text-white`}
                    >
                      <X size={16} /> Rejeitar
                    </button>
                    <button
                      type="button"
                      data-testid={`editar-${lance.id}`}
                      onClick={() => setEditandoLance(lance.id)}
                      className={`${BOTAO_LANCE} border border-zinc-700 text-zinc-100`}
                    >
                      <Pencil size={16} /> Trocar atleta
                    </button>
                  </div>
                  {editandoLance === lance.id && (
                    <label className={ROTULO}>
                      Atleta
                      <select
                        data-testid={`atleta-${lance.id}`}
                        className={CAMPO}
                        value={lance.atleta ?? 'pendente'}
                        onChange={(event) => {
                          const valor = event.target.value;
                          atualizarLance(lance.id, {
                            atleta: valor === 'pendente' ? null : valor,
                          });
                          setEditandoLance(null);
                        }}
                      >
                        {atletas.map((nome) => (
                          <option key={nome} value={nome}>
                            {nome === 'pendente' ? 'ainda não identificado' : nome}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        </>
        )}

        {bloqueiosPrevios.length > 0 && (
          <div
            className="rounded-xl border border-amber-700/50 bg-amber-950/20 px-4 py-3 space-y-2"
            data-testid="bloqueios-previos"
          >
            <h2 className="text-sm font-bold text-amber-100">Para publicar, falta</h2>
            <ul className="text-sm text-amber-100/90 space-y-1">
              {bloqueiosPrevios.map((motivo) => (
                <li key={motivo}>{motivoLabel(motivo)}</li>
              ))}
            </ul>
          </div>
        )}

        {proposta && (
          <section
            className={`rounded-xl border p-4 sm:p-5 space-y-3 mb-4 ${
              proposta.permitido
                ? 'border-emerald-800/60 bg-emerald-950/20'
                : 'border-rose-800/60 bg-rose-950/20'
            }`}
            data-testid="resultado-proposta"
          >
            <h2 className={TITULO}>Proposta de publicação</h2>
            <p data-testid="proposta-permitido" className="text-sm text-zinc-100">
              {proposta.permitido
                ? 'Revisão aceita. A proposta está pronta. Nada foi gravado no scout.'
                : 'Publicação bloqueada. O scout do jogo não mudou.'}
            </p>
            <p className="text-sm text-zinc-300" data-testid="gravar-banco">
              Nada é gravado no banco.
            </p>
            {proposta.motivos.length > 0 && (
              <ul className="text-sm text-amber-200 space-y-1" data-testid="proposta-motivos">
                {proposta.motivos.map((motivo) => (
                  <li key={motivo}>{motivoLabel(motivo)}</li>
                ))}
              </ul>
            )}
            {proposta.lineup_proposto && <ResumoProposta lineup={proposta.lineup_proposto} />}
          </section>
        )}
      </main>

      <div
        ref={rodapeRef}
        className="shrink-0 border-t border-zinc-800 bg-black px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        data-testid="revisao-acoes"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2">
          {passo < 3 ? (
            <button
              type="button"
              data-testid="revisao-proximo"
              onClick={() => setPasso((atual) => (atual === 1 ? 2 : 3))}
              className="min-h-14 w-full rounded-lg bg-[#00f0ff] px-5 text-base font-black uppercase tracking-wider text-black"
            >
              {passo === 1 ? 'Seguir para o placar' : 'Seguir para os lances'}
            </button>
          ) : (
            <button
              type="button"
              data-testid="confirmar-revisao"
              onClick={confirmarRevisao}
              className="min-h-14 w-full rounded-lg bg-[#00f0ff] px-5 text-base font-black uppercase tracking-wider text-black"
            >
              Confirmar revisão
            </button>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            {passo < 3 ? (
              <button
                type="button"
                data-testid="confirmar-revisao"
                onClick={confirmarRevisao}
                className="min-h-[44px] w-full rounded-lg border border-zinc-700 px-4 text-sm font-bold text-zinc-200 sm:w-auto"
              >
                Confirmar revisão
              </button>
            ) : null}
            <button
              type="button"
              data-testid="rejeitar-revisao"
              onClick={rejeitarRevisao}
              className="min-h-[44px] w-full rounded-lg border border-zinc-700 px-4 text-sm font-bold sm:w-auto"
            >
              Rejeitar análise
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
