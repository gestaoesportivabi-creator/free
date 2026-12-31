/**
 * Serviço de API para comunicação com Backend PostgreSQL
 * 
 * Interface mantida para compatibilidade com frontend existente
 * Backend retorna formato ApiResponse<T> padrão
 */

import { getApiUrl, API_RESOURCES } from '../config';
import { Player, MatchRecord, PhysicalAssessment, WeeklySchedule, StatTargets, Team, SubscriptionPlanName } from '../types';
import { ApiRequestError, TRIAL_EXPIRED_CODE, TRIAL_EXPIRED_STATUS } from '../utils/trialExpiredSave';
import { apiErrorMessage } from '../utils/apiErrorMessage';
import { classifyGetOneHttp, GetOneFailure, type GetOneBody } from '../utils/getOneOutcome';
import { userFacingError, userFacingHttpError } from '../utils/userFacingError';

/** Abaixo do maxDuration de 60s da Vercel, para o cliente desistir antes do corte. */
export const MATCH_SAVE_TIMEOUT_MS = 55_000;

// Tipos de resposta da API
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  code?: string;
}

function throwApiResponse(
  response: Response,
  parsed: { error?: string; message?: string; code?: string } | null,
  responseText: string
): never {
  const errorField = typeof parsed?.error === 'string' ? parsed.error : '';
  const codeField = typeof parsed?.code === 'string' ? parsed.code : '';
  if (
    response.status === TRIAL_EXPIRED_STATUS &&
    (errorField === TRIAL_EXPIRED_CODE || codeField === TRIAL_EXPIRED_CODE)
  ) {
    throw new ApiRequestError(
      response.status,
      TRIAL_EXPIRED_CODE,
      userFacingHttpError(response.status, parsed?.message || errorField, 'Seu período de teste terminou. A consulta continua disponível.')
    );
  }
  if (
    response.status === 403 &&
    (errorField === 'email_not_verified' || codeField === 'email_not_verified')
  ) {
    throw new ApiRequestError(
      response.status,
      'email_not_verified',
      userFacingHttpError(response.status, parsed?.message || errorField, 'Confirme seu e-mail para continuar.')
    );
  }
  if (response.status === 409 && codeField) {
    throw new ApiRequestError(
      response.status,
      codeField,
      userFacingHttpError(response.status, parsed?.message || errorField)
    );
  }
  throw new Error(
    userFacingHttpError(response.status, apiErrorMessage(parsed, responseText, response.status))
  );
}

/**
 * Função genérica para fazer requisições GET
 */
async function get<T>(resource: string, id?: string): Promise<T[]> {
  try {
    const path = id ? `${resource}/${encodeURIComponent(id)}` : resource;
    const url = `${getApiUrl()}/${path}`;
    const token = localStorage.getItem('token') || '';
    const isDev = import.meta.env.DEV;
    if (isDev) {
      console.log(`📡 GET ${resource}:`, url);
    }

    // Timeout 25s (matches e outros recursos podem demorar no primeiro request)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      signal: controller.signal,
      cache: 'no-store',
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (isDev) {
        const text = await response.text();
        console.error(`❌ GET ${resource}: ${response.status}`, text.slice(0, 200));
      }
      return [];
    }

    let result: ApiResponse<T[]>;
    try {
      const responseText = await response.text();
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        if (isDev) {
          console.error(`❌ Erro ao parsear JSON de ${resource}:`, parseError);
          console.error('Response text (500 chars):', responseText.substring(0, 500));
        }
        return [];
      }
    } catch (jsonError) {
      if (isDev) console.error(`❌ Erro ao ler response de ${resource}:`, jsonError);
      return [];
    }

    if (!result.success) {
      if (isDev) {
        console.error(`❌ API Error para ${resource}:`, result.error);
      }
      if (result.data && Array.isArray(result.data)) return result.data;
      return [];
    }

    const data = result.data || [];
    if (isDev && data.length === 0) {
      console.warn(`⚠️ GET ${resource} retornou array vazio.`);
    }
    return data;
  } catch (error: any) {
    if (import.meta.env.DEV) {
      if (error.name === 'AbortError') {
        console.warn(`⏱️ Timeout ao carregar ${resource} (25s).`);
      } else {
        console.error(`❌ Error fetching ${resource}:`, error);
      }
    }
    return [];
  }
}

/**
 * GET de um único recurso (data é objeto, não array)
 */
async function getOne<T>(resource: string, id: string): Promise<T | null> {
  const label = `${resource}/${id}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);
  let response: Response;
  try {
    const url = `${getApiUrl()}/${resource}/${encodeURIComponent(id)}`;
    const token = localStorage.getItem('token') || '';
    response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
      cache: 'no-store',
    });
  } catch (error: unknown) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    const reason = aborted
      ? `Tempo esgotado ao carregar ${label}.`
      : `Falha de rede ao carregar ${label}.`;
    console.error(reason, error);
    throw new GetOneFailure(reason);
  } finally {
    clearTimeout(timeoutId);
  }

  const responseText = await response.text();
  let body: GetOneBody<T> | null = null;
  let parseFailed = false;
  try {
    body = responseText ? (JSON.parse(responseText) as GetOneBody<T>) : null;
  } catch {
    parseFailed = true;
  }

  const decision = classifyGetOneHttp<T>({ status: response.status, parseFailed, body });
  if (decision.kind === 'not_found') {
    console.warn(`GET ${label} não encontrado (404).`);
    return null;
  }
  if (decision.kind === 'failure') {
    console.error(`GET ${label} falhou: ${decision.reason}`);
    throw new GetOneFailure(decision.reason);
  }
  return decision.data;
}

/**
 * Função genérica para fazer requisições POST
 * 
 * Usa Content-Type: text/plain para evitar requisições preflight OPTIONS
 * O Google Apps Script parseia o JSON do body automaticamente
 */
async function post<T>(resource: string, data: T): Promise<T | null> {
  try {
    const url = `${getApiUrl()}/${resource}`;
    
    // Adicionar timeout de 15 segundos (POST pode ser mais lento)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
      },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    const responseText = await response.text();
    let parsed: ApiResponse<T> | null = null;
    try {
      parsed = responseText ? JSON.parse(responseText) : null;
    } catch {
      // resposta não é JSON
    }

    if (!response.ok) {
      console.error('API Error:', response.status, parsed?.error || responseText);
      throwApiResponse(response, parsed, responseText);
    }

    if (parsed && !parsed.success) {
      const errMsg = parsed.error || 'Erro desconhecido';
      console.error('API Error:', errMsg);
      throw new Error(userFacingError(errMsg, 'Não foi possível concluir. Tente novamente.'));
    }

    return (parsed?.data ?? null) as T | null;
  } catch (error: any) {
    if (error instanceof ApiRequestError) throw error;
    if (error.name === 'AbortError') {
      console.error(`⏱️ Timeout ao fazer POST em ${resource} (15s)`);
      throw new Error('Tempo esgotado. Verifique sua conexão e tente novamente.');
    }
    if (error instanceof Error) throw new Error(userFacingError(error));
    console.error(`Error posting ${resource}:`, error);
    throw new Error('Erro ao comunicar com o servidor.');
  }
}

/**
 * Função genérica para fazer requisições PUT
 * 
 * SIMULA PUT via POST com parâmetro method=PUT
 * Usa Content-Type: text/plain para evitar preflight OPTIONS
 */
async function put<T>(resource: string, id: string, data: Partial<T>, timeoutMs = 15000): Promise<T | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${getApiUrl()}/${resource}/${encodeURIComponent(id)}`;

    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
      },
      body: JSON.stringify(data),
      signal: controller.signal,
    });

    // O prazo vale até o corpo acabar. Limpar aqui deixava Salvando preso
    // se os headers chegavam e o JSON da fita não.
    const responseText = await response.text();
    let parsed: ApiResponse<T> | null = null;
    try {
      parsed = responseText ? JSON.parse(responseText) : null;
    } catch {
      // resposta não é JSON
    }

    if (!response.ok) {
      console.error('API Error:', response.status, parsed?.error || responseText);
      throwApiResponse(response, parsed, responseText);
    }

    if (parsed && !parsed.success) {
      const errMsg = parsed.error || 'Erro desconhecido';
      console.error('API Error:', errMsg);
      throw new Error(userFacingError(errMsg, 'Não foi possível concluir. Tente novamente.'));
    }

    return (parsed?.data ?? null) as T | null;
  } catch (error: any) {
    if (error instanceof ApiRequestError) throw error;
    if (error.name === 'AbortError') {
      console.error(`⏱️ Timeout ao fazer PUT em ${resource} (${timeoutMs}ms)`);
      throw new Error('Tempo esgotado. Verifique sua conexão e tente novamente.');
    }
    if (error instanceof Error) throw new Error(userFacingError(error));
    console.error(`Error updating ${resource}:`, error);
    throw new Error('Erro ao comunicar com o servidor.');
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Função genérica para fazer requisições DELETE
 * 
 * SIMULA DELETE via GET com parâmetro method=DELETE
 * GET não requer preflight OPTIONS, então funciona perfeitamente
 */
async function del(resource: string, id: string): Promise<boolean> {
  try {
    const url = `${getApiUrl()}/${resource}/${encodeURIComponent(id)}`;
    
    // Adicionar timeout de 10 segundos
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    const result: ApiResponse<any> = await response.json();

    if (!result.success) {
      console.error('❌ API Error:', result.error);
      console.error('📋 Detalhes:', { resource, id, result });
      return false;
    }

    return true;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error(`⏱️ Timeout ao fazer DELETE em ${resource} (10s)`);
    } else {
      console.error(`❌ Error deleting ${resource}:`, error);
      if (error instanceof Error) {
        console.error('Erro detalhado:', error.message, error.stack);
      }
    }
    return false;
  }
}

/**
 * API específica para Players
 */
export const playersApi = {
  getAll: () => get<Player>(API_RESOURCES.players),
  getById: (id: string) => getOne<Player>(API_RESOURCES.players, id),
  create: (player: Player) => post<Player>(API_RESOURCES.players, player),
  update: (id: string, player: Partial<Player>) => put<Player>(API_RESOURCES.players, id, player),
  delete: (id: string) => del(API_RESOURCES.players, id),
};

/**
 * API específica para Matches
 */
export const matchesApi = {
  getAll: () => get<MatchRecord>(API_RESOURCES.matches),
  getById: (id: string) => getOne<MatchRecord>(API_RESOURCES.matches, id),
  create: (match: MatchRecord) => post<MatchRecord>(API_RESOURCES.matches, match),
  update: (id: string, match: Partial<MatchRecord>) =>
    put<MatchRecord>(API_RESOURCES.matches, id, match, MATCH_SAVE_TIMEOUT_MS),
  delete: (id: string) => del(API_RESOURCES.matches, id),
};

/**
 * API específica para Assessments
 */
export const assessmentsApi = {
  getAll: () => get<PhysicalAssessment>(API_RESOURCES.assessments),
  getById: (id: string) => get<PhysicalAssessment>(API_RESOURCES.assessments, id).then(arr => arr[0] || null),
  create: (assessment: PhysicalAssessment) => post<PhysicalAssessment>(API_RESOURCES.assessments, assessment),
  update: (id: string, assessment: Partial<PhysicalAssessment>) => put<PhysicalAssessment>(API_RESOURCES.assessments, id, assessment),
  delete: (id: string) => del(API_RESOURCES.assessments, id),
};

/**
 * API específica para Schedules
 */
export const schedulesApi = {
  getAll: () => get<WeeklySchedule>(API_RESOURCES.schedules),
  getById: (id: string) => get<WeeklySchedule>(API_RESOURCES.schedules, id).then(arr => arr[0] || null),
  create: (schedule: WeeklySchedule) => post<WeeklySchedule>(API_RESOURCES.schedules, schedule),
  update: (id: string, schedule: Partial<WeeklySchedule>) => put<WeeklySchedule>(API_RESOURCES.schedules, id, schedule),
  delete: (id: string) => del(API_RESOURCES.schedules, id),
};

/**
 * API específica para Competitions (array simples de strings)
 */
export const competitionsApi = {
  getAll: async (): Promise<string[]> => {
    const data = await get<{ name: string }>(API_RESOURCES.competitions);
    return data.map(item => item.name || '').filter(name => name);
  },
  create: async (name: string): Promise<boolean> => {
    const result = await post(API_RESOURCES.competitions, { name });
    return result !== null;
  },
};

/**
 * API específica para Stat Targets
 */
export const statTargetsApi = {
  getAll: () => get<StatTargets>(API_RESOURCES.statTargets),
  getById: (id: string) => get<StatTargets>(API_RESOURCES.statTargets, id).then(arr => arr[0] || null),
  update: (id: string, targets: Partial<StatTargets>) => put<StatTargets>(API_RESOURCES.statTargets, id, targets),
};

/**
 * API específica para Controle de Tempo Jogado
 */
export const timeControlsApi = {
  getAll: () => get<PlayerTimeControl>(API_RESOURCES.timeControls),
  getById: (id: string) => get<PlayerTimeControl>(API_RESOURCES.timeControls, id).then(arr => arr[0] || null),
  create: (timeControl: PlayerTimeControl) => post<PlayerTimeControl>(API_RESOURCES.timeControls, timeControl),
  update: (id: string, timeControl: Partial<PlayerTimeControl>) => put<PlayerTimeControl>(API_RESOURCES.timeControls, id, timeControl),
  delete: (id: string) => del(API_RESOURCES.timeControls, id),
  getByMatchId: async (matchId: string): Promise<PlayerTimeControl[]> => {
    try {
      const url = `${getApiUrl()}/${API_RESOURCES.timeControls}?matchId=${matchId}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });

      if (!response.ok) {
        console.error('Erro ao buscar time controls:', response.status);
        return [];
      }

      const result: ApiResponse<PlayerTimeControl[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Erro ao buscar time controls:', error);
      return [];
    }
  },
  saveForMatch: async (matchId: string, timeControls: PlayerTimeControl[]): Promise<PlayerTimeControl[]> => {
    try {
      const url = `${getApiUrl()}/${API_RESOURCES.timeControls}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
        },
        body: JSON.stringify({ matchId, timeControls }),
      });

      if (!response.ok) {
        console.error('Erro ao salvar time controls:', response.status);
        return [];
      }

      const result: ApiResponse<PlayerTimeControl[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Erro ao salvar time controls:', error);
      return [];
    }
  },
};

/**
 * API específica para Tabela de Campeonato
 */
export const championshipMatchesApi = {
  getAll: async () => {
    const result = await get<any>(API_RESOURCES.championshipMatches);
    return result;
  },
  getById: (id: string) => get<any>(API_RESOURCES.championshipMatches, id).then(arr => arr[0] || null),
  create: (match: any) => post<any>(API_RESOURCES.championshipMatches, match),
  update: (id: string, match: Partial<any>) => put<any>(API_RESOURCES.championshipMatches, id, match),
  delete: (id: string) => del(API_RESOURCES.championshipMatches, id),
};

/**
 * API específica para Teams
 */
export const teamsApi = {
  getAll: () => get<Team>(API_RESOURCES.teams),
  getById: (id: string) => get<Team>(API_RESOURCES.teams, id).then(arr => arr[0] || null),
  create: (team: Omit<Team, 'id' | 'createdAt'>) => post<Team>(API_RESOURCES.teams, team),
  update: (id: string, team: Partial<Team>) => put<Team>(API_RESOURCES.teams, id, team),
  delete: (id: string) => del(API_RESOURCES.teams, id),
};

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  role: string;
  roleDescription?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string | null;
  jogadorId?: string | null;
  telegramCoachChatId?: string | null;
  telegramChatId?: string | null;
  equipeCount?: number;
  hasAssistantTelegram?: boolean;
  hasAthleteTelegram?: boolean;
}

export interface AdminStats {
  totalUsers: number;
  maxUsers: number | null;
  remainingSlots: number | null;
  registrationsByDay: Record<string, number>;
}

export interface AdminUpdateUserPayload {
  email?: string;
  password?: string;
  roleName?: string;
  name?: string;
  isActive?: boolean;
  unlinkTelegramCoach?: boolean;
  unlinkTelegramAthlete?: boolean;
}

export interface AdminCreateUserPayload {
  name: string;
  email: string;
  password: string;
  roleName: string;
}

export const adminApi = {
  getUsers: (opts?: { includeInactive?: boolean; includeSelf?: boolean }) => {
    const params = new URLSearchParams();
    if (opts?.includeInactive) params.set('includeInactive', '1');
    if (opts?.includeSelf) params.set('includeSelf', '1');
    const qs = params.toString();
    return get<RegisteredUser>(`auth/admin/users${qs ? `?${qs}` : ''}`);
  },
  createUser: async (
    body: AdminCreateUserPayload
  ): Promise<{
    id: string;
    name: string;
    email: string;
    role: string;
    roleDescription?: string | null;
    createdAt: string;
  }> => {
    const url = `${getApiUrl()}/auth/admin/users`;
    const token = localStorage.getItem('token') || '';
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(userFacingHttpError(response.status, (result as { error?: string }).error));
    }
    if (!(result as { success?: boolean }).success || !(result as { data?: unknown }).data) {
      throw new Error((result as { error?: string }).error || 'Resposta inválida');
    }
    return (result as {
      data: {
        id: string;
        name: string;
        email: string;
        role: string;
        roleDescription?: string | null;
        createdAt: string;
      };
    }).data;
  },
  updateUser: async (
    userId: string,
    body: AdminUpdateUserPayload
  ): Promise<{ id: string; name: string; email: string; role: string; roleDescription?: string | null }> => {
    const url = `${getApiUrl()}/auth/admin/users/${encodeURIComponent(userId)}`;
    const token = localStorage.getItem('token') || '';
    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(userFacingHttpError(response.status, (result as { error?: string }).error));
    }
    if (!(result as { success?: boolean }).success || !(result as { data?: unknown }).data) {
      throw new Error((result as { error?: string }).error || 'Resposta inválida');
    }
    return (result as { data: { id: string; name: string; email: string; role: string; roleDescription?: string | null } }).data;
  },
  getStats: async (): Promise<AdminStats | null> => {
    try {
      const url = `${getApiUrl()}/auth/admin/stats`;
      const token = localStorage.getItem('token') || '';
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) return null;
      const result = await response.json();
      return result.success ? result.data : null;
    } catch {
      return null;
    }
  },
};

async function adminFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${getApiUrl()}/auth/admin/${path}`;
  const token = localStorage.getItem('token') || '';
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options?.headers || {}),
    },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(userFacingHttpError(response.status, (result as { error?: string }).error));
  }
  if (!(result as { success?: boolean }).success) {
    throw new Error((result as { error?: string }).error || 'Resposta inválida');
  }
  return (result as { data: T }).data;
}

export type PlatformOverview = {
  totalUsers: number;
  inactiveUsers: number;
  maxUsers: number | null;
  remainingSlots: number | null;
  usersByPlan: Record<string, number>;
  equipeCount: number;
  jogadorCount: number;
  telegramCoachLinked: number;
  athletePortalLinked: number;
  leadsLast30d: number;
  assistant: {
    callsLast24h: number;
    callsLast7d: number;
    webCallsLast24h: number;
    callsByDay: Record<string, number>;
  };
  webAssistantEnabled: boolean;
  registrationsByDay: Record<string, number>;
};

export type AssistantActivityRow = {
  id: string;
  source: 'web' | 'telegram';
  sessionKey: string;
  userId: string | null;
  userName: string | null;
  endpoint: string;
  method: string;
  question: string | null;
  statusCode: number | null;
  createdAt: string;
};

export type PlatformTenant = {
  userId: string;
  name: string;
  email: string;
  plan: string;
  tenantType: 'tecnico' | 'clube' | null;
  tenantLabel: string | null;
  equipeCount: number;
  jogadorCount: number;
  jogoCount: number;
  equipes: { id: string; nome: string; categoria: string | null; jogadores: number; jogos: number }[];
  telegramCoachChatId: string | null;
  telegramAthleteChatId: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

export const platformAdminApi = {
  getOverview: () => adminFetch<PlatformOverview>('overview'),
  getTenants: (limit = 100) => adminFetch<PlatformTenant[]>(`tenants?limit=${limit}`),
  getAssistantActivity: (opts?: { limit?: number; userId?: string; source?: string }) => {
    const params = new URLSearchParams();
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.userId) params.set('userId', opts.userId);
    if (opts?.source) params.set('source', opts.source);
    const qs = params.toString();
    return adminFetch<{
      activity: AssistantActivityRow[];
      coachesWithTelegram: { userId: string; name: string; email: string; plan: string; telegramCoachChatId: string | null }[];
      staffUsers: { userId: string; name: string; email: string; plan: string; telegramCoachChatId: string | null; webSessionKey: string }[];
    }>(`assistant/activity${qs ? `?${qs}` : ''}`);
  },
  getUserInsights: (userId: string) => adminFetch<Record<string, unknown>>(`users/${encodeURIComponent(userId)}/insights`),
  getUserDetail: (userId: string) => adminFetch<Record<string, unknown>>(`users/${encodeURIComponent(userId)}`),
  getSystemHealth: () => adminFetch<Record<string, unknown>>('system/health'),
};

/**
 * API específica para Wellness (PSE, PSR, Qualidade de Sono)
 */
export const wellnessApi = {
  // Buscar histórico de um tipo
  getAll: (type: 'pse-treino' | 'pse-jogo' | 'psr-treino' | 'psr-jogo' | 'qualidade-sono' | 'bem-estar-diario') => 
    get<any>(`wellness/${type}`),
  
  // Salvar em lote
  saveBulk: (type: 'pse-treino' | 'pse-jogo' | 'psr-treino' | 'psr-jogo' | 'qualidade-sono' | 'bem-estar-diario', items: any[]) => 
    post<any>(`wellness/${type}/bulk`, { items }),
};

/**
 * API específica para Championships (Campeonatos)
 */
export const championshipsApi = {
  getAll: () => get<any>('championships'),
  create: (championship: any) => post<any>('championships', championship),
  update: (id: string, championship: any) => put<any>('championships', id, championship),
  delete: (id: string) => del('championships', id),
};

export type MeWellnessType =
  | 'pse-treino'
  | 'pse-jogo'
  | 'psr-treino'
  | 'psr-jogo'
  | 'bem-estar-diario';

async function meFetch<T>(path: string, options?: RequestInit): Promise<T | null> {
  try {
    const url = `${getApiUrl()}/me/${path}`;
    const token = localStorage.getItem('token') || '';
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options?.headers || {}),
      },
    });
    const text = await response.text();
    let parsed: ApiResponse<T> | null = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      return null;
    }
    if (!response.ok || !parsed?.success) {
      throw new Error(userFacingHttpError(response.status, parsed?.error));
    }
    return (parsed.data ?? null) as T | null;
  } catch (e) {
    if (import.meta.env.DEV) console.error(`meApi ${path}:`, e);
    throw e;
  }
}

// ───────── Teste gratuito de 30 dias ─────────
// Ver docs/PLANO_MESTRE_TRIAL_30D.md

export type TrialStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired';

export interface SubscriptionSnapshot {
  plan: SubscriptionPlanName;
  status: TrialStatus;
  isTrialing: boolean;
  trialDaysRemaining: number | null;
  trialEndsAt: string | null;
  isExpired: boolean;
  emailVerificationOverdue: boolean;
  /** Ausente em backends antigos; sem chaves do Stripe vem tudo `false`. */
  billing?: {
    checkoutEnabled: boolean;
    portalEnabled: boolean;
    isAdminPro: boolean;
  };
}

async function billingRedirect(action: 'checkout' | 'portal'): Promise<string> {
  const token = localStorage.getItem('token') || '';
  const response = await fetch(`${getApiUrl()}/billing/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const parsed = await response.json().catch(() => null);
  if (!response.ok || !parsed?.success || !parsed?.data?.url) {
    throw new Error(parsed?.message || 'Não foi possível abrir o pagamento agora. Tente novamente em instantes.');
  }
  return parsed.data.url as string;
}

export const billingApi = {
  startCheckout: () => billingRedirect('checkout'),
  openPortal: () => billingRedirect('portal'),
};

export interface OnboardingStep {
  id: string;
  label: string;
  done: boolean;
  href?: string;
}

export interface OnboardingSnapshot {
  steps: OnboardingStep[];
  completed: number;
  total: number;
  isComplete: boolean;
  /** Ativação real: pelo menos um jogo não-demo registado. */
  isActivated: boolean;
  /** Confirmação é um requisito do teste, mas não uma etapa que bloqueia o primeiro uso. */
  emailVerified: boolean;
  playerCount: number;
  matchCount: number;
  hasDemoData: boolean;
}

export const accountApi = {
  getSubscription: () => meFetch<SubscriptionSnapshot>('subscription'),
  getOnboarding: () => meFetch<OnboardingSnapshot>('onboarding'),
  seedDemoData: () =>
    meFetch<{ players: number; matches: number }>('demo-data', { method: 'POST' }),
  clearDemoData: () =>
    meFetch<{ players: number; matches: number }>('demo-data', { method: 'DELETE' }),
};

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  teamName: string;
  acceptedTerms: boolean;
}

export const authApi = {
  register: async (payload: SignupPayload) => {
    const response = await fetch(`${getApiUrl()}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { ok: response.ok, body: await response.json() };
  },
  checkEmail: async (email: string): Promise<boolean> => {
    try {
      const response = await fetch(`${getApiUrl()}/auth/check-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      return result?.available !== false;
    } catch {
      // Falha de verificação não trava o formulário — o register revalida.
      return true;
    }
  },
  resendVerification: async (): Promise<boolean> => {
    try {
      const token = localStorage.getItem('token') || '';
      const response = await fetch(`${getApiUrl()}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      return result?.success === true;
    } catch {
      return false;
    }
  },
};

export const meApi = {
  getProfile: () => meFetch<Record<string, unknown>>('profile'),
  updateProfile: (body: { name?: string; photoUrl?: string; password?: string }) =>
    meFetch<{ ok: boolean }>('profile', { method: 'PUT', body: JSON.stringify(body) }),
  getScheduleContext: () =>
    meFetch<{ schedule: unknown; recentMatches: unknown[] }>('schedule-context'),
  getWellnessToday: () => meFetch<Record<string, unknown>>('wellness/today'),
  getWellness: (type: MeWellnessType) => meFetch<unknown[]>(`wellness/${type}`),
  saveWellness: (type: MeWellnessType, body: Record<string, unknown>) =>
    meFetch<unknown>(`wellness/${type}`, { method: 'POST', body: JSON.stringify(body) }),
};
