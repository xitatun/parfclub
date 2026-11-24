import { tr } from '../data/i18n';
import type { AppLanguage, MacerationBatch, PerfumeProject } from '../types/perfume';
import { addDaysToIsoDate } from './calculations';

function escapeIcsText(value: string): string {
  return (value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function isoDateToCompact(isoDate: string): string {
  return isoDate.replace(/-/g, '').slice(0, 8);
}

function formatUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function foldIcsLine(line: string): string {
  const bytesLimit = 72;
  if (line.length <= bytesLimit) return line;
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += bytesLimit) {
    parts.push(i === 0 ? line.slice(i, i + bytesLimit) : ` ${line.slice(i, i + bytesLimit)}`);
  }
  return parts.join('\r\n');
}

export function buildMacerationBatchIcsEvent(
  project: Pick<PerfumeProject, 'id' | 'code' | 'title'>,
  batch: MacerationBatch,
  language: AppLanguage = 'ru'
): string {
  const durationDays = Math.max(1, Math.round(batch.durationDays || 1));
  const endIso = addDaysToIsoDate(batch.startDate, durationDays);
  const nextDayIso = addDaysToIsoDate(endIso, 1);

  const stageLabel =
    batch.stage === 'concentrate'
      ? tr(language, {
          ru: 'Концентрат',
          en: 'Concentrate',
          it: 'Concentrato',
          es: 'Concentrado',
          de: 'Konzentrat',
        })
      : tr(language, {
          ru: 'Готовый парфюм',
          en: 'Finished Perfume',
          it: 'Profumo finito',
          es: 'Perfume terminado',
          de: 'Fertiges Parfüm',
        });

  const summary = tr(language, {
    ru: `Готова мацерация: ${project.code} ${project.title} (${batch.label})`,
    en: `Maceration Ready: ${project.code} ${project.title} (${batch.label})`,
    it: `Macerazione pronta: ${project.code} ${project.title} (${batch.label})`,
    es: `Maceración lista: ${project.code} ${project.title} (${batch.label})`,
    de: `Mazeration fertig: ${project.code} ${project.title} (${batch.label})`,
  });

  const descLines = [
    `${tr(language, {
      ru: 'Проект',
      en: 'Project',
      it: 'Progetto',
      es: 'Proyecto',
      de: 'Projekt',
    })}: ${project.code} — ${project.title}`,
    `${tr(language, {
      ru: 'Партия',
      en: 'Batch',
      it: 'Lotto',
      es: 'Lote',
      de: 'Charge',
    })}: ${batch.label}`,
    `${tr(language, {
      ru: 'Этап',
      en: 'Stage',
      it: 'Fase',
      es: 'Etapa',
      de: 'Phase',
    })}: ${stageLabel}`,
    `${tr(language, {
      ru: 'Старт',
      en: 'Start',
      it: 'Inizio',
      es: 'Inicio',
      de: 'Start',
    })}: ${batch.startDate} (${durationDays} d)`,
  ];
  if (batch.notes?.trim()) {
    descLines.push(
      `${tr(language, {
        ru: 'Заметки',
        en: 'Notes',
        it: 'Note',
        es: 'Notas',
        de: 'Notizen',
      })}: ${batch.notes.trim()}`
    );
  }

  const uid = `maceration-${project.id}-${batch.id}@atelier-essences.local`;
  const dtStamp = formatUtcStamp(new Date());

  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${isoDateToCompact(endIso)}`,
    `DTEND;VALUE=DATE:${isoDateToCompact(nextDayIso)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:PT10H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'END:VALARM',
    'END:VEVENT',
  ];

  return lines.map(foldIcsLine).join('\r\n');
}

export function buildMacerationIcsCalendar(
  items: Array<{ project: Pick<PerfumeProject, 'id' | 'code' | 'title'>; batch: MacerationBatch }>,
  language: AppLanguage = 'ru'
): string {
  const events = items.map(({ project, batch }) =>
    buildMacerationBatchIcsEvent(project, batch, language)
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Atelier Essences//Maceration Calendar//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadMacerationIcs(
  project: Pick<PerfumeProject, 'id' | 'code' | 'title'>,
  batches: MacerationBatch[],
  language: AppLanguage = 'ru',
  fileNameSuffix?: string
): void {
  if (batches.length === 0) return;
  const content = buildMacerationIcsCalendar(
    batches.map((batch) => ({ project, batch })),
    language
  );
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeCode = (project.code || 'project').replace(/[^a-zA-Z0-9_-]+/g, '-');
  const safeSuffix = (fileNameSuffix || 'maceration').replace(/[^a-zA-Z0-9_-]+/g, '-');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeCode}-${safeSuffix}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadStudioMacerationsIcs(
  items: Array<{ project: Pick<PerfumeProject, 'id' | 'code' | 'title'>; batch: MacerationBatch }>,
  language: AppLanguage = 'ru'
): void {
  if (items.length === 0) return;
  const content = buildMacerationIcsCalendar(items, language);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `atelier-macerations-${new Date().toISOString().slice(0, 10)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

