import React, { useCallback, useRef, useState } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { User } from '../types';
import { getApiUrl } from '../config';
import { track, trackSignupCompleted } from '../utils/analytics';

const LOGO_IMAGE = '/public-logo.png.png';

interface SignUpProps {
  onSignedUp: (user: User) => void;
  onGoToLogin: () => void;
  onBackToHome?: () => void;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  teamName?: string;
  acceptedTerms?: string;
  general?: string;
}

/** Espelha `validatePassword` do backend — evita ida ao servidor para erro óbvio. */
function passwordIssue(password: string): string | null {
  if (password.length < 8) return 'Use pelo menos 8 caracteres.';
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Combine pelo menos uma letra e um número.';
  }
  return null;
}

/** Backend ainda exige teamName ≥ 2; se vazio, derivamos um padrão seguro. */
function resolveTeamName(teamName: string, fullName: string): string {
  const trimmed = teamName.trim();
  if (trimmed.length >= 2) return trimmed;
  const first = fullName.trim().split(/\s+/)[0] || 'Treinador';
  return `Equipe de ${first}`.slice(0, 255);
}

const inputClass =
  'w-full bg-black/60 border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm ' +
  'placeholder:text-zinc-600 outline-none transition-colors focus:border-[#00f0ff] ' +
  'focus:ring-1 focus:ring-[#00f0ff]/40 focus-visible:ring-2 focus-visible:ring-[#00f0ff]/70';

const labelClass = 'block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5';

export const SignUp: React.FC<SignUpProps> = ({ onSignedUp, onGoToLogin, onBackToHome }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teamName, setTeamName] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);

  const checkSeq = useRef(0);

  const checkEmailAvailability = useCallback(async (candidate: string) => {
    const value = candidate.trim().toLowerCase();
    if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return;

    const seq = ++checkSeq.current;
    try {
      const response = await fetch(`${getApiUrl()}/auth/check-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value }),
      });
      const result = await response.json();
      if (seq !== checkSeq.current) return;
      setEmailTaken(result?.available === false);
    } catch {
      // Silencioso: o cadastro valida de novo no servidor.
    }
  }, []);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (name.trim().length < 3) next.name = 'Informe seu nome completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) next.email = 'Informe um e-mail válido.';
    const pwIssue = passwordIssue(password);
    if (pwIssue) next.password = pwIssue;
    // teamName opcional no UI — se preenchido, ainda valida comprimento
    if (teamName.trim().length === 1) next.teamName = 'Use pelo menos 2 caracteres ou deixe em branco.';
    if (!acceptedTerms) next.acceptedTerms = 'É necessário aceitar os termos para continuar.';
    return next;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const resolvedTeam = resolveTeamName(teamName, name);

    try {
      const response = await fetch(`${getApiUrl()}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          teamName: resolvedTeam,
          acceptedTerms: true,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const field = result?.field as keyof FieldErrors | undefined;
        const message = result?.message || result?.error || 'Não foi possível criar a conta.';
        setErrors(field && field !== 'general' ? { [field]: message } : { general: message });
        track('signup_error', { reason: result?.error || 'unknown' });
        return;
      }

      const data = result.data;
      localStorage.setItem('token', data.token);
      trackSignupCompleted({ plan: data.user?.planName });
      track('signup_team_autofilled', { autofilled: teamName.trim().length < 2 });

      onSignedUp({
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        role: 'Treinador',
        planName: data.user.planName,
        teamDisplayName: data.user.teamDisplayName,
        equipeId: data.user.equipeId,
        isPlatformAdmin: false,
      });
    } catch {
      setErrors({ general: 'Erro de conexão. Verifique sua internet e tente novamente.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const pwIssue = password ? passwordIssue(password) : null;

  return (
    <div className="min-h-dvh bg-black text-white flex flex-col relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 85% 0%, rgba(0,240,255,0.12) 0%, transparent 55%), linear-gradient(180deg, #000 0%, #09090b 100%)',
        }}
      />

      <header className="relative shrink-0 px-4 py-4 flex items-center justify-between max-w-5xl mx-auto w-full">
        <button
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} /> Voltar ao site
        </button>
        <div className="w-9 h-9 border border-zinc-700 rounded flex items-center justify-center bg-black/80 overflow-hidden">
          <img src={LOGO_IMAGE} alt="SCOUT21" className="w-full h-full object-contain p-0.5" />
        </div>
      </header>

      <main className="relative flex-1 flex items-start justify-center px-4 pb-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8 space-y-3">
            <p className="landing-impact text-3xl text-[#00f0ff]">SCOUT21</p>
            <h1 className="landing-headline text-2xl sm:text-3xl text-white leading-tight">
              Saiba se o elenco aguenta treinar forte hoje
            </h1>
            <p className="landing-body-medium text-sm text-zinc-400 leading-relaxed">
              Crie a conta e comece o teste — prontidão, carga e coleta no mesmo lugar.
            </p>
            <p className="text-xs text-zinc-500 tracking-wide">
              Sem cartão · Produto completo · Cancele quando quiser
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="signup-name" className={labelClass}>
                Nome completo
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como devemos chamar você"
                className={inputClass}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <p className="mt-1.5 text-xs text-red-400">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="signup-email" className={labelClass}>
                E-mail
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailTaken(false);
                }}
                onBlur={(e) => void checkEmailAvailability(e.target.value)}
                placeholder="seu@email.com"
                className={inputClass}
                aria-invalid={Boolean(errors.email) || emailTaken}
              />
              {errors.email && <p className="mt-1.5 text-xs text-red-400">{errors.email}</p>}
              {!errors.email && emailTaken && (
                <p className="mt-1.5 text-xs text-amber-300">
                  Já existe uma conta com este e-mail.{' '}
                  <button type="button" onClick={onGoToLogin} className="underline hover:text-amber-200">
                    Entrar
                  </button>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-password" className={labelClass}>
                Senha
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className={`${inputClass} pr-11`}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="signup-password-hint"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <p
                id="signup-password-hint"
                className={`mt-1.5 text-xs ${
                  errors.password ? 'text-red-400' : !password || pwIssue ? 'text-zinc-500' : 'text-emerald-400'
                }`}
              >
                {errors.password ||
                  pwIssue ||
                  (password ? 'Senha válida.' : 'Pelo menos 8 caracteres, com letra e número.')}
              </p>
            </div>

            <div>
              <label htmlFor="signup-team" className={labelClass}>
                Nome da equipe <span className="normal-case tracking-normal text-zinc-600">(opcional)</span>
              </label>
              <input
                id="signup-team"
                type="text"
                autoComplete="organization"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Pode deixar em branco e ajustar depois"
                className={inputClass}
                aria-invalid={Boolean(errors.teamName)}
              />
              {errors.teamName ? (
                <p className="mt-1.5 text-xs text-red-400">{errors.teamName}</p>
              ) : (
                <p className="mt-1.5 text-xs text-zinc-600">
                  Se vazio, usamos “Equipe de [seu nome]” — você renomeia no app.
                </p>
              )}
            </div>

            <label
              htmlFor="signup-terms"
              className="flex items-start gap-3 cursor-pointer pt-1"
              onClick={(event) => {
                const target = event.target as HTMLElement;
                if (target.closest('a')) return;
                if (target instanceof HTMLInputElement && target.type === 'checkbox') return;
                event.preventDefault();
                setAcceptedTerms((current) => !current);
              }}
            >
              <span className="relative mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                <input
                  id="signup-terms"
                  name="acceptedTerms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  aria-invalid={Boolean(errors.acceptedTerms)}
                  className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
                />
                <span
                  data-testid="signup-terms-box"
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded border transition-colors
                             peer-focus-visible:ring-2 peer-focus-visible:ring-[#00f0ff]/50
                             ${acceptedTerms ? 'border-[#00f0ff] bg-[#00f0ff]' : 'border-zinc-600 bg-black/60'}`}
                />
                {acceptedTerms && (
                  <Check
                    size={13}
                    strokeWidth={3}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-black"
                  />
                )}
              </span>
              <span className="text-xs text-zinc-400 leading-relaxed">
                Li e aceito os{' '}
                <a
                  href="/termos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-20 text-[#00f0ff] hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  Termos de Uso
                </a>{' '}
                e a{' '}
                <a
                  href="/privacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-20 text-[#00f0ff] hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  Política de Privacidade
                </a>
                .
              </span>
            </label>
            {errors.acceptedTerms && <p className="text-xs text-red-400">{errors.acceptedTerms}</p>}

            {errors.general && (
              <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3">
                <p className="text-xs text-red-300 leading-relaxed">{errors.general}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-[#00f0ff] hover:bg-[#00d4e6]
                         disabled:bg-zinc-700 disabled:text-zinc-400 text-black font-bold text-sm
                         rounded-xl py-3.5 transition-colors
                         shadow-[0_0_24px_rgba(0,240,255,0.25)] disabled:shadow-none"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" /> Criando conta...
                </>
              ) : (
                'Começar teste de 30 dias'
              )}
            </button>

            <p className="text-center text-[11px] text-zinc-500 leading-relaxed pt-1">
              Sem cartão · Produto completo · Cancele quando quiser
            </p>
          </form>

          <div className="mt-7 pt-5 border-t border-zinc-800 text-center">
            <p className="text-xs text-zinc-400">
              Já tem conta?{' '}
              <button
                type="button"
                onClick={onGoToLogin}
                className="text-[#00f0ff] font-semibold hover:underline"
              >
                Entrar
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
