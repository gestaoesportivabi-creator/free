import React from 'react';

interface LoadingMessageProps {
  activeTab?: string;
}

const TAB_MESSAGES: Record<string, string> = {
  team: 'Carregando o elenco…',
  table: 'Carregando os jogos…',
  championship: 'Carregando a tabela de campeonato…',
  'time-control': 'Carregando os tempos de jogo…',
  general: 'Carregando o scout coletivo…',
  individual: 'Carregando a análise individual…',
  physical: 'Carregando o monitoramento…',
  assessment: 'Carregando as avaliações…',
  ranking: 'Carregando o ranking…',
  video: 'Carregando o vídeo…',
  schedule: 'Carregando a agenda…',
  settings: 'Carregando as configurações…',
  dashboard: 'Carregando a visão geral…',
  pse: 'Carregando a PSE…',
  psr: 'Carregando o PSR…',
  wellness: 'Carregando o bem-estar…',
  'athlete-home': 'Carregando o portal do atleta…',
  'athlete-pse': 'Carregando a PSE…',
  'athlete-psr': 'Carregando o PSR…',
  'athlete-wellness': 'Carregando o bem-estar…',
  'athlete-profile': 'Carregando o perfil…',
  default: 'Carregando…',
};

export const LoadingMessage: React.FC<LoadingMessageProps> = ({ activeTab = 'dashboard' }) => {
  const message = TAB_MESSAGES[activeTab] || TAB_MESSAGES.default;

  return (
    <div
      className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-4 px-4 py-12"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#00f0ff] border-t-transparent" />
      <p className="text-center text-sm font-medium tracking-wide text-zinc-300">{message}</p>
    </div>
  );
};
