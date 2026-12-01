import React from 'react';
import { useInView } from '../useInView';
import { SignupLink } from '../shared/Cta';
import type { GoToSignup } from '../types';

const PSE_KEYS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const AntesDoTreino: React.FC<{ goToSignup: GoToSignup }> = ({ goToSignup }) => {
  const [chatRef, chatIn] = useInView<HTMLDivElement>(0.35);

  return (
    <section id="atleta" className="s21-section" aria-labelledby="atleta-title">
      <div className="s21-wrap">
        <div className="s21-section__head">
          <p className="s21-label">
            <strong>Antes do treino</strong> · Ter 07:00
          </p>
          <h2 id="atleta-title" className="s21-h2">
            O atleta responde no Telegram. Você vê quem está pronto.
          </h2>
        </div>

        <div className="s21-split">
          <div>
            <div ref={chatRef} className={`s21-chat${chatIn ? ' is-in' : ''}`} role="img" aria-label="Exemplo de conversa com o bot do SCOUT21 no Telegram">
              <div className="s21-chat__head" aria-hidden="true">
                <span className="s21-chat__avatar">
                  <img src="/landing/logo-mark.png" alt="" width={149} height={96} />
                </span>
                <span>
                  <strong>SCOUT21</strong>
                  <span>@scout21bot</span>
                </span>
              </div>
              <div className="s21-msg" aria-hidden="true">
                <p>Bom dia, Lucas!</p>
                <p className="s21-msg__muted">Pendente · Bem-estar diário</p>
                <p className="s21-msg__muted">Pendente · PSE treino</p>
              </div>
              <div className="s21-msg s21-msg--me" aria-hidden="true">
                /preencher
              </div>
              <div className="s21-msg" aria-hidden="true">
                <p>PSE do treino (0 = repouso, 10 = máximo):</p>
                <div className="s21-keys">
                  {PSE_KEYS.map((k) => (
                    <span key={k} data-on={k === 7}>
                      {k}
                    </span>
                  ))}
                </div>
              </div>
              <div className="s21-msg" aria-hidden="true">
                <p>PSE treino registrado!</p>
              </div>
            </div>
            <div className="s21-alert">
              <p>Alerta interpretativo · painel</p>
              <p>Atenção: recuperação insuficiente e carga elevada. Vale monitorar sono e volume.</p>
            </div>
            <p className="s21-caption">Mensagens e alerta com o texto real do produto. Atleta fictício.</p>
          </div>

          <div>
            <ul className="s21-points">
              <li>
                <strong>Lembrete às 7h</strong>
                O bot avisa cada atleta do que falta. <code>/hoje</code> mostra o dia, <code>/preencher</code> resolve em
                uns 30 segundos.
              </li>
              <li>
                <strong>Sem app, sem senha nova</strong>
                Sono, humor, estresse, dor e PSE em botões. O atleta nem abre o painel.
              </li>
              <li>
                <strong>Carga que você entende</strong>
                ACWR 7/28 por atleta: a carga da semana contra a do mês, sem planilha de preparador.
              </li>
              <li>
                <strong>Alerta que explica</strong>
                Em vez de um número solto, uma frase com o próximo passo: recuperação, carga, sono ou bem-estar.
              </li>
            </ul>
            <div className="s21-section__cta">
              <SignupLink where="telegram" goToSignup={goToSignup} label="Ligar meu elenco ao Telegram" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
