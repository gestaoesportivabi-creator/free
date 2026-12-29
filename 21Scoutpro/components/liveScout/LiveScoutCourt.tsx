import React, { useId, useState } from 'react';
import {
  COURT_UNITS_PER_METER,
  COURT_VIEWBOX,
  COURT_ZONE_ANCHORS,
  COURT_ZONE_PATHS,
  SHOT_ORIGIN_ZONES,
  coachZoneFromDrawn,
  drawnZoneFromCoach,
  shotOriginZoneById,
  shotZoneHeatMax,
  type ShotOriginZone,
  type ShotZoneHeat,
} from '../../utils/shotCourtZones';

type LiveScoutCourtProps = {
  counts?: ShotZoneHeat;
  selectedZone?: ShotOriginZone | null;
  onSelectZone?: (zone: ShotOriginZone) => void;
  onClearZone?: () => void;
  /** Cronômetro no círculo central. Os botões do relógio ficam dentro deste bloco. */
  children?: React.ReactNode;
  className?: string;
  /** Intervalo e 2º tempo: nosso gol em cima, gol adversário embaixo. */
  sidesInverted?: boolean;
  /** Atalhos depois de tocar a região, sem sair do fluxo. */
  zoneActions?: React.ReactNode;
  /** Celular: a quadra inteira preenche a face, para os dois gols caberem na tela. */
  fillFace?: boolean;
  /** Desktop e tablet: quadra deitada, gols à esquerda e à direita. */
  landscape?: boolean;
};

/** Retrato `-18 -26 236 452` girado 90° horário em volta do centro (100, 200). */
const LANDSCAPE_VIEWBOX = '-126 82 452 236';

function zoneFill(ours: number, conceded: number, max: number, selected: boolean, hovered: boolean): string {
  if (selected) return 'rgba(0, 240, 255, 0.48)';
  if (hovered && ours <= 0 && conceded <= 0) return 'rgba(255,255,255,0.14)';
  const alpha = (count: number) => (count <= 0 || max <= 0 ? 0 : 0.22 + 0.5 * (count / max));
  if (ours > 0 && conceded > 0) {
    const cyan = alpha(ours);
    const rose = alpha(conceded);
    return `rgba(${Math.round(0 * cyan + 251 * rose)}, ${Math.round(240 * cyan + 113 * rose)}, ${Math.round(255 * cyan + 133 * rose)}, ${Math.max(cyan, rose).toFixed(3)})`;
  }
  if (ours > 0) return `rgba(0, 240, 255, ${alpha(ours).toFixed(3)})`;
  if (conceded > 0) return `rgba(251, 113, 133, ${alpha(conceded).toFixed(3)})`;
  return 'transparent';
}

function Mark({ cx, cy }: { cx: number; cy: number }) {
  return <circle cx={cx} cy={cy} r={4.2} fill="#f7f4ea" stroke="#0b4f26" strokeWidth={1.4} />;
}

export function LiveScoutCourt({
  counts,
  selectedZone = null,
  onSelectZone,
  onClearZone,
  children,
  className = '',
  sidesInverted = false,
  zoneActions,
  fillFace = false,
  landscape = false,
}: LiveScoutCourtProps) {
  const [hover, setHover] = useState<ShotOriginZone | null>(null);
  const sheenId = useId().replace(/:/g, '');
  const interactive = Boolean(onSelectZone);
  const max = counts ? shotZoneHeatMax(counts) : 0;
  const selected = selectedZone ? SHOT_ORIGIN_ZONES.find((zone) => zone.id === selectedZone) : undefined;
  const prompt = selected ? selected.label : 'Toque a região';
  const logicalZone = (drawn: ShotOriginZone): ShotOriginZone => coachZoneFromDrawn(drawn, sidesInverted);
  const topGoal = sidesInverted ? 'NOSSO GOL' : 'GOL ADVERSÁRIO';
  const bottomGoal = sidesInverted ? 'GOL ADVERSÁRIO' : 'NOSSO GOL';
  const leftGoal = sidesInverted ? 'GOL ADVERSÁRIO' : 'NOSSO GOL';
  const rightGoal = sidesInverted ? 'NOSSO GOL' : 'GOL ADVERSÁRIO';

  return (
    <div
      data-testid="live-scout-court"
      data-sides-inverted={sidesInverted ? 'true' : 'false'}
      className={`flex overflow-hidden ${landscape ? 'h-full min-h-0 w-full flex-row items-center justify-center' : 'flex-col'} ${fillFace ? 'h-full min-h-0 flex-1' : 'max-lg:min-h-min lg:min-h-0'} ${className}`}
    >
      {landscape ? (
        <p
          data-testid="court-goal-left"
          className="flex w-5 shrink-0 items-center justify-center text-[10px] font-bold uppercase tracking-wide text-[#f7f4ea] [writing-mode:vertical-rl] rotate-180"
        >
          {leftGoal}
        </p>
      ) : null}
      <div className={`flex min-h-0 min-w-0 flex-col ${landscape ? 'h-full items-center justify-center' : 'flex-1'}`}>
      {interactive && !fillFace && !landscape ? (
      <div className="flex min-h-6 shrink-0 flex-col items-center justify-center gap-1 px-1">
        <div className="flex h-6 items-center justify-center gap-2">
        <p
          data-testid="shot-zone-prompt"
          className={`max-w-full text-center text-[12px] font-bold uppercase leading-tight tracking-[0.04em] ${
            selected ? 'text-white' : 'text-emerald-100/70'
          }`}
        >
          {hover && !selected ? shotOriginZoneById(hover).label : prompt}
        </p>
        {selected && onClearZone ? (
          <button
            type="button"
            data-testid="shot-zone-clear"
            onClick={onClearZone}
            className="shrink-0 rounded-full border border-white/30 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-100"
          >
          Limpar
        </button>
        ) : null}
        </div>
        {selected && zoneActions ? (
          <div data-testid="zone-quick-actions" className="flex w-full items-center justify-center gap-1">
            {zoneActions}
          </div>
        ) : null}
      </div>
      ) : null}
      <div className={`relative overflow-hidden ${landscape ? 'aspect-[452/236] h-full max-h-full w-auto max-w-full' : 'w-full'} ${fillFace ? 'min-h-0 flex-1' : landscape ? '' : 'max-lg:aspect-[236/452] max-lg:flex-none lg:min-h-0 lg:flex-1'}`} data-testid="live-scout-court-face">
        {fillFace ? (
          <p
            data-testid="court-goal-top"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-[#04140c]/80 py-0.5 text-center text-[11px] font-bold uppercase leading-none tracking-wide text-[#f7f4ea]"
          >
            {topGoal}
          </p>
        ) : null}
        <svg
          viewBox={landscape ? LANDSCAPE_VIEWBOX : COURT_VIEWBOX}
          preserveAspectRatio={fillFace ? 'none' : 'xMidYMid meet'}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label="Quadra de futsal"
        >
          <g transform={landscape ? 'rotate(90 100 200)' : undefined}>
          <rect x={-18} y={-26} width={236} height={452} fill="#04140c" />
          <rect data-testid="court-playing-surface" x={0} y={0} width={200} height={400} fill="#0f7a3a" />
          <rect x={0} y={0} width={200} height={400} fill={`url(#${sheenId})`} />

          {SHOT_ORIGIN_ZONES.map((zone) => {
            const logical = logicalZone(zone.id);
            const ours = counts?.[logical].ours ?? 0;
            const conceded = counts?.[logical].conceded ?? 0;
            const isSelected = selectedZone === logical;
            const label = `${shotOriginZoneById(logical).label}. Nossos chutes: ${ours}. Chutes sofridos: ${conceded}.`;
            const common = {
              'data-testid': `shot-zone-${logical}`,
              fill: zoneFill(ours, conceded, max, isSelected, hover === logical),
              stroke: isSelected ? '#ffffff' : 'transparent',
              strokeWidth: isSelected ? 2.4 : 0,
              vectorEffect: 'non-scaling-stroke' as const,
              'aria-label': label,
            };
            if (zone.id === 'CENTRO') {
              return interactive ? (
                <circle
                  key={zone.id}
                  {...common}
                  cx={100}
                  cy={200}
                  r={30}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setHover(logical)}
                  onMouseLeave={() => setHover((current) => (current === logical ? null : current))}
                  onClick={() => onSelectZone?.(logical)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectZone?.(logical);
                    }
                  }}
                />
              ) : (
                <circle key={zone.id} {...common} cx={100} cy={200} r={30} />
              );
            }
            return interactive ? (
              <path
                key={zone.id}
                {...common}
                d={COURT_ZONE_PATHS[zone.id]}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setHover(logical)}
                onMouseLeave={() => setHover((current) => (current === logical ? null : current))}
                onClick={() => onSelectZone?.(logical)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectZone?.(logical);
                  }
                }}
              />
            ) : (
              <path key={zone.id} {...common} d={COURT_ZONE_PATHS[zone.id]} />
            );
          })}

          <g fill="none" stroke="#f7f4ea" strokeWidth={1.7} strokeLinejoin="miter" pointerEvents="none">
            <rect x={0.9} y={0.9} width={198.2} height={398.2} />
            <line x1={0} y1={200} x2={200} y2={200} />
            <circle cx={100} cy={200} r={3 * COURT_UNITS_PER_METER} />
            <path d="M 25 0 A 60 60 0 0 0 85 60 L 115 60 A 60 60 0 0 0 175 0" />
            <path d="M 25 400 A 60 60 0 0 1 85 340 L 115 340 A 60 60 0 0 1 175 400" />
            <path d="M 85 0 V -11 H 115 V 0" strokeWidth={2.2} />
            <path d="M 85 400 V 411 H 115 V 400" strokeWidth={2.2} />
          </g>
          <g pointerEvents="none">
            <Mark cx={100} cy={200} />
            <Mark cx={100} cy={60} />
            <Mark cx={100} cy={100} />
            <Mark cx={100} cy={300} />
            <Mark cx={100} cy={340} />
          </g>
          {fillFace || landscape ? null : (
          <g
            pointerEvents="none"
            fill="#f7f4ea"
            fontSize={9}
            fontWeight={700}
            letterSpacing={1.1}
            textAnchor="middle"
            data-testid="court-goal-labels"
          >
            <text x={100} y={-16} data-testid="court-goal-top">
              {topGoal}
            </text>
            <text x={100} y={423} data-testid="court-goal-bottom">
              {bottomGoal}
            </text>
          </g>
          )}
          {selected ? (
            (() => {
              const drawn = drawnZoneFromCoach(selected.id, sidesInverted);
              return drawn === 'CENTRO' ? (
              <circle
                cx={100}
                cy={200}
                r={30}
                fill="none"
                stroke="#ffffff"
                strokeWidth={2.6}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            ) : (
              <path
                d={COURT_ZONE_PATHS[drawn]}
                fill="none"
                stroke="#ffffff"
                strokeWidth={2.6}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            );
            })()
          ) : null}
          <g pointerEvents="none" fontSize={14} fontWeight={800} textAnchor="middle">
            {SHOT_ORIGIN_ZONES.map((zone) => {
              const logical = logicalZone(zone.id);
              const ours = counts?.[logical].ours ?? 0;
              const conceded = counts?.[logical].conceded ?? 0;
              if (ours === 0 && conceded === 0) return null;
              const anchor = COURT_ZONE_ANCHORS[zone.id];
              // No celular o nome fica abaixo do centro. O contador sobe e vai para o lado, sem cobrir o rótulo.
              const countY = fillFace && !landscape ? anchor.y - (zone.id === 'AREA_DEF' ? 30 : 16) : anchor.y;
              const countX = fillFace && !landscape ? anchor.x + 52 : anchor.x;
              return (
                <text key={zone.id} data-testid={`court-zone-count-${logical}`} x={countX} y={countY} dominantBaseline="middle" transform={landscape ? `rotate(-90 ${anchor.x} ${countY})` : undefined}>
                  {ours > 0 ? <tspan fill="#d9fbff">{ours}</tspan> : null}
                  {ours > 0 && conceded > 0 ? <tspan fill="rgba(255,255,255,0.55)"> · </tspan> : null}
                  {conceded > 0 ? <tspan fill="#ffd0d8">{conceded}</tspan> : null}
                </text>
              );
            })}
          </g>
          <defs>
            <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="0.5" stopColor="#000000" stopOpacity="0" />
              <stop offset="1" stopColor="#000000" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          </g>
          {fillFace ? null : (
          <g pointerEvents="none" data-testid="court-zone-labels" fill="rgba(247,244,234,0.78)" fontSize={landscape ? 8 : 8} fontWeight={700} textAnchor="middle">
            {SHOT_ORIGIN_ZONES.map((zone) => {
              const anchor = COURT_ZONE_ANCHORS[zone.id];
              const logical = logicalZone(zone.id);
              const landscapeXNudge =
                zone.id === 'ENTRE_ADV' ? 18
                  : zone.id === 'ENTRE_DEF' ? -18
                    : 0;
              const x = landscape ? anchor.y - 100 + landscapeXNudge : anchor.x;
              const landscapeShift =
                zone.id === 'AREA_DEF' || zone.id === 'AREA_ADV' ? 14
                  : zone.id === 'ENTRE_DEF' || zone.id === 'ENTRE_ADV' ? -18
                    : 0;
              const y = landscape ? 300 - anchor.x + landscapeShift : anchor.y + (zone.id === 'CENTRO' ? 16 : 12);
              return (
                <text key={`label-${zone.id}`} x={x} y={landscape ? y + 12 : y} dominantBaseline="middle">
                  {shotOriginZoneById(logical).short}
                </text>
              );
            })}
          </g>
          )}
        </svg>
        {fillFace ? (
          <div data-testid="court-zone-labels" className="pointer-events-none absolute inset-0 z-[5]">
            {SHOT_ORIGIN_ZONES.map((zone) => {
              const anchor = COURT_ZONE_ANCHORS[zone.id];
              const logical = logicalZone(zone.id);
              const left = ((anchor.x + 18) / 236) * 100;
              const top = ((anchor.y + 26 + (zone.id === 'CENTRO' ? 18 : 10)) / 452) * 100;
              const wing = zone.id.startsWith('LAT_');
              return (
                <span
                  key={`mobile-label-${zone.id}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 text-center text-[11px] font-bold leading-tight text-[#f7f4ea] [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] ${
                    wing ? 'w-[4.6rem]' : 'w-[6.4rem]'
                  }`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                >
                  {shotOriginZoneById(logical).mobile}
                </span>
              );
            })}
          </div>
        ) : null}
        {(fillFace || landscape) && interactive ? (
          <div
            className={`pointer-events-none absolute inset-x-1 z-10 flex items-center justify-center gap-1 ${fillFace ? (selected ? '' : 'bottom-6') : 'bottom-1'}`}
            style={fillFace && selected ? { bottom: '14%' } : undefined}
          >
            <p
              data-testid="shot-zone-prompt"
              className={`max-w-full truncate text-center text-[11px] font-bold uppercase leading-tight ${
                selected || (landscape && hover) ? 'rounded bg-black/70 px-1.5 py-0.5 text-white' : 'sr-only'
              }`}
            >
              {hover && !selected ? shotOriginZoneById(hover).label : prompt}
            </p>
            {selected && onClearZone ? (
              <button
                type="button"
                data-testid="shot-zone-clear"
                onClick={onClearZone}
                className="pointer-events-auto shrink-0 rounded-full border border-white/30 bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-100"
              >
                Limpar
              </button>
            ) : null}
            {landscape && selected && zoneActions ? (
              <div data-testid="zone-quick-actions" className="pointer-events-auto flex items-center gap-1">
                {zoneActions}
              </div>
            ) : null}
          </div>
        ) : null}
        {children ? (
          <div
            data-testid="court-clock"
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 flex max-w-[4.8rem] -translate-x-1/2 -translate-y-1/2 justify-center sm:max-w-[58%] [&_button]:pointer-events-auto"
          >
            <div className="pointer-events-none rounded-full border border-white/25 bg-black/80 px-1 py-0.5 shadow-lg sm:px-1.5 sm:py-1">
              {children}
            </div>
          </div>
        ) : null}
        {fillFace ? (
          <p
            data-testid="court-goal-bottom"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-[#04140c]/80 py-0.5 text-center text-[11px] font-bold uppercase leading-none tracking-wide text-[#f7f4ea]"
          >
            {bottomGoal}
          </p>
        ) : null}
      </div>
      </div>
      {landscape ? (
        <p
          data-testid="court-goal-right"
          className="flex w-5 shrink-0 items-center justify-center text-[10px] font-bold uppercase tracking-wide text-[#f7f4ea] [writing-mode:vertical-rl]"
        >
          {rightGoal}
        </p>
      ) : null}
    </div>
  );
}
