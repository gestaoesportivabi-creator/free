import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Pencil, X } from 'lucide-react';
import {
  anotacaoDoJogo,
  atletasSinteticosParaTroca,
  formatarMedida,
  jogosRevisaoSinteticos,
  jogoTemColeta,
  motivoLabel,
  proporPublicacao,
  type JogoRevisaoWhatsApp,
  type LanceStatus,
  type LanceWhatsApp,
  type PropostaPublicacao,
  type RevisaoHumana,
} from '../../utils/whatsappReview';

interface WhatsAppReviewPageProps {
  onBack: () => void;
  jogos?: JogoRevisaoWhatsApp[];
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

export const WhatsAppReviewPage: React.FC<WhatsAppReviewPageProps> = ({
  onBack,
  jogos = jogosRevisaoSinteticos(),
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

  const jogo = lista.find((item) => item.id === jogoId) ?? lista[0];
  const coletaExistente = jogo ? jogoTemColeta(jogo.jogoAtual) : false;
  const atletas = atletasSinteticosParaTroca();

  const preview = useMemo(() => {
    if (!jogo) return null;
    return proporPublicacao(anotacaoDoJogo(jogo), jogo.jogoAtual, revisao, jogo.lances);
  }, [jogo, revisao]);

  if (!jogo) {
    return (
      <div className="platform-font min-h-screen bg-black text-zinc-100 p-6">
        <p>Nenhum jogo sintético para revisar.</p>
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

  return (
    <div
      className="platform-font flex h-[100dvh] max-h-[100dvh] min-h-0 flex-col overflow-hidden bg-black text-zinc-100"
      data-testid="whatsapp-review-page"
    >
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
          <h1 className="text-base font-bold text-white truncate">Revisão do WhatsApp</h1>
          <p className="text-xs text-zinc-500 truncate">Nada entra no scout sem a sua confirmação</p>
        </div>
      </header>

      <main
        className="min-h-0 flex-1 overflow-y-auto max-w-5xl w-full mx-auto px-3 sm:px-6 py-4 space-y-4"
        data-testid="revisao-conteudo"
      >
        <div
          className="rounded-xl border border-amber-700/50 bg-amber-950/30 px-4 py-3 text-sm text-amber-100"
          data-testid="aviso-sintetico"
        >
          Dados sintéticos de demonstração. Não é partida real e nada é gravado no banco.
        </div>

        <label className="block text-sm text-zinc-400">
          Jogo vindo do WhatsApp
          <select
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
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

        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#00f0ff]">Cor do time</h2>
          <p className="text-sm text-zinc-400">
            O técnico diz qual cor é a do time dele. Sem isso, nada é publicado.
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
                className={`min-h-[44px] px-4 rounded-lg border text-sm font-bold uppercase tracking-wider ${
                  revisao.cor_escolhida === cor
                    ? 'border-[#00f0ff] bg-[#00f0ff] text-black'
                    : 'border-zinc-700 text-zinc-300'
                }`}
              >
                {cor}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-200">
            <input
              type="checkbox"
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

        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#00f0ff]">
            Posse estimada
          </h2>
          <p className="text-sm text-zinc-400">
            Estimativa do vídeo. Célula vazia é não medido, não zero. Passe fica fora do MVP.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-sm text-zinc-400">
              Segundos com bola
              <input
                data-testid="posse-com"
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                inputMode="decimal"
                value={formatarMedida(jogo.possessionSecondsWith)}
                onChange={(event) =>
                  atualizarJogo({ possessionSecondsWith: parseSegundos(event.target.value) })
                }
              />
            </label>
            <label className="text-sm text-zinc-400">
              Segundos sem bola
              <input
                data-testid="posse-sem"
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                inputMode="decimal"
                value={formatarMedida(jogo.possessionSecondsWithout)}
                onChange={(event) =>
                  atualizarJogo({ possessionSecondsWithout: parseSegundos(event.target.value) })
                }
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#00f0ff]">Placar</h2>
          <p className="text-sm text-zinc-400">Gol e placar só mudam com a sua confirmação.</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-zinc-400">
              Nosso
              <input
                data-testid="placar-nosso"
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                inputMode="numeric"
                value={formatarMedida(jogo.placarNosso)}
                onChange={(event) => {
                  atualizarJogo({ placarNosso: parsePlacar(event.target.value) });
                  setRevisao((atual) => ({ ...atual, placar_confirmado: false }));
                }}
              />
            </label>
            <label className="text-sm text-zinc-400">
              Adversário
              <input
                data-testid="placar-adversario"
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
                inputMode="numeric"
                value={formatarMedida(jogo.placarAdversario)}
                onChange={(event) => {
                  atualizarJogo({ placarAdversario: parsePlacar(event.target.value) });
                  setRevisao((atual) => ({ ...atual, placar_confirmado: false }));
                }}
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-200">
            <input
              type="checkbox"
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

        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3 overflow-x-auto">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#00f0ff]">
            Rastreios (não são atletas)
          </h2>
          <p className="text-sm text-zinc-400" data-testid="aviso-rastreio">
            ID de rastreio não é jogador. A tabela por atleta fica vazia até a identidade ser reunida.
          </p>
          <table className="w-full text-sm" data-testid="tabela-tracks">
            <thead className="text-zinc-500 text-left">
              <tr>
                <th className="py-2 pr-3">Track</th>
                <th className="py-2 pr-3">Cor</th>
                <th className="py-2 pr-3">Número</th>
                <th className="py-2 pr-3">Posse (s)</th>
                <th className="py-2 pr-3">Trocas</th>
                <th className="py-2 pr-3">Desarmes</th>
                <th className="py-2 pr-3">Disputas</th>
                <th className="py-2">Confiança</th>
              </tr>
            </thead>
            <tbody>
              {jogo.tracks.map((track) => (
                <tr key={track.track_id} className="border-t border-zinc-800">
                  <td className="py-2 pr-3">{track.rotulo || `track-${track.track_id}`}</td>
                  <td className="py-2 pr-3">{track.cor_camisa || ''}</td>
                  <td className="py-2 pr-3">{formatarMedida(track.numero_camisa)}</td>
                  <td className="py-2 pr-3">{formatarMedida(track.posse_s)}</td>
                  <td className="py-2 pr-3">{formatarMedida(track.trocas)}</td>
                  <td className="py-2 pr-3">{formatarMedida(track.desarmes)}</td>
                  <td className="py-2 pr-3">{formatarMedida(track.disputas)}</td>
                  <td className="py-2">{formatarMedida(track.confianca)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-zinc-500" data-testid="passes-ocultos">
            Passe fora do MVP: a folha não mostra passe, mesmo se o detector mandou contagem.
          </p>
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#00f0ff]">Lances</h2>
          <ul className="space-y-3" data-testid="lista-lances">
            {jogo.lances.map((lance) => (
              <li
                key={lance.id}
                className="rounded-lg border border-zinc-800 p-3 space-y-2"
                data-testid={`lance-${lance.id}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-white">
                      {lance.tipo} · {lance.tempo}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {lance.track_id != null ? `track ${lance.track_id}` : 'track ?'}
                      {lance.numero_camisa != null ? ` · camisa ${lance.numero_camisa}` : ' · sem número'}
                      {lance.atleta ? ` · ${lance.atleta}` : ' · atleta pendente'}
                      {lance.confianca != null ? ` · confiança ${lance.confianca}` : ''}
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
                    {lance.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid={`aceitar-${lance.id}`}
                    onClick={() => marcarLance(lance.id, 'aceito')}
                    className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-white text-sm font-bold flex items-center gap-1"
                  >
                    <Check size={16} /> Aceitar
                  </button>
                  <button
                    type="button"
                    data-testid={`rejeitar-${lance.id}`}
                    onClick={() => marcarLance(lance.id, 'rejeitado')}
                    className="min-h-[40px] px-3 rounded-lg bg-zinc-800 text-white text-sm font-bold flex items-center gap-1"
                  >
                    <X size={16} /> Rejeitar
                  </button>
                  <button
                    type="button"
                    data-testid={`editar-${lance.id}`}
                    onClick={() => setEditandoLance(lance.id)}
                    className="min-h-[40px] px-3 rounded-lg border border-zinc-700 text-sm font-bold flex items-center gap-1"
                  >
                    <Pencil size={16} /> Trocar atleta
                  </button>
                </div>
                {editandoLance === lance.id && (
                  <label className="block text-sm text-zinc-400">
                    Atleta
                    <select
                      data-testid={`atleta-${lance.id}`}
                      className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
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
                          {nome}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </li>
            ))}
          </ul>
        </section>

        {preview && preview.motivos.length > 0 && revisao.status !== 'aceito' && (
          <ul className="text-sm text-zinc-400 space-y-1" data-testid="bloqueios-previos">
            {preview.motivos
              .filter((motivo) => motivo !== 'revisao_humana_pendente')
              .map((motivo) => (
                <li key={motivo}>{motivoLabel(motivo)}</li>
              ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2 pb-8">
          <button
            type="button"
            data-testid="confirmar-revisao"
            onClick={confirmarRevisao}
            className="min-h-[44px] px-4 rounded-lg bg-[#00f0ff] text-black font-black uppercase tracking-wider text-sm"
          >
            Confirmar revisão
          </button>
          <button
            type="button"
            data-testid="rejeitar-revisao"
            onClick={rejeitarRevisao}
            className="min-h-[44px] px-4 rounded-lg border border-zinc-700 text-sm font-bold"
          >
            Rejeitar análise
          </button>
        </div>

        {proposta && (
          <section
            className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-2 mb-8"
            data-testid="resultado-proposta"
          >
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#00f0ff]">
              Proposta de publicação
            </h2>
            <p data-testid="proposta-permitido">
              {proposta.permitido
                ? 'Revisão aceita. A proposta está pronta. Nada foi gravado no scout.'
                : 'Publicação bloqueada. O scout do jogo não mudou.'}
            </p>
            <p className="text-sm text-zinc-400" data-testid="gravar-banco">
              gravar_banco: {String(proposta.gravar_banco)}
            </p>
            {proposta.motivos.length > 0 && (
              <ul className="text-sm text-amber-200 space-y-1" data-testid="proposta-motivos">
                {proposta.motivos.map((motivo) => (
                  <li key={motivo}>{motivoLabel(motivo)}</li>
                ))}
              </ul>
            )}
            {proposta.lineup_proposto && (
              <pre
                className="text-xs bg-black/60 rounded-lg p-3 overflow-x-auto text-zinc-300"
                data-testid="lineup-proposto"
              >
                {JSON.stringify(proposta.lineup_proposto, null, 2)}
              </pre>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
