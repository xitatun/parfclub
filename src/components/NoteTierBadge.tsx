import React from 'react';
import { AppLanguage, NoteTier } from '../types/perfume';
import { getNoteTierLabel, getNoteTierShort } from '../data/constants';

export interface NoteTierBadgeProps {
  tier: NoteTier;
  language?: AppLanguage;
  size?: 'xs' | 'sm' | 'md';
  showFullName?: boolean;
  className?: string;
  onClick?: () => void;
}

export const NOTE_TIER_SYMBOLS: Record<NoteTier, string> = {
  top: '▲',
  heart: '♥',
  base: '▼',
  solvent: '💧',
};

const NOTE_TIER_HINTS: Record<NoteTier, Record<AppLanguage, string>> = {
  top: {
    ru: 'Верхняя нота (высокая летучесть, 1–12 ч)',
    en: 'Top note (high volatility, 1–12 h)',
    it: 'Nota di testa (alta volatilità, 1–12 h)',
    es: 'Nota de salida (alta volatilidad, 1–12 h)',
    de: 'Kopfnote (hohe Flüchtigkeit, 1–12 Std.)',
  },
  heart: {
    ru: 'Нота сердца (средняя летучесть, 12–72 ч)',
    en: 'Heart note (medium volatility, 12–72 h)',
    it: 'Nota di cuore (media volatilità, 12–72 h)',
    es: 'Nota de corazón (volatilidad media, 12–72 h)',
    de: 'Herznote (mittlere Flüchtigkeit, 12–72 Std.)',
  },
  base: {
    ru: 'Базовая нота (низкая летучесть / фиксатор, от 72 ч)',
    en: 'Base note (low volatility / fixative, 72+ h)',
    it: 'Nota di fondo (bassa volatilità / fissativo, oltre 72 h)',
    es: 'Nota de fondo (baja volatilidad / fijador, más de 72 h)',
    de: 'Basisnote (geringe Flüchtigkeit / Fixateur, ab 72 Std.)',
  },
  solvent: {
    ru: 'Растворитель / нейтральный носитель формулы',
    en: 'Solvent / neutral carrier of the formula',
    it: 'Solvente / vettore neutro della formula',
    es: 'Disolvente / portador neutro de la fórmula',
    de: 'Lösungsmittel / neutraler Trägerstoff',
  },
};

export const NOTE_TIER_STYLES: Record<
  NoteTier,
  {
    bg: string;
    text: string;
    border: string;
    symbolColor: string;
  }
> = {
  top: {
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-200',
    symbolColor: 'text-amber-600',
  },
  heart: {
    bg: 'bg-rose-50',
    text: 'text-rose-900',
    border: 'border-rose-200',
    symbolColor: 'text-rose-600',
  },
  base: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-900',
    border: 'border-indigo-200',
    symbolColor: 'text-indigo-600',
  },
  solvent: {
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    symbolColor: 'text-slate-500',
  },
};

export function NoteTierBadge({
  tier,
  language = 'ru',
  size = 'xs',
  showFullName = false,
  className = '',
  onClick,
}: NoteTierBadgeProps) {
  const symbol = NOTE_TIER_SYMBOLS[tier] || '•';
  const label = showFullName
    ? getNoteTierLabel(tier, language)
    : getNoteTierShort(tier, language);
  const hint = NOTE_TIER_HINTS[tier]?.[language] || '';
  const styles = NOTE_TIER_STYLES[tier] || NOTE_TIER_STYLES.solvent;

  const sizeStyles = {
    xs: 'text-[10px] px-1.5 py-0.5 gap-1 rounded',
    sm: 'text-[11px] px-2 py-0.5 gap-1.5 rounded-md font-medium',
    md: 'text-xs px-2.5 py-1 gap-1.5 rounded-lg font-medium',
  }[size];

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`font-semibold shrink-0 select-none ${styles.symbolColor}`}
      >
        {symbol}
      </span>
      <span className="truncate">{label}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={hint}
        className={`inline-flex items-center border transition-all hover:brightness-95 select-none ${styles.bg} ${styles.text} ${styles.border} ${sizeStyles} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      title={hint}
      className={`inline-flex items-center border select-none shrink-0 ${styles.bg} ${styles.text} ${styles.border} ${sizeStyles} ${className}`}
    >
      {content}
    </span>
  );
}
