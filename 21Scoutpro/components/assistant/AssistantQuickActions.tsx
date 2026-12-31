import React from 'react';

interface AssistantQuickActionsProps {
  isAthlete: boolean;
  isAdmin?: boolean;
  disabled: boolean;
  onSelect: (message: string) => void;
}

const ADMIN_ACTIONS = [
  { label: 'Visão geral', message: 'Puxe a visão geral da plataforma: usuarios, equipes e uso do assistente.' },
  { label: 'Usuários', message: 'Liste os usuarios cadastrados na plataforma com plano e equipes.' },
  { label: 'Tenants', message: 'Liste tecnicos e clubes com equipes vinculadas.' },
  { label: 'Atividade', message: 'Mostre atividade recente do assistente web e Telegram.' },
  {
    label: 'YouTube Scout',
    message: 'Como funciona o envio de vídeo para análise?',
  },
  { label: 'Menu admin', message: 'Mostre o menu completo administrativo da plataforma.' },
];

const STAFF_ACTIONS = [
  { label: 'Último jogo', message: 'Qual foi o último jogo da minha equipe? Resuma placar, desempenho e destaques.' },
  { label: 'Elenco', message: 'Mostre um resumo do elenco atual: titulares, reservas e situação física.' },
  { label: 'Adversário', message: 'Quem é o próximo adversário? Dê um panorama tático e estatístico.' },
  {
    label: 'YouTube Scout',
    message: 'Como funciona o envio de vídeo para análise?',
  },
  { label: 'Menu', message: 'Mostre o menu completo do assistente Scout21, incluindo YouTube Scout PRO.' },
];

const ATHLETE_ACTIONS = [
  { label: 'Meu PSE', message: 'Como está meu PSE recente? Resuma os últimos registros.' },
  { label: 'Bem-estar', message: 'Resuma meu bem-estar e sono dos últimos dias.' },
  { label: 'Agenda', message: 'O que tenho na agenda esta semana?' },
  { label: 'Menu', message: 'Quais opções você pode me ajudar como atleta?' },
];

export const AssistantQuickActions: React.FC<AssistantQuickActionsProps> = ({
  isAthlete,
  isAdmin = false,
  disabled,
  onSelect,
}) => {
  const actions = isAthlete ? ATHLETE_ACTIONS : isAdmin ? ADMIN_ACTIONS : STAFF_ACTIONS;

  return (
    <div className="flex flex-wrap gap-2 pb-2 px-3 sm:px-4">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(action.message)}
          className={`shrink-0 min-h-[44px] px-3 sm:px-4 py-2 rounded-full border text-sm whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-[#00f0ff]/50 ${
            action.label === 'YouTube Scout'
              ? 'border-[#00f0ff]/50 bg-[#00f0ff]/15 text-[#00f0ff] font-semibold'
              : 'border-[#00f0ff]/30 bg-[#00f0ff]/5 text-[#00f0ff] hover:bg-[#00f0ff]/15'
          }`}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
};
