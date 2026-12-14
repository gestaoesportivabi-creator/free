import React from 'react';
import {
  PLANS_CTA_HREF,
  PLANS_CTA_LABEL,
  trialExpiredMatchSaveMessage,
} from '../utils/trialExpiredSave';

/**
 * Aviso no formulário quando o servidor responde 402 trial_expired.
 * Substitui o confirm/alert nativo: o formulário continua aberto e o texto explica o que fazer.
 */
export const TrialExpiredNotice: React.FC<{ dataKeptLocally?: boolean }> = ({
  dataKeptLocally = true,
}) => {
  return (
    <div
      role="alert"
      data-testid="trial-expired-notice"
      className="mb-4 rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 space-y-2"
    >
      <p className="text-sm text-amber-50 font-semibold leading-relaxed">
        {trialExpiredMatchSaveMessage(dataKeptLocally)}
      </p>
      <p className="text-xs text-amber-100/90 leading-relaxed">
        O período de teste desta conta venceu, então o servidor não grava mais. Para voltar a
        salvar, fale com o Scout 21 e escolha um plano. O que está neste formulário continua aqui.
      </p>
      <a
        href={PLANS_CTA_HREF}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="trial-expired-plans-cta"
        className="inline-flex text-xs font-bold uppercase text-[#00f0ff] hover:text-white"
      >
        {PLANS_CTA_LABEL}
      </a>
    </div>
  );
};
