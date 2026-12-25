import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Player, Position, SportConfig, InjuryRecord, MaxLoad, LoadType } from '../types';
import { EXERCISES, EXERCISE_CATEGORIES } from '../constants';
import { Shirt, Save, Plus, FileText, Edit2, ShieldAlert, Activity, ArrowRightLeft, Calendar, Clock, Upload, AlertTriangle, X, Trash2, Dumbbell, Search, ChevronDown, ChevronRight, Ambulance, Pencil, Lock, Eye, EyeOff, ClipboardPaste } from 'lucide-react';
import { athleteRosterLabel } from '../utils/athleteRosterLabel';
import { INJURY_LOCATIONS_BY_TYPE } from '../utils/injuryLocations';
import { playersApi } from '../services/api';
import { RosterPaste } from './onboarding/RosterPaste';
import { runRosterSave, toRosterPlayer, type RosterLine } from '../utils/rosterParser';
import { LockedFeatureBlock } from './EmBreve';

/** Limite inferior da data de nascimento (somente validação local no formulário). */
const BIRTH_DATE_MIN_ISO = '1950-01-01';

function getBirthDateMaxIsoLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Idade em anos completos a partir de YYYY-MM-DD (cálculo local, sem persistir idade digitada). */
function calculateAgeFromBirthDateIso(isoDate: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, mo, d] = isoDate.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) return null;
  const birth = new Date(y, mo - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== mo - 1 || birth.getDate() !== d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  birth.setHours(0, 0, 0, 0);
  let ageYears = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) ageYears--;
  return ageYears >= 0 ? ageYears : null;
}

function isBirthDateInAllowedRangeLocal(isoDate: string): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const y = parseInt(isoDate.slice(0, 4), 10);
  const cy = new Date().getFullYear();
  return Number.isFinite(y) && y >= 1950 && y <= cy;
}

/** Lista de atletas: prioriza idade pela data de nascimento; senão usa idade salva (legado). */
type ProfileRequiredField =
    | 'name'
    | 'jerseyNumber'
    | 'birthDate'
    | 'height'
    | 'weight'
    | 'position'
    | 'dominantFoot';

/**
 * Mesmas regras para cadastro novo e edição (lápis): obrigatórios, data, peso/altura, camisa única.
 */
function validateCadastroFields(params: {
    name: string;
    jerseyNumber: string;
    height: string;
    weight: string;
    position: Position | '';
    dominantFoot: '' | 'Destro' | 'Canhoto' | 'Ambidestro';
    birthDate: string;
    configPositions: Position[];
    players: Player[];
    editMode: boolean;
    editPlayerId: string | null;
}):
    | { ok: true; ageToSave: number; weightParsed: number; jerseyNum: number }
    | {
          ok: false;
          nextErrors: Partial<Record<ProfileRequiredField, boolean>>;
          jerseyDuplicateMessage: string | null;
          duplicateAlertMessage: string | null;
      } {
    const {
        name,
        jerseyNumber,
        height,
        weight,
        position,
        dominantFoot,
        birthDate,
        configPositions,
        players,
        editMode,
        editPlayerId,
    } = params;

    const nameOk = name.trim().length > 0;
    const jerseyOk = jerseyNumber.trim().length > 0 && !Number.isNaN(parseInt(jerseyNumber, 10));
    const heightOk = height.trim().length > 0 && !Number.isNaN(parseInt(height, 10));
    const weightParsed = weight.trim() ? parseFloat(weight.replace(',', '.')) : NaN;
    const weightOk = weight.trim().length > 0 && Number.isFinite(weightParsed) && weightParsed > 0;
    const positionOk = position !== '' && configPositions.includes(position as Position);
    const dominantFootOk = dominantFoot !== '';
    const birthDateOk =
        !!birthDate &&
        isBirthDateInAllowedRangeLocal(birthDate) &&
        calculateAgeFromBirthDateIso(birthDate) !== null;

    const nextErrors: Partial<Record<ProfileRequiredField, boolean>> = {
        name: !nameOk,
        jerseyNumber: !jerseyOk,
        birthDate: !birthDateOk,
        height: !heightOk,
        weight: !weightOk,
        position: !positionOk,
        dominantFoot: !dominantFootOk,
    };

    if (!nameOk || !jerseyOk || !birthDateOk || !heightOk || !weightOk || !positionOk || !dominantFootOk) {
        return { ok: false, nextErrors, jerseyDuplicateMessage: null, duplicateAlertMessage: null };
    }

    const jerseyNum = parseInt(jerseyNumber, 10);
    const conflictingPlayer = players.find((p) => {
        if (Number(p.jerseyNumber) !== jerseyNum) return false;
        if (editMode && editPlayerId && String(p.id).trim() === String(editPlayerId).trim()) return false;
        return true;
    });

    if (conflictingPlayer) {
        const duplicateAlertMessage = `Este número de camisa (${jerseyNum}) já está em uso por ${conflictingPlayer.nickname?.trim() || conflictingPlayer.name}. Escolha outro número.`;
        return {
            ok: false,
            nextErrors: { ...nextErrors, jerseyNumber: true },
            jerseyDuplicateMessage: duplicateAlertMessage,
            duplicateAlertMessage,
        };
    }

    const ageToSave = calculateAgeFromBirthDateIso(birthDate)!;
    return { ok: true, ageToSave, weightParsed, jerseyNum };
}

function formatPlayerAgeDisplay(player: Player): string {
  if (player.birthDate) {
    const a = calculateAgeFromBirthDateIso(player.birthDate);
    if (a !== null) return `${a} anos`;
  }
  if (typeof player.age === 'number' && player.age >= 0) return `${player.age} anos`;
  return '—';
}

interface TeamManagementProps {
    players: Player[];
    onAddPlayer: (player: Player) => Promise<boolean>;
    /** Create sem alerta, usado pela colagem da planilha. Devolve o atleta salvo. */
    onImportPlayer: (player: Player) => Promise<Player>;
    onUpdatePlayer: (player: Player) => Promise<boolean>;
    onDeletePlayer?: (player: Player) => void;
    onClearDemoData?: () => Promise<void>;
    config: SportConfig;
    /** Plano Essencial: UI com cadeados / em breve */
    isFreePlan?: boolean;
}

export const TeamManagement: React.FC<TeamManagementProps> = ({
    players,
    onAddPlayer,
    onImportPlayer,
    onUpdatePlayer,
    onDeletePlayer,
    onClearDemoData,
    config,
    isFreePlan = false,
}) => {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isPasteOpen, setIsPasteOpen] = useState(false);
    const [pasteSession, setPasteSession] = useState(0);
    const [isPasting, setIsPasting] = useState(false);
    const [pasteSavedCount, setPasteSavedCount] = useState(0);
    const [pasteSaveTotal, setPasteSaveTotal] = useState(0);
    const [pasteError, setPasteError] = useState('');
    const [pasteLineError, setPasteLineError] = useState<{ lineNumber: number; message: string } | null>(null);
    const pasteSavedKeysRef = useRef<Set<string>>(new Set());
    const [editMode, setEditMode] = useState(false);
    const [editPlayerId, setEditPlayerId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'profile' | 'status' | 'medical' | 'maxLoad'>('profile');
    
    // Form State
    const [name, setName] = useState('');
    const [nickname, setNickname] = useState('');
    const [position, setPosition] = useState<Position | ''>('');
    const [jerseyNumber, setJerseyNumber] = useState('');
    const [dominantFoot, setDominantFoot] = useState<'Destro' | 'Canhoto' | 'Ambidestro' | ''>('');
    const [height, setHeight] = useState('');
    const [lastClub, setLastClub] = useState('');
    const [photoUrl, setPhotoUrl] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const [weight, setWeight] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedPositions, setExpandedPositions] = useState<Set<string>>(new Set());
    
    // Status (Edit Only)
    const [isTransferred, setIsTransferred] = useState(false);
    const [transferDate, setTransferDate] = useState('');

    // Medical (Edit Only)
    const [injuryHistory, setInjuryHistory] = useState<InjuryRecord[]>([]);
    
    // New Injury Form
    const [newInjuryType, setNewInjuryType] = useState('Muscular');
    const [newInjuryLocation, setNewInjuryLocation] = useState('Coxa Posterior');
    const [newInjurySide, setNewInjurySide] = useState<'Direito' | 'Esquerdo' | 'Bilateral' | 'N/A'>('Direito');
    const [newInjurySeverity, setNewInjurySeverity] = useState('Leve');
    const [newInjuryOrigin, setNewInjuryOrigin] = useState<'Treino' | 'Jogo' | 'Outros'>('Treino');
    const [newInjuryStart, setNewInjuryStart] = useState('');
    const [newInjuryReturnDate, setNewInjuryReturnDate] = useState(''); // Data retorno prevista
    const [newInjuryReturnDateActual, setNewInjuryReturnDateActual] = useState(''); // Data retorno real
    const [editingInjuryId, setEditingInjuryId] = useState<string | null>(null);
    const [editInjuryReturnDate, setEditInjuryReturnDate] = useState('');
    const [editInjuryReturnDateActual, setEditInjuryReturnDateActual] = useState('');

    // Max Load States
    const [maxLoads, setMaxLoads] = useState<MaxLoad[]>([]);
    const [isAddingMaxLoad, setIsAddingMaxLoad] = useState(false);
    const [editingMaxLoadId, setEditingMaxLoadId] = useState<string | null>(null);
    const [playerToDelete, setPlayerToDelete] = useState<Player | null>(null);
    const [newMaxLoadCategory, setNewMaxLoadCategory] = useState('');
    const [newMaxLoadExercise, setNewMaxLoadExercise] = useState('');
    const [newMaxLoadType, setNewMaxLoadType] = useState<'Kg' | 'Repetições'>('Kg');
    const [newMaxLoadValue, setNewMaxLoadValue] = useState('');

    /** Após tentar salvar: campos obrigatórios vazios/inválidos → asterisco vermelho + borda */
    const [profileFieldErrors, setProfileFieldErrors] = useState<Partial<Record<ProfileRequiredField, boolean>>>({});
    /** Nº de camisa já usado por outro atleta (lista atual) */
    const [jerseyDuplicateMessage, setJerseyDuplicateMessage] = useState<string | null>(null);

    const [createAccess, setCreateAccess] = useState(false);
    const [accessEmail, setAccessEmail] = useState('');
    const [accessPassword, setAccessPassword] = useState('');
    const [showAccessPassword, setShowAccessPassword] = useState(false);
    const [accessActive, setAccessActive] = useState(true);
    const [resetAccessPassword, setResetAccessPassword] = useState(false);
    const [hasAccess, setHasAccess] = useState(false);

    const displayAgeFromBirth = useMemo(
        () => (birthDate ? calculateAgeFromBirthDateIso(birthDate) : null),
        [birthDate]
    );

    const birthDateMaxIso = getBirthDateMaxIsoLocal();

    // Obter locais disponíveis baseado no tipo selecionado
    const getAvailableLocations = (type: string): string[] => {
        return INJURY_LOCATIONS_BY_TYPE[type] || INJURY_LOCATIONS_BY_TYPE.Outros;
    };

    const resetForm = () => {
        setName('');
        setNickname('');
        setPosition('');
        setJerseyNumber('');
        setDominantFoot('');
        setHeight('');
        setLastClub('');
        setPhotoUrl('');
        setIsTransferred(false);
        setTransferDate('');
        setInjuryHistory([]);
        setNewInjuryType('Muscular');
        setNewInjuryLocation('Coxa Posterior');
        setNewInjurySide('Direito');
        setNewInjurySeverity('Leve');
        setNewInjuryOrigin('Treino');
        setNewInjuryStart('');
        setNewInjuryReturnDate('');
        setNewInjuryReturnDateActual('');
        setBirthDate('');
        setWeight('');
        setMaxLoads([]);
        setIsAddingMaxLoad(false);
        setEditingMaxLoadId(null);
        setNewMaxLoadCategory('');
        setNewMaxLoadExercise('');
        setNewMaxLoadType('Kg');
        setNewMaxLoadValue('');
        setEditPlayerId(null);
        setEditMode(false);
        setActiveTab('profile');
        setProfileFieldErrors({});
        setJerseyDuplicateMessage(null);
        setCreateAccess(false);
        setAccessEmail('');
        setAccessPassword('');
        setShowAccessPassword(false);
        setAccessActive(true);
        setResetAccessPassword(false);
        setHasAccess(false);
    };


    const applyPlayerToForm = (p: Player) => {
        setName(p.name);
        setNickname(p.nickname || '');
        setPosition(p.position);
        setJerseyNumber(
            p.jerseyNumber != null && p.jerseyNumber !== '' ? String(p.jerseyNumber) : ''
        );
        setDominantFoot(p.dominantFoot || '');
        setHeight(p.height?.toString() || '');
        setLastClub(p.lastClub || '');
        setPhotoUrl(p.photoUrl || '');
        setIsTransferred(p.isTransferred || false);
        setTransferDate(p.transferDate || '');
        setInjuryHistory(p.injuryHistory || []);
        setBirthDate(p.birthDate || '');
        setWeight(p.weight != null ? String(p.weight) : '');
        setMaxLoads(p.maxLoads || []);
        const playerHasAccess = !!p.hasAccess;
        setHasAccess(playerHasAccess);
        setCreateAccess(playerHasAccess);
        setAccessEmail(p.accessEmail || '');
        setAccessPassword('');
        setAccessActive(p.accessActive !== false);
        setResetAccessPassword(false);
    };

    const handleEditClick = async (player: Player) => {
        setEditMode(true);
        setEditPlayerId(player.id);
        setActiveTab('profile');
        setProfileFieldErrors({});
        setJerseyDuplicateMessage(null);

        try {
            const full = await playersApi.getById(player.id);
            if (!full) {
                alert('Não foi possível carregar os dados do atleta no servidor. Tente novamente.');
                return;
            }
            applyPlayerToForm(full);
            setIsFormOpen(true);
        } catch {
            alert('Não foi possível carregar os dados do atleta no servidor. Tente novamente.');
        }
    };

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/tiff', 'image/svg+xml', 'image/x-icon'];
            if (!validTypes.includes(file.type) && !file.type.startsWith('image/')) {
                alert('Formato de imagem não suportado. Use: JPEG, PNG, GIF, WebP, BMP, TIFF ou SVG.');
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoUrl(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAddInjury = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (!newInjuryStart) {
            alert("Informe a data de início da lesão.");
            return;
        }

        if (!editPlayerId) {
            alert("Erro: ID do jogador não encontrado. Por favor, salve o jogador primeiro.");
            return;
        }

        let daysOut = 0;
        const start = new Date(newInjuryStart);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        // Dias de afastamento: usar apenas retorno REAL para fim da lesão (nunca previsto)
        const dataLiberacao = newInjuryReturnDateActual;
        if (dataLiberacao) {
            const end = new Date(dataLiberacao);
            end.setHours(0, 0, 0, 0);
            const diffTime = Math.abs(end.getTime() - start.getTime());
            daysOut = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        } else {
            start.setHours(0, 0, 0, 0);
            const diffTime = Math.abs(today.getTime() - start.getTime());
            daysOut = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }

        const newRecord: InjuryRecord = {
            id: Date.now().toString(),
            playerId: editPlayerId,
            date: newInjuryStart,
            startDate: newInjuryStart,
            // Retorno real = data da liberação; nunca gravar previsto em endDate/returnDateActual
            endDate: newInjuryReturnDateActual ? newInjuryReturnDateActual : undefined,
            returnDate: newInjuryReturnDate || undefined,
            returnDateActual: newInjuryReturnDateActual ? newInjuryReturnDateActual : undefined,
            type: newInjuryType as any,
            location: newInjuryLocation as any,
            side: newInjurySide,
            severity: newInjurySeverity as any,
            origin: newInjuryOrigin,
            daysOut: daysOut
        };

        setInjuryHistory([...injuryHistory, newRecord]);
        
        // Reset injury form
        setNewInjuryStart('');
        setNewInjuryReturnDate('');
        setNewInjuryReturnDateActual('');
        setNewInjuryType('Muscular');
        setNewInjuryLocation('Coxa Posterior');
        setNewInjurySide('Direito');
        setNewInjurySeverity('Leve');
        setNewInjuryOrigin('Treino');
    };

    const startEditInjury = (inj: InjuryRecord) => {
        setEditingInjuryId(inj.id);
        setEditInjuryReturnDate(inj.returnDate || '');
        setEditInjuryReturnDateActual(inj.returnDateActual || inj.endDate || '');
    };

    const cancelEditInjury = () => {
        setEditingInjuryId(null);
        setEditInjuryReturnDate('');
        setEditInjuryReturnDateActual('');
    };

    const saveEditInjury = async () => {
        if (!editingInjuryId || !editPlayerId) return;
        let daysOut = 0;
        const inj = injuryHistory.find(i => i.id === editingInjuryId);
        if (inj) {
            const startDate = new Date(inj.startDate || inj.date || '');
            startDate.setHours(0, 0, 0, 0);
            // Dias de afastamento: usar apenas retorno REAL (liberação), nunca previsto
            const dataLiberacao = editInjuryReturnDateActual;
            if (dataLiberacao) {
                const end = new Date(dataLiberacao);
                end.setHours(0, 0, 0, 0);
                daysOut = Math.ceil(Math.abs(end.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
            } else {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                daysOut = Math.ceil(Math.abs(today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
            }
        }
        const updatedInjuryHistory = injuryHistory.map(i => {
            if (i.id !== editingInjuryId) return i;
            // Retorno previsto e retorno real são campos distintos: nunca gravar previsto em returnDateActual ou endDate
            const retornoPrevisto = editInjuryReturnDate || undefined;
            const retornoReal = editInjuryReturnDateActual ? editInjuryReturnDateActual : undefined;
            return {
                ...i,
                returnDate: retornoPrevisto,
                returnDateActual: retornoReal,
                endDate: retornoReal !== undefined ? retornoReal : i.endDate,
                daysOut,
            };
        });
        setInjuryHistory(updatedInjuryHistory);
        setEditingInjuryId(null);
        setEditInjuryReturnDate('');
        setEditInjuryReturnDateActual('');
        const currentPlayer = players.find(p => p.id === editPlayerId);
        if (currentPlayer) {
            const playerToSave: Player = {
                ...currentPlayer,
                injuryHistory: updatedInjuryHistory,
            };
            const ok = await onUpdatePlayer(playerToSave);
            if (!ok) return;
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const validation = validateCadastroFields({
            name,
            jerseyNumber,
            height,
            weight,
            position,
            dominantFoot,
            birthDate,
            configPositions: config.positions,
            players,
            editMode,
            editPlayerId,
        });

        if (!validation.ok) {
            setProfileFieldErrors(validation.nextErrors);
            setJerseyDuplicateMessage(validation.jerseyDuplicateMessage);
            if (validation.duplicateAlertMessage) {
                alert(validation.duplicateAlertMessage);
            }
            setActiveTab('profile');
            return;
        }

        const { ageToSave, weightParsed } = validation;
        setProfileFieldErrors({});
        setJerseyDuplicateMessage(null);

        if (createAccess) {
            const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accessEmail.trim());
            if (!emailOk) {
                alert('Informe um email de acesso válido para o atleta.');
                setActiveTab('profile');
                return;
            }
            const needsPassword = !editMode || resetAccessPassword || (editMode && createAccess && !hasAccess);
            if (needsPassword && (!accessPassword || accessPassword.length < 8)) {
                alert('A senha de acesso deve ter no mínimo 8 caracteres.');
                setActiveTab('profile');
                return;
            }
        }
        
        // Recalculate days out for all injuries before saving
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const updatedInjuryHistory = injuryHistory.map(inj => {
            const start = new Date(inj.startDate || inj.date || '');
            start.setHours(0, 0, 0, 0);
            let daysOut = 0;
            
            // Priorizar: retorno real > retorno prevista > fim (alta)
            const endDate = inj.returnDateActual || inj.returnDate || inj.endDate;
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(0, 0, 0, 0);
                const diffTime = Math.abs(end.getTime() - start.getTime());
                daysOut = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            } else {
                // Active injury - calculate from start to today
                const diffTime = Math.abs(today.getTime() - start.getTime());
                daysOut = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }
            
            return { ...inj, daysOut };
        });
        
        const playerData: Player = {
            id: editMode && editPlayerId ? editPlayerId : `p${Date.now()}`,
            name,
            nickname: nickname || name.split(' ')[0],
            position: position as Position,
            jerseyNumber: parseInt(jerseyNumber) || 0,
            dominantFoot: dominantFoot as 'Destro' | 'Canhoto' | 'Ambidestro',
            age: ageToSave,
            height: parseInt(height) || 0,
            weight: weightParsed,
            lastClub: lastClub?.trim() ? lastClub.trim() : undefined,
            photoUrl: photoUrl?.trim() ? photoUrl.trim() : undefined,
            isTransferred: isTransferred,
            transferDate: isTransferred ? transferDate : undefined,
            injuryHistory: updatedInjuryHistory,
            birthDate: birthDate || undefined,
            maxLoads: maxLoads.length > 0 ? maxLoads : undefined,
            createAccess,
            accessEmail: createAccess || hasAccess ? accessEmail.trim() : undefined,
            accessPassword:
                createAccess && accessPassword && (resetAccessPassword || !editMode || !hasAccess)
                    ? accessPassword
                    : undefined,
            accessActive: createAccess || hasAccess ? accessActive : undefined,
            revokeAccess:
                editMode && hasAccess && !createAccess
                    ? true
                    : (createAccess || hasAccess)
                      ? !accessActive
                      : undefined,
        };

        const ok = editMode
            ? await onUpdatePlayer(playerData)
            : await onAddPlayer(playerData);
        if (!ok) return;

        setIsFormOpen(false);
        resetForm();
    };

    const POSITION_COLORS: Record<string, { bg: string; border: string; hover: string }> = {
        'Goleiro': { bg: 'bg-amber-500', border: 'border-amber-600', hover: 'hover:bg-amber-400' },
        'Fixo': { bg: 'bg-blue-500', border: 'border-blue-600', hover: 'hover:bg-blue-400' },
        'Ala': { bg: 'bg-emerald-500', border: 'border-emerald-600', hover: 'hover:bg-emerald-400' },
        'Pivô': { bg: 'bg-zinc-500', border: 'border-zinc-600', hover: 'hover:bg-zinc-400' },
        'Outros': { bg: 'bg-zinc-500', border: 'border-zinc-600', hover: 'hover:bg-zinc-400' },
    };
    const getPositionStyle = (pos: string) => POSITION_COLORS[pos] || POSITION_COLORS['Outros'];

    const squadJerseyNumbers = useMemo(
        () => players
            .filter((player) => !player.isTransferred && typeof player.jerseyNumber === 'number' && Number.isFinite(player.jerseyNumber))
            .map((player) => player.jerseyNumber),
        [players],
    );

    const handlePasteSave = (lines: RosterLine[]) => {
        const items = lines.map((line) => ({
            ...toRosterPlayer(line),
            number: line.number,
            lineNumber: line.lineNumber,
        }));
        if (items.length === 0) return;

        setIsPasting(true);
        setPasteError('');
        setPasteLineError(null);
        setPasteSaveTotal(items.length);

        void runRosterSave({
            items,
            savedKeys: pasteSavedKeysRef.current,
            onProgress: (saved, total) => {
                setPasteSavedCount(saved);
                setPasteSaveTotal(total);
            },
            create: async (item) => {
                await onImportPlayer(item as Player);
            },
        }).then((result) => {
            setIsPasting(false);
            if (result.ok) {
                setPasteSession((session) => session + 1);
                setIsPasteOpen(false);
                setPasteError('');
                setPasteLineError(null);
                return;
            }
            if (result.failedLineNumber != null) {
                setPasteLineError({ lineNumber: result.failedLineNumber, message: result.cause });
            }
            setPasteError(`${result.message} ${result.cause}`);
        });
    };

    const filteredPlayers = useMemo(() => {
        if (!searchQuery.trim()) return players;
        const q = searchQuery.trim().toLowerCase();
        return players.filter(p => 
            (p.name || '').toLowerCase().includes(q) || (p.nickname || '').toLowerCase().includes(q)
        );
    }, [players, searchQuery]);

    const playersByPosition = useMemo(() => {
        const grouped: Record<string, Player[]> = {};
        filteredPlayers.forEach(player => {
            const raw = (player.position || '').trim();
            const pos = config.positions.find(p => p.toLowerCase() === raw.toLowerCase()) || raw || 'Outros';
            if (!grouped[pos]) grouped[pos] = [];
            grouped[pos].push(player);
        });
        const orderedPositions = config.positions.filter(pos => grouped[pos]?.length > 0);
        const remainingPositions = Object.keys(grouped).filter(pos => !orderedPositions.includes(pos as Position));
        return { orderedPositions, remainingPositions, grouped };
    }, [filteredPlayers, config.positions]);

    // Abrir automaticamente a primeira posição que tiver atletas para o card aparecer ao carregar a aba
    const orderedKey = playersByPosition.orderedPositions.join(',');
    useEffect(() => {
        if (playersByPosition.orderedPositions.length > 0) {
            setExpandedPositions(prev => (prev.size === 0 ? new Set([playersByPosition.orderedPositions[0]]) : prev));
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só expandir quando a lista de posições com atletas mudar (ex.: primeiro carregamento)
    }, [orderedKey]);

    const togglePositionExpanded = (pos: string) => {
        setExpandedPositions(prev => {
            const next = new Set<string>();
            // Se já está expandida, fecha. Senão, abre só ela
            if (!prev.has(pos)) {
                next.add(pos);
            }
            return next;
        });
    };

    
    const PlayerCard = ({ player }: { player: Player }) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Lesões ativas = sem retorno real/alta
        // Lesão ativa = sem data de retorno real/liberacao preenchida (ícone ambulância)
        const activeInjuries = player.injuryHistory?.filter(inj => !inj.returnDateActual && !inj.endDate) || [];
        // Recuperadas: com retorno real ou endDate
        const recoveredInjuries = player.injuryHistory?.filter(inj => !!(inj.returnDateActual || inj.endDate)) || [];
        let activeDaysOut = 0;
        let withinDeadline = true; // dentro do prazo (retorno previsto não passou)
        
        if (activeInjuries.length > 0) {
            const activeInjury = activeInjuries[0];
            const startDate = new Date(activeInjury.startDate || activeInjury.date || '');
            startDate.setHours(0, 0, 0, 0);
            const diffTime = Math.abs(today.getTime() - startDate.getTime());
            activeDaysOut = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (activeInjury.returnDate) {
                const returnDate = new Date(activeInjury.returnDate);
                returnDate.setHours(0, 0, 0, 0);
                withinDeadline = today <= returnDate;
            }
        }
        
        // Contar recuperadas dentro do prazo vs fora do prazo (retorno real <= retorno previsto = dentro)
        let recoveredWithin = 0;
        let recoveredOutside = 0;
        recoveredInjuries.forEach((inj) => {
            const actual = inj.returnDateActual || inj.endDate || '';
            const expected = inj.returnDate || '';
            if (!actual) return;
            const actualDate = new Date(actual);
            if (expected) {
                const expectedDate = new Date(expected);
                if (actualDate <= expectedDate) recoveredWithin++;
                else recoveredOutside++;
            } else {
                recoveredWithin++;
            }
        });
        
        const totalDaysOut = player.injuryHistory ? player.injuryHistory.reduce((acc, curr) => acc + (curr.daysOut || 0), 0) : 0;
        return (
            <div className={`bg-black rounded-3xl overflow-hidden border transition-all shadow-lg hover:shadow-[0_0_20px_rgba(0,0,0,0.5)] group ${player.isTransferred ? 'border-red-900/50 opacity-70' : 'border-zinc-800 hover:border-zinc-600'}`}>
                {/* Card Header/Image */}
                <div className="h-48 relative bg-zinc-900">
                     {player.photoUrl && player.photoUrl.trim() !== '' ? (
                         <img 
                             src={player.photoUrl} 
                             alt={player.name} 
                             className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                             onError={(e) => {
                                 (e.target as HTMLImageElement).style.display = 'none';
                             }}
                         />
                     ) : (
                         <div className="w-full h-full flex items-center justify-center text-zinc-700">
                             <span className="text-4xl font-black">#{player.jerseyNumber}</span>
                         </div>
                     )}
                     <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                     
                     <div className="absolute top-4 left-4 flex items-center gap-2">
                         {activeInjuries.length > 0 && (
                             <div className="bg-red-600 p-1.5 rounded-lg shadow-lg" title="Lesão ativa">
                                 <Ambulance size={18} className="text-white" />
                             </div>
                         )}
                         {player.isTransferred && (
                             <div className="bg-red-600 px-3 py-1 rounded-lg shadow-lg">
                                 <span className="text-xs font-black text-white uppercase tracking-widest">Transferido</span>
                             </div>
                         )}
                     </div>
                     
                     <div className="absolute top-4 right-4 flex items-center gap-2">
                         {player.position === 'Goleiro' && (
                             <span className="bg-amber-500/90 text-black text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md">Goleiro</span>
                         )}
                         <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">
                             <span className="text-2xl font-black text-white italic">#{player.jerseyNumber}</span>
                         </div>
                     </div>

                     {/* Edit e Excluir */}
                     <div className="absolute bottom-4 right-4 flex items-center gap-2 z-10">
                         {onDeletePlayer && (
                             <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPlayerToDelete(player);
                                }}
                                className="bg-red-500/90 hover:bg-red-500 text-white p-2 rounded-full opacity-90 hover:opacity-100 transition-opacity hover:scale-110 cursor-pointer shadow-lg"
                                title="Excluir Atleta"
                             >
                                 <Trash2 size={16} />
                             </button>
                         )}
                         <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleEditClick(player);
                            }}
                            className="bg-white text-black p-2 rounded-full opacity-80 hover:opacity-100 transition-opacity hover:scale-110 cursor-pointer shadow-lg"
                            title="Editar Atleta"
                         >
                             <Edit2 size={16} />
                         </button>
                     </div>
                     
                     <div className="absolute bottom-4 left-4 right-24 min-w-0">
                         <h3 className="text-base font-black text-white uppercase italic tracking-tight drop-shadow-lg break-words leading-tight sm:text-lg" title={athleteRosterLabel(player).title}>{athleteRosterLabel(player).label}</h3>
                         <p className={`font-bold text-xs uppercase tracking-widest ${player.position === 'Goleiro' ? 'text-amber-400' : 'text-[#10b981]'}`}>{player.position || '—'}</p>
                     </div>
                </div>

                {/* Card Details */}
                <div className="p-5 space-y-3">
                    <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase">Idade</span>
                        <span className="text-white font-bold text-sm">{formatPlayerAgeDisplay(player)}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase">Pé Dominante</span>
                        <span className="text-white font-bold text-sm">{player.dominantFoot || '—'}</span>
                    </div>
                     <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase">Último Clube</span>
                        <span className="text-zinc-300 font-bold text-xs truncate max-w-[150px]">{player.lastClub}</span>
                    </div>
                    
                    {/* Injury Status Preview */}
                    <div className="flex flex-col gap-1 pt-1">
                        {player.injuryHistory && player.injuryHistory.length > 0 ? (
                            <div>
                                <div className="flex items-center gap-2">
                                    <Activity size={14} className="text-orange-500" />
                                    <span className="text-[10px] text-orange-500 font-bold uppercase">{player.injuryHistory.length} Lesões Reg.</span>
                                </div>
                                <div className="flex items-center gap-2 border-t border-zinc-900 pt-1 mt-1">
                                    <Clock size={14} className="text-red-500" />
                                    <span className="text-[10px] text-red-500 font-bold uppercase">{totalDaysOut} Dias Afastado (Total)</span>
                                </div>
                                {activeInjuries.length > 0 && (
                                    <div className="flex items-center gap-2 border-t border-zinc-900 pt-1 mt-1">
                                        <AlertTriangle size={14} className={withinDeadline ? 'text-green-500' : 'text-red-500'} />
                                        <span className={`text-[10px] font-bold uppercase ${withinDeadline ? 'text-green-400' : 'text-red-400'}`}>
                                            {activeDaysOut} dias {withinDeadline ? '— Dentro do prazo' : '— Fora do prazo'}
                                        </span>
                                    </div>
                                )}
                                {player.injuryHistory.length > 1 && recoveredInjuries.length > 0 && (
                                    <div className="flex items-center gap-2 border-t border-zinc-900 pt-1 mt-1 text-[10px] text-zinc-400">
                                        <span className="font-bold uppercase">
                                            {recoveredWithin} recuperada{recoveredWithin !== 1 ? 's' : ''} dentro do prazo
                                            {recoveredOutside > 0 && ` · ${recoveredOutside} fora do prazo`}
                                        </span>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Activity size={14} className="text-green-500" />
                                <span className="text-[10px] text-green-500 font-bold uppercase">Histórico Limpo</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
        {/* Modal de confirmação de exclusão */}
        {playerToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setPlayerToDelete(null)}>
                <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
                    <p className="text-white font-medium mb-6">
                        Deseja mesmo excluir esse atleta? <strong>{playerToDelete.nickname || playerToDelete.name}</strong> será removido do elenco. Esta ação não pode ser desfeita.
                    </p>
                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setPlayerToDelete(null)}
                            className="px-4 py-2 rounded-lg border border-zinc-600 bg-zinc-800 text-white font-medium hover:bg-zinc-700 transition-colors"
                        >
                            Não
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (editPlayerId === playerToDelete.id) {
                                    setEditMode(false);
                                    setEditPlayerId(null);
                                    resetForm();
                                }
                                onDeletePlayer?.(playerToDelete);
                                setPlayerToDelete(null);
                            }}
                            className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-500 transition-colors"
                        >
                            Sim
                        </button>
                    </div>
                </div>
            </div>
        )}

        <div className="space-y-6 animate-fade-in pb-12">
            
            {/* Header */}
            <div className="bg-black p-6 rounded-3xl border border-zinc-800 shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h2 className="text-2xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
                        <Shirt className="text-[#10b981]" /> Elenco
                    </h2>
                    <p className="text-zinc-500 text-xs font-bold mt-1">Cadastro, edição e status dos atletas.</p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center md:w-auto">
                    <div className="relative w-full sm:flex-1 md:flex-initial md:min-w-[220px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Buscar atleta por nome..."
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-white text-sm placeholder-zinc-500 outline-none focus:border-[#10b981]"
                        />
                    </div>
                    {onClearDemoData && players.length > 0 && (
                        <button
                            type="button"
                            onClick={async () => {
                                if (!confirm('Excluir TODOS os atletas (dados de demonstração)? Essa ação não pode ser desfeita.')) return;
                                await onClearDemoData();
                            }}
                            className="flex items-center gap-2 bg-red-600/80 hover:bg-red-600 text-white px-4 py-2 font-bold uppercase text-xs rounded-xl transition-colors border border-red-500/50"
                        >
                            <Trash2 size={14} /> Limpar dados de demonstração
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            setIsPasteOpen((open) => !open);
                            setIsFormOpen(false);
                            setPasteError('');
                        }}
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-3 font-bold uppercase text-xs rounded-xl transition-colors border border-zinc-700 sm:w-auto"
                    >
                        <ClipboardPaste size={16} className="text-[#10b981]" />
                        {isPasteOpen ? 'Fechar colagem' : 'Colar lista da planilha'}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (!isFormOpen) {
                                resetForm();
                                setEditMode(false);
                                setEditPlayerId(null);
                                setActiveTab('profile');
                            } else {
                                resetForm();
                            }
                            setIsPasteOpen(false);
                            setIsFormOpen(!isFormOpen);
                        }}
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#10b981] hover:bg-[#34d399] text-white px-6 py-3 font-bold uppercase text-xs rounded-xl transition-colors shadow-[0_0_15px_rgba(16,185,129,0.4)] sm:w-auto"
                    >
                        {isFormOpen ? 'Cancelar' : <><Plus size={16} /> Novo atleta</>}
                    </button>
                </div>
            </div>

            {isPasteOpen && (
                <div className="bg-zinc-950 p-6 sm:p-8 rounded-3xl border border-zinc-800">
                    <h3 className="text-white font-bold uppercase tracking-wider flex items-center gap-2 mb-4">
                        <ClipboardPaste size={18} className="text-[#10b981]" />
                        Colar lista da planilha
                    </h3>
                    <RosterPaste
                        key={pasteSession}
                        onParsed={handlePasteSave}
                        disabled={isPasting}
                        existingNumbers={squadJerseyNumbers}
                        serverErrors={
                            pasteLineError ? { [pasteLineError.lineNumber]: pasteLineError.message } : undefined
                        }
                        onDraftChange={() => setPasteLineError(null)}
                    />
                    {isPasting && pasteSaveTotal > 0 && (
                        <p className="mt-3 text-xs text-zinc-400">Salvando {pasteSavedCount} de {pasteSaveTotal} atletas…</p>
                    )}
                    {pasteError && (
                        <div role="alert" className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
                            <p className="text-xs text-amber-200 leading-relaxed">{pasteError}</p>
                        </div>
                    )}
                </div>
            )}

            {/* Registration/Edit Form */}
            {isFormOpen && (
                <div className="bg-zinc-950 p-4 sm:p-8 rounded-3xl border border-zinc-800 animate-slide-down">
                    <div className="flex flex-col md:flex-row justify-between border-b border-zinc-900 pb-4 mb-6 gap-4">
                        <h3 className="text-white font-bold uppercase tracking-wider flex items-center gap-2">
                            {editMode ? <Edit2 size={18} className="text-orange-500" /> : <FileText size={18} className="text-[#10b981]" />} 
                            {editMode ? 'Editar Atleta' : 'Ficha de Cadastro'}
                        </h3>
                        
                        {editMode && (
                            <div className="flex gap-2">
                                <button onClick={() => setActiveTab('profile')} className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${activeTab === 'profile' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Perfil</button>
                                <button onClick={() => setActiveTab('status')} className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${activeTab === 'status' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Status</button>
                                <button onClick={() => setActiveTab('medical')} className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${activeTab === 'medical' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Médico</button>
                                <button onClick={() => setActiveTab('maxLoad')} className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${activeTab === 'maxLoad' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Carga Máxima</button>
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} noValidate className="space-y-6">
                        
                        {/* TAB: PROFILE — novo atleta sempre visível; edição (lápis) segue as mesmas regras ao salvar */}
                        {(!editMode || activeTab === 'profile') && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
                                <div className="col-span-1 md:col-span-2">
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Nome Completo
                                        {profileFieldErrors.name && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={e => {
                                            setName(e.target.value);
                                            setProfileFieldErrors((p) => ({ ...p, name: false }));
                                        }}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.name ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                        placeholder="Ex: João da Silva"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Apelido</label>
                                    <input type="text" value={nickname} onChange={e => setNickname(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white outline-none focus:border-[#10b981]" placeholder="Ex: Joãozinho" />
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Posição
                                        {profileFieldErrors.position && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <select
                                        value={position}
                                        onChange={e => {
                                            const v = e.target.value as Position | '';
                                            setPosition(v);
                                            setProfileFieldErrors((p) => ({ ...p, position: false }));
                                        }}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.position ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                    >
                                        <option value="">Selecione a posição</option>
                                        {config.positions.map((pos) => (
                                            <option key={pos} value={pos}>
                                                {pos}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Nº Camisa
                                        {profileFieldErrors.jerseyNumber && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <input
                                        type="number"
                                        value={jerseyNumber}
                                        onChange={e => {
                                            setJerseyNumber(e.target.value);
                                            setJerseyDuplicateMessage(null);
                                            setProfileFieldErrors((p) => ({ ...p, jerseyNumber: false }));
                                        }}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.jerseyNumber ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                        placeholder="10"
                                    />
                                    {jerseyDuplicateMessage && (
                                        <p className="text-[10px] text-red-400 mt-1 font-medium">{jerseyDuplicateMessage}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Pé Dominante
                                        {profileFieldErrors.dominantFoot && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <select
                                        value={dominantFoot}
                                        onChange={e => {
                                            const v = e.target.value as 'Destro' | 'Canhoto' | 'Ambidestro' | '';
                                            setDominantFoot(v);
                                            setProfileFieldErrors((p) => ({ ...p, dominantFoot: false }));
                                        }}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.dominantFoot ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                    >
                                        <option value="">Selecione o pé dominante</option>
                                        <option value="Destro">Destro</option>
                                        <option value="Canhoto">Canhoto</option>
                                        <option value="Ambidestro">Ambidestro</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Data de Nascimento
                                        {profileFieldErrors.birthDate && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <input
                                        type="date"
                                        lang="pt-BR"
                                        value={birthDate}
                                        onChange={(e) => {
                                            setBirthDate(e.target.value);
                                            setProfileFieldErrors((p) => ({ ...p, birthDate: false }));
                                        }}
                                        min={BIRTH_DATE_MIN_ISO}
                                        max={birthDateMaxIso}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.birthDate ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                    />
                                    <p className="text-[10px] text-zinc-600 mt-1">
                                        {birthDate
                                            ? `Exibição: ${new Date(`${birthDate}T12:00:00`).toLocaleDateString('pt-BR')}`
                                            : 'Formato dd/mm/aaaa (pt-BR). Entre 1950 e o ano atual.'}
                                    </p>
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Idade</label>
                                    <div className="w-full bg-zinc-900/80 border border-zinc-800 rounded-xl p-3 text-zinc-300 outline-none">
                                        {displayAgeFromBirth !== null ? (
                                            <span className="text-white font-bold">{displayAgeFromBirth} anos</span>
                                        ) : (
                                            <span className="text-zinc-500">Preencha a data de nascimento</span>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-zinc-600 mt-1">Calculada automaticamente pela data de nascimento.</p>
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Altura (cm)
                                        {profileFieldErrors.height && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <input
                                        type="number"
                                        value={height}
                                        onChange={e => {
                                            setHeight(e.target.value);
                                            setProfileFieldErrors((p) => ({ ...p, height: false }));
                                        }}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.height ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                        placeholder="175"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1 flex items-center gap-0.5 flex-wrap">
                                        Peso (kg)
                                        {profileFieldErrors.weight && <span className="text-red-500 font-black" title="Campo obrigatório" aria-hidden>*</span>}
                                    </label>
                                    <input
                                        type="text"
                                        value={weight}
                                        onChange={e => {
                                            setWeight(e.target.value.replace(/[^\d,.]/g, ''));
                                            setProfileFieldErrors((p) => ({ ...p, weight: false }));
                                        }}
                                        className={`w-full bg-black border rounded-xl p-3 text-white outline-none focus:border-[#10b981] ${profileFieldErrors.weight ? 'border-red-500 ring-1 ring-red-500/30' : 'border-zinc-800'}`}
                                        placeholder="75"
                                    />
                                </div>

                                <div className="col-span-1 md:col-span-2">
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Último Clube <span className="text-zinc-600 font-normal normal-case">(opcional)</span></label>
                                    <input type="text" value={lastClub} onChange={e => setLastClub(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white outline-none focus:border-[#10b981]" placeholder="Clube Anterior" />
                                </div>

                                <div className="col-span-1 md:col-span-2">
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Foto (Upload) <span className="text-zinc-600 font-normal normal-case">(opcional)</span></label>
                                    <div className="relative">
                                        <input 
                                            type="file" 
                                            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp,image/tiff,image/svg+xml,image/x-icon"
                                            onChange={handlePhotoUpload}
                                            className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white outline-none focus:border-[#10b981] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-zinc-800 file:text-white hover:file:bg-zinc-700"
                                        />
                                        {photoUrl && photoUrl.trim() !== '' && (
                                            <div className="mt-2 w-16 h-16 rounded-lg overflow-hidden border border-zinc-700">
                                                <img 
                                                    src={photoUrl} 
                                                    alt="Preview" 
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="col-span-1 md:col-span-2 border-t border-zinc-800 pt-4 mt-2">
                                    <label className="flex items-center gap-2 cursor-pointer mb-2">
                                        <input
                                            type="checkbox"
                                            checked={createAccess}
                                            onChange={(e) => setCreateAccess(e.target.checked)}
                                            className="w-5 h-5 accent-[#10b981]"
                                        />
                                        <span className="text-white text-sm font-bold">Permitir login do atleta no app</span>
                                    </label>

                                    {editMode && hasAccess && (
                                        <p className="text-xs mb-4">
                                            {accessActive ? (
                                                <span className="text-emerald-400 font-bold">Conta ativa no servidor</span>
                                            ) : (
                                                <span className="text-amber-400 font-bold">Conta desativada — o atleta não consegue entrar</span>
                                            )}
                                        </p>
                                    )}

                                    {(createAccess || (editMode && hasAccess)) && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">
                                                    Email de acesso
                                                </label>
                                                <input
                                                    type="email"
                                                    value={accessEmail}
                                                    onChange={(e) => setAccessEmail(e.target.value)}
                                                    readOnly={editMode && hasAccess && !createAccess}
                                                    className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white outline-none focus:border-[#10b981] disabled:opacity-70"
                                                    placeholder="atleta@email.com"
                                                    autoComplete="off"
                                                />
                                            </div>
                                            {(createAccess || !editMode) && (
                                                <div>
                                                    <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">
                                                        {editMode && hasAccess
                                                            ? 'Nova senha (use Redefinir senha)'
                                                            : editMode
                                                              ? 'Senha de acesso'
                                                              : 'Senha inicial'}
                                                    </label>
                                                    <div className="relative">
                                                        <input
                                                            type={showAccessPassword ? 'text' : 'password'}
                                                            value={accessPassword}
                                                            onChange={(e) => setAccessPassword(e.target.value)}
                                                            className="w-full bg-black border border-zinc-800 rounded-xl p-3 pr-12 text-white outline-none focus:border-[#10b981]"
                                                            placeholder="Mínimo 8 caracteres"
                                                            autoComplete="new-password"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowAccessPassword((v) => !v)}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                                                            aria-label={showAccessPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                                        >
                                                            {showAccessPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            {editMode && hasAccess && createAccess && (
                                                <>
                                                    <div className="flex items-center gap-2 md:col-span-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={accessActive}
                                                            onChange={(e) => setAccessActive(e.target.checked)}
                                                            className="w-5 h-5 accent-[#10b981]"
                                                            id="access-active"
                                                        />
                                                        <label htmlFor="access-active" className="text-white text-sm">
                                                            Acesso ativo (desmarque para bloquear o login do atleta)
                                                        </label>
                                                    </div>
                                                    <div className="flex items-center md:col-span-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setResetAccessPassword(true);
                                                                setAccessPassword('');
                                                            }}
                                                            className="text-xs font-bold uppercase text-[#10b981] hover:text-[#34d399]"
                                                        >
                                                            Redefinir senha
                                                        </button>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB: STATUS (Transfer) */}
                        {activeTab === 'status' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                                <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
                                    <div className="flex items-center gap-4 mb-4">
                                        <ArrowRightLeft size={24} className="text-zinc-400" />
                                        <h4 className="text-white font-bold uppercase">Transferência</h4>
                                    </div>
                                    <div className="flex items-center gap-4 mb-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="checkbox" checked={isTransferred} onChange={e => setIsTransferred(e.target.checked)} className="w-5 h-5 accent-[#10b981]" />
                                            <span className="text-white text-sm font-bold">Transferido (Saiu do Clube)</span>
                                        </label>
                                    </div>
                                    {isTransferred && (
                                        <div className="space-y-4">
                                            <div>
                                                <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Data da Transferência</label>
                                                <input type="date" value={transferDate} onChange={e => setTransferDate(e.target.value)} className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB: MEDICAL (Injury History) - bloqueada na versão free */}
                        {activeTab === 'medical' && (
                            isFreePlan ? (
                                <LockedFeatureBlock featureName="Histórico médico" />
                            ) : (
                            <div className="space-y-6 animate-fade-in">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Tipo</label>
                                        <select 
                                            value={newInjuryType} 
                                            onChange={e => {
                                                setNewInjuryType(e.target.value);
                                                const availableLocations = getAvailableLocations(e.target.value);
                                                if (availableLocations.length > 0) {
                                                    setNewInjuryLocation(availableLocations[0]);
                                                }
                                            }} 
                                            className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs"
                                        >
                                            <option value="Muscular">Muscular</option>
                                            <option value="Trauma">Trauma</option>
                                            <option value="Articular">Articular</option>
                                            <option value="Outros">Outros</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Local</label>
                                        <select 
                                            value={newInjuryLocation} 
                                            onChange={e => setNewInjuryLocation(e.target.value)} 
                                            className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs"
                                        >
                                            {getAvailableLocations(newInjuryType).map(loc => (
                                                <option key={loc} value={loc}>{loc}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Lado do Corpo</label>
                                        <select value={newInjurySide} onChange={e => setNewInjurySide(e.target.value as 'Direito' | 'Esquerdo' | 'Bilateral' | 'N/A')} className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs">
                                            <option value="Direito">Direito</option>
                                            <option value="Esquerdo">Esquerdo</option>
                                            <option value="Bilateral">Bilateral</option>
                                            <option value="N/A">N/A</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Origem</label>
                                        <select value={newInjuryOrigin} onChange={e => setNewInjuryOrigin(e.target.value as 'Treino' | 'Jogo' | 'Outros')} className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs">
                                            <option value="Treino">Treino</option>
                                            <option value="Jogo">Jogo</option>
                                            <option value="Outros">Outros</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1" title="Data em que a lesão ocorreu">Data da lesão</label>
                                        <input type="date" value={newInjuryStart} onChange={e => setNewInjuryStart(e.target.value)} className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1" title="Data limite para retornar as atividades dentro do prazo">Retorno previsto</label>
                                        <input type="date" value={newInjuryReturnDate} onChange={e => setNewInjuryReturnDate(e.target.value)} className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs" aria-describedby="help-retorno-previsto" />
                                        <span id="help-retorno-previsto" className="text-[9px] text-zinc-500 block mt-0.5">Data limite para retorno dentro do prazo</span>
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1" title="Data da liberação para volta das atividades">Retorno real</label>
                                        <input type="date" value={newInjuryReturnDateActual} onChange={e => setNewInjuryReturnDateActual(e.target.value)} className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs" aria-describedby="help-retorno-real" />
                                        <span id="help-retorno-real" className="text-[9px] text-zinc-500 block mt-0.5">Data da liberação para volta</span>
                                    </div>
                                    <div className="md:col-span-2 lg:col-span-4">
                                        <button 
                                            type="button"
                                            onClick={handleAddInjury} 
                                            className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2 rounded-lg text-xs flex items-center justify-center gap-1 border border-zinc-600 transition-all cursor-pointer"
                                        >
                                            <Plus size={14} /> Adicionar Lesão
                                        </button>
                                    </div>
                                </div>

                                {/* History List */}
                                {injuryHistory.length > 0 && (
                                    <div className="bg-black border border-zinc-900 rounded-2xl overflow-x-auto">
                                        <table className="w-full min-w-[520px] text-left">
                                            <thead className="bg-zinc-900 text-[10px] text-zinc-500 uppercase">
                                                <tr>
                                                    <th className="p-3" title="Data em que a lesão ocorreu">Data da lesão</th>
                                                    <th className="p-3" title="Data limite para retornar as atividades dentro do prazo">Retorno previsto</th>
                                                    <th className="p-3" title="Data da liberação para volta das atividades">Retorno real</th>
                                                    <th className="p-3 w-20 text-center">Editar</th>
                                                </tr>
                                            </thead>
                                            <tbody className="text-xs text-zinc-300 divide-y divide-zinc-900">
                                                {injuryHistory.map((inj) => (
                                                    <tr key={inj.id || `inj-${inj.date}-${inj.type}`}>
                                                        <td className="p-3">{new Date(inj.startDate || inj.date || '').toLocaleDateString('pt-BR')}</td>
                                                        {editingInjuryId === inj.id ? (
                                                            <>
                                                                <td className="p-2">
                                                                    <input type="date" value={editInjuryReturnDate} onChange={e => setEditInjuryReturnDate(e.target.value)} className="w-full bg-black border border-zinc-600 rounded p-1.5 text-white text-xs" />
                                                                </td>
                                                                <td className="p-2">
                                                                    <input type="date" value={editInjuryReturnDateActual} onChange={e => setEditInjuryReturnDateActual(e.target.value)} className="w-full bg-black border border-zinc-600 rounded p-1.5 text-white text-xs" />
                                                                </td>
                                                                <td className="p-2 text-center">
                                                                    <button type="button" onClick={saveEditInjury} className="text-[#10b981] hover:text-[#34d399] mr-1" title="Salvar">Salvar</button>
                                                                    <button type="button" onClick={cancelEditInjury} className="text-zinc-500 hover:text-white" title="Cancelar">Cancelar</button>
                                                                </td>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <td className="p-3">{inj.returnDate ? new Date(inj.returnDate).toLocaleDateString('pt-BR') : '-'}</td>
                                                                <td className="p-3">{(inj.returnDateActual || inj.endDate) ? new Date(inj.returnDateActual || inj.endDate || '').toLocaleDateString('pt-BR') : '-'}</td>
                                                                <td className="p-3 text-center">
                                                                    <button type="button" onClick={() => startEditInjury(inj)} className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors" title="Editar data de retorno">
                                                                        <Pencil size={14} />
                                                                    </button>
                                                                </td>
                                                            </>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                            )
                        )}

                        {/* TAB: MAX LOAD - bloqueada na versão free */}
                        {activeTab === 'maxLoad' && (
                            isFreePlan ? (
                                <LockedFeatureBlock featureName="Carga máxima" />
                            ) : (
                            <div className="space-y-6 animate-fade-in">
                                {/* Botão Adicionar Exercício */}
                                {!isAddingMaxLoad && !editingMaxLoadId && (
                                    <div className="flex justify-start">
                                        <button
                                            onClick={() => setIsAddingMaxLoad(true)}
                                            className="flex items-center gap-2 bg-[#10b981] hover:bg-[#34d399] text-white px-6 py-3 font-bold uppercase text-xs rounded-xl transition-colors shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                                        >
                                            <Plus size={16} /> Adicionar Exercício
                                        </button>
                                    </div>
                                )}

                                {/* Formulário de Adicionar/Editar Carga Máxima */}
                                {(isAddingMaxLoad || editingMaxLoadId) && (
                                    <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
                                        <div className="flex items-center justify-between mb-4">
                                            <h4 className="text-white font-bold uppercase tracking-wider flex items-center gap-2">
                                                <Dumbbell size={18} className="text-[#10b981]" />
                                                {editingMaxLoadId ? 'Editar Carga Máxima' : 'Nova Carga Máxima'}
                                            </h4>
                                            <button
                                                onClick={() => {
                                                    setIsAddingMaxLoad(false);
                                                    setEditingMaxLoadId(null);
                                                    setNewMaxLoadCategory('');
                                                    setNewMaxLoadExercise('');
                                                    setNewMaxLoadType('Kg');
                                                    setNewMaxLoadValue('');
                                                }}
                                                className="text-zinc-500 hover:text-white transition-colors"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <div>
                                                <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Categoria</label>
                                                <select
                                                    value={newMaxLoadCategory}
                                                    onChange={(e) => {
                                                        setNewMaxLoadCategory(e.target.value);
                                                        setNewMaxLoadExercise(''); // Reset exercício ao mudar categoria
                                                    }}
                                                    className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs"
                                                >
                                                    <option value="">Selecione...</option>
                                                    {EXERCISE_CATEGORIES.map(cat => (
                                                        <option key={cat} value={cat}>{cat}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            
                                            <div>
                                                <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Exercício</label>
                                                <select
                                                    value={newMaxLoadExercise}
                                                    onChange={(e) => {
                                                        const exerciseId = e.target.value;
                                                        const exercise = EXERCISES.find(ex => ex.id === exerciseId);
                                                        if (exercise) {
                                                            setNewMaxLoadExercise(exerciseId);
                                                            setNewMaxLoadType(exercise.defaultLoadType);
                                                        }
                                                    }}
                                                    disabled={!newMaxLoadCategory}
                                                    className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    <option value="">Selecione...</option>
                                                    {newMaxLoadCategory && EXERCISES
                                                        .filter(ex => ex.category === newMaxLoadCategory)
                                                        .sort((a, b) => a.name.localeCompare(b.name))
                                                        .map(ex => (
                                                            <option key={ex.id} value={ex.id}>{ex.name}</option>
                                                        ))}
                                                </select>
                                            </div>
                                            
                                            <div>
                                                <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Tipo de Carga</label>
                                                <select
                                                    value={newMaxLoadType}
                                                    onChange={(e) => setNewMaxLoadType(e.target.value as LoadType)}
                                                    className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs"
                                                >
                                                    <option value="Kg">Kg</option>
                                                    <option value="Repetições">Repetições</option>
                                                </select>
                                            </div>
                                            
                                            <div>
                                                <label className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Valor</label>
                                                <input
                                                    type="number"
                                                    value={newMaxLoadValue}
                                                    onChange={(e) => setNewMaxLoadValue(e.target.value)}
                                                    placeholder={newMaxLoadType === 'Kg' ? 'Ex: 100' : 'Ex: 12'}
                                                    className="w-full bg-black border border-zinc-700 rounded-lg p-2 text-white text-xs"
                                                    min="0"
                                                    step={newMaxLoadType === 'Kg' ? '0.5' : '1'}
                                                />
                                            </div>
                                        </div>
                                        
                                        <div className="flex gap-2 mt-4">
                                            <button
                                                onClick={() => {
                                                    if (!newMaxLoadCategory || !newMaxLoadExercise || !newMaxLoadValue) {
                                                        alert('Preencha todos os campos');
                                                        return;
                                                    }
                                                    
                                                    const exercise = EXERCISES.find(ex => ex.id === newMaxLoadExercise);
                                                    if (!exercise) return;
                                                    
                                                    const value = parseFloat(newMaxLoadValue);
                                                    if (isNaN(value) || value <= 0) {
                                                        alert('Valor inválido');
                                                        return;
                                                    }
                                                    
                                                    if (editingMaxLoadId) {
                                                        // Editar carga existente
                                                        setMaxLoads(prev => prev.map(load => 
                                                            load.id === editingMaxLoadId
                                                                ? {
                                                                    ...load,
                                                                    exerciseId: newMaxLoadExercise,
                                                                    exerciseName: exercise.name,
                                                                    category: newMaxLoadCategory,
                                                                    loadType: newMaxLoadType,
                                                                    value: value,
                                                                    date: new Date().toISOString().split('T')[0]
                                                                }
                                                                : load
                                                        ));
                                                        setEditingMaxLoadId(null);
                                                    } else {
                                                        // Adicionar nova carga
                                                        const newLoad: MaxLoad = {
                                                            id: `ml${Date.now()}`,
                                                            exerciseId: newMaxLoadExercise,
                                                            exerciseName: exercise.name,
                                                            category: newMaxLoadCategory,
                                                            loadType: newMaxLoadType,
                                                            value: value,
                                                            date: new Date().toISOString().split('T')[0]
                                                        };
                                                        setMaxLoads([...maxLoads, newLoad]);
                                                    }
                                                    
                                                    // Reset form
                                                    setIsAddingMaxLoad(false);
                                                    setNewMaxLoadCategory('');
                                                    setNewMaxLoadExercise('');
                                                    setNewMaxLoadType('Kg');
                                                    setNewMaxLoadValue('');
                                                }}
                                                className="flex-1 bg-[#10b981] hover:bg-[#34d399] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase transition-colors"
                                            >
                                                {editingMaxLoadId ? 'Salvar Alterações' : 'Adicionar'}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setIsAddingMaxLoad(false);
                                                    setEditingMaxLoadId(null);
                                                    setNewMaxLoadCategory('');
                                                    setNewMaxLoadExercise('');
                                                    setNewMaxLoadType('Kg');
                                                    setNewMaxLoadValue('');
                                                }}
                                                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold uppercase transition-colors"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Lista de Cargas Máximas */}
                                {maxLoads.length > 0 && (
                                    <div className="bg-black border border-zinc-900 rounded-2xl overflow-x-auto">
                                        <table className="w-full min-w-[560px] text-left">
                                            <thead className="bg-zinc-900 text-[10px] text-zinc-500 uppercase">
                                                <tr>
                                                    <th className="p-3">Categoria</th>
                                                    <th className="p-3">Exercício</th>
                                                    <th className="p-3">Tipo</th>
                                                    <th className="p-3">Valor</th>
                                                    <th className="p-3">Data</th>
                                                    <th className="p-3 text-right">Ações</th>
                                                </tr>
                                            </thead>
                                            <tbody className="text-xs text-zinc-300 divide-y divide-zinc-900">
                                                {maxLoads.map((load) => {
                                                    const exercise = EXERCISES.find(ex => ex.id === load.exerciseId);
                                                    return (
                                                        <tr key={load.id}>
                                                            <td className="p-3">{load.category}</td>
                                                            <td className="p-3 font-bold">{load.exerciseName}</td>
                                                            <td className="p-3">{load.loadType}</td>
                                                            <td className="p-3 font-bold text-[#10b981]">
                                                                {load.value} {load.loadType === 'Kg' ? 'kg' : 'rep'}
                                                            </td>
                                                            <td className="p-3 text-zinc-500">
                                                                {load.date ? new Date(load.date).toLocaleDateString('pt-BR') : '-'}
                                                            </td>
                                                            <td className="p-3 text-right">
                                                                <div className="flex justify-end gap-2">
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditingMaxLoadId(load.id);
                                                                            setIsAddingMaxLoad(false);
                                                                            setNewMaxLoadCategory(load.category);
                                                                            setNewMaxLoadExercise(load.exerciseId);
                                                                            setNewMaxLoadType(load.loadType);
                                                                            setNewMaxLoadValue(load.value.toString());
                                                                        }}
                                                                        className="text-blue-400 hover:text-blue-300 transition-colors"
                                                                        title="Editar"
                                                                    >
                                                                        <Edit2 size={14} />
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            if (confirm('Tem certeza que deseja remover esta carga máxima?')) {
                                                                                setMaxLoads(prev => prev.filter(l => l.id !== load.id));
                                                                            }
                                                                        }}
                                                                        className="text-red-400 hover:text-red-300 transition-colors"
                                                                        title="Remover"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {maxLoads.length === 0 && !isAddingMaxLoad && !editingMaxLoadId && (
                                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-12 text-center">
                                        <Dumbbell size={48} className="text-zinc-700 mx-auto mb-4" />
                                        <p className="text-zinc-500 font-bold uppercase text-sm mb-2">Nenhuma carga máxima registrada</p>
                                        <p className="text-zinc-600 text-xs mb-6">Adicione exercícios para registrar as cargas máximas do atleta</p>
                                    </div>
                                )}
                            </div>
                            )
                        )}

                        <div className="col-span-1 md:col-span-4 flex justify-end mt-4 pt-4 border-t border-zinc-900">
                            <button type="submit" className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-xl font-bold uppercase tracking-wide flex items-center gap-2 transition-colors">
                                <Save size={18} /> {editMode ? 'Salvar Alterações' : 'Salvar Atleta'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Botões de Posição */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {config.positions.map(pos => {
                    const style = getPositionStyle(pos);
                    const list = playersByPosition.grouped[pos] || [];
                    const isExpanded = expandedPositions.has(pos);
                    return (
                        <button
                            key={pos}
                            type="button"
                            onClick={() => togglePositionExpanded(pos)}
                            className={`rounded-2xl border-2 ${style.bg} ${style.border} ${style.hover} ${isExpanded ? 'ring-2 ring-white/50' : ''} transition-all px-5 py-3 flex items-center justify-between shadow-lg`}
                        >
                            <span className="font-black text-white uppercase tracking-tighter flex items-center gap-2">
                                <Shirt size={20} />
                                {pos}
                                <span className="text-sm text-white font-normal normal-case">({list.length})</span>
                            </span>
                            {isExpanded ? <ChevronDown size={20} className="text-white" /> : <ChevronRight size={20} className="text-zinc-400" />}
                        </button>
                    );
                })}
            </div>

            {/* Área de Cards dos Jogadores - Tela Inteira */}
            {Array.from(expandedPositions).map(pos => {
                const list = playersByPosition.grouped[pos] || [];
                const style = getPositionStyle(pos);
                return (
                    <div key={`expanded-${pos}`} className="animate-fade-in">
                        <div className={`bg-zinc-950 rounded-3xl border-2 ${style.border} p-6`}>
                            <div className="mb-6">
                                <h3 className="font-black text-white uppercase tracking-tighter flex items-center gap-3 text-2xl">
                                    <Shirt size={28} className="text-[#10b981]" />
                                    {pos}
                                    <span className="text-lg text-white font-normal normal-case">({list.length} atletas)</span>
                                </h3>
                            </div>
                            
                            {list.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                    {list.filter(p => p && p.id).map(player => (
                                        <PlayerCard key={player.id} player={player} />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <Shirt size={64} className="text-zinc-700 mx-auto mb-4" />
                                    <p className="text-zinc-500 text-lg font-bold uppercase mb-2">{searchQuery.trim() ? `Nenhum atleta encontrado em ${pos}` : `Nenhum atleta cadastrado em ${pos}`}</p>
                                    <p className="text-zinc-600 text-sm">{searchQuery.trim() ? 'Tente outro nome ou limpe a busca.' : 'Use o botão "Novo atleta" no topo da página para cadastrar.'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
        </>
    );
};