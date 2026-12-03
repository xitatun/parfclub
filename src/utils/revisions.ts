import { tr } from '../data/i18n';
import type {
  AppLanguage,
  FormulaComponent,
  JournalEntry,
  NoteTier,
  PerfumeProject,
  ProjectRevision,
} from '../types/perfume';
import { calculateFormulaSummary, formatGrams, formatPercent } from './calculations';
import { todayIsoDate } from './storage';

export type RevisionDiffKind = 'added' | 'removed' | 'modified' | 'unchanged';

export interface RevisionComponentDiff {
  key: string;
  kind: RevisionDiffKind;
  name: string;
  tier: NoteTier;
  fromWeight: number;
  toWeight: number;
  weightDelta: number;
  fromDilution: number;
  toDilution: number;
  dilutionDelta: number;
}

export interface FormulaDiffSummary {
  items: RevisionComponentDiff[];
  addedCount: number;
  removedCount: number;
  modifiedCount: number;
  totalFromGrams: number;
  totalToGrams: number;
  totalDeltaGrams: number;
  hasChanges: boolean;
}

export function formatCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getNextRevisionVersionCode(revisions: ProjectRevision[]): string {
  if (!revisions || revisions.length === 0) return 'v1.0';
  let maxMajor = 1;
  let maxMinor = -1;
  for (const rev of revisions) {
    const match = rev.versionCode.match(/(\d+)\.(\d+)/);
    if (match) {
      const maj = Number(match[1]);
      const min = Number(match[2]);
      if (maj > maxMajor || (maj === maxMajor && min > maxMinor)) {
        maxMajor = maj;
        maxMinor = min;
      }
    }
  }
  if (maxMinor >= 0) {
    return `v${maxMajor}.${maxMinor + 1}`;
  }
  return `v1.${revisions.length}`;
}

function getComponentMatchKey(c: FormulaComponent): string {
  if (c.ingredientId) return `ing:${c.ingredientId}:${c.tier}`;
  return `name:${c.name.trim().toLowerCase()}:${c.tier}`;
}

export function compareFormulaComponents(
  fromComponents: FormulaComponent[],
  toComponents: FormulaComponent[]
): FormulaDiffSummary {
  const fromMap = new Map<string, FormulaComponent>();
  for (const c of fromComponents) {
    const key = getComponentMatchKey(c);
    const prev = fromMap.get(key);
    if (prev) {
      fromMap.set(key, { ...prev, weightGrams: prev.weightGrams + c.weightGrams });
    } else {
      fromMap.set(key, c);
    }
  }

  const toMap = new Map<string, FormulaComponent>();
  for (const c of toComponents) {
    const key = getComponentMatchKey(c);
    const prev = toMap.get(key);
    if (prev) {
      toMap.set(key, { ...prev, weightGrams: prev.weightGrams + c.weightGrams });
    } else {
      toMap.set(key, c);
    }
  }

  const items: RevisionComponentDiff[] = [];
  const seenKeys = new Set<string>();

  for (const [key, toComp] of toMap.entries()) {
    seenKeys.add(key);
    const fromComp = fromMap.get(key);
    if (!fromComp) {
      items.push({
        key,
        kind: 'added',
        name: toComp.name,
        tier: toComp.tier,
        fromWeight: 0,
        toWeight: toComp.weightGrams,
        weightDelta: toComp.weightGrams,
        fromDilution: toComp.dilutionPercent,
        toDilution: toComp.dilutionPercent,
        dilutionDelta: 0,
      });
      continue;
    }

    const weightDelta = Number((toComp.weightGrams - fromComp.weightGrams).toFixed(3));
    const dilutionDelta = Number((toComp.dilutionPercent - fromComp.dilutionPercent).toFixed(2));
    const isModified = Math.abs(weightDelta) >= 0.001 || Math.abs(dilutionDelta) >= 0.01;

    items.push({
      key,
      kind: isModified ? 'modified' : 'unchanged',
      name: toComp.name,
      tier: toComp.tier,
      fromWeight: fromComp.weightGrams,
      toWeight: toComp.weightGrams,
      weightDelta,
      fromDilution: fromComp.dilutionPercent,
      toDilution: toComp.dilutionPercent,
      dilutionDelta,
    });
  }

  for (const [key, fromComp] of fromMap.entries()) {
    if (seenKeys.has(key)) continue;
    items.push({
      key,
      kind: 'removed',
      name: fromComp.name,
      tier: fromComp.tier,
      fromWeight: fromComp.weightGrams,
      toWeight: 0,
      weightDelta: -fromComp.weightGrams,
      fromDilution: fromComp.dilutionPercent,
      toDilution: fromComp.dilutionPercent,
      dilutionDelta: 0,
    });
  }

  const kindOrder: Record<RevisionDiffKind, number> = {
    added: 0,
    modified: 1,
    removed: 2,
    unchanged: 3,
  };
  items.sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind]);

  const totalFromGrams = fromComponents.reduce((s, c) => s + c.weightGrams, 0);
  const totalToGrams = toComponents.reduce((s, c) => s + c.weightGrams, 0);
  const addedCount = items.filter((i) => i.kind === 'added').length;
  const removedCount = items.filter((i) => i.kind === 'removed').length;
  const modifiedCount = items.filter((i) => i.kind === 'modified').length;

  return {
    items,
    addedCount,
    removedCount,
    modifiedCount,
    totalFromGrams,
    totalToGrams,
    totalDeltaGrams: Number((totalToGrams - totalFromGrams).toFixed(3)),
    hasChanges: addedCount > 0 || removedCount > 0 || modifiedCount > 0,
  };
}

export function getRevisionHistoryJournalEntryId(projectId: string): string {
  return `jr_revisions_${projectId}`;
}

export function buildRevisionHistoryJournalContent(
  revisions: ProjectRevision[],
  language: AppLanguage
): string {
  if (!revisions || revisions.length === 0) return '';

  const gUnit = tr(language, { ru: 'г', en: 'g', it: 'g', es: 'g', de: 'g' });
  const mlUnit = tr(language, { ru: 'мл', en: 'ml', it: 'ml', es: 'ml', de: 'ml' });
  const compUnit = tr(language, { ru: 'комп.', en: 'comp.', it: 'comp.', es: 'comp.', de: 'Komp.' });
  const baselineLabel = tr(language, {
    ru: 'База',
    en: 'Baseline',
    it: 'Base',
    es: 'Base',
    de: 'Basis',
  });
  const formulaLabel = tr(language, {
    ru: 'Состав',
    en: 'Formula',
    it: 'Formula',
    es: 'Fórmula',
    de: 'Formel',
  });
  const noteLabel = tr(language, {
    ru: 'Комментарий',
    en: 'Notes',
    it: 'Note',
    es: 'Notas',
    de: 'Notiz',
  });
  const changesVsLabel = (ver: string) =>
    tr(language, {
      ru: `Изменения относительно ${ver}`,
      en: `Changes vs ${ver}`,
      it: `Modifiche rispetto a ${ver}`,
      es: `Cambios respecto a ${ver}`,
      de: `Änderungen vs. ${ver}`,
    });
  const noDiffLabel = tr(language, {
    ru: 'Без изменений состава',
    en: 'No composition changes',
    it: 'Nessuna modifica alla composizione',
    es: 'Sin cambios en la composición',
    de: 'Keine Änderungen der Zusammensetzung',
  });
  const dilShort = tr(language, {
    ru: 'разв.',
    en: 'dil.',
    it: 'dil.',
    es: 'dil.',
    de: 'Verd.',
  });

  const blocks = revisions.map((rev, idx) => {
    const lines: string[] = [];
    const timePart = rev.createdAtTime ? ` ${rev.createdAtTime}` : '';
    const baseTag = rev.isBaseline ? ` [${baselineLabel}]` : '';
    const titlePart = rev.title.trim() ? ` — ${rev.title.trim()}` : '';
    lines.push(`${rev.versionCode} · ${rev.date}${timePart}${titlePart}${baseTag}`);

    const sum = calculateFormulaSummary(rev.components);
    const weightStr = formatGrams(sum.totalWeightGrams, 2, language);
    const pctStr = formatPercent(sum.pureConcentrationPercent, 1);
    lines.push(
      `${formulaLabel}: ${weightStr} · ${pctStr} · ${rev.components.length} ${compUnit} · ${rev.targetConcentration} · ${rev.targetBottleMl} ${mlUnit}`
    );

    if (rev.notes.trim()) {
      lines.push(`${noteLabel}: ${rev.notes.trim()}`);
    }

    const prevRev = idx + 1 < revisions.length ? revisions[idx + 1] : null;
    if (prevRev) {
      const diff = compareFormulaComponents(prevRev.components, rev.components);
      lines.push(`${changesVsLabel(prevRev.versionCode)}:`);
      if (!diff.hasChanges) {
        lines.push(`  • ${noDiffLabel}`);
      } else {
        for (const item of diff.items) {
          if (item.kind === 'added') {
            lines.push(`  + ${item.name}: ${item.toWeight.toFixed(2)} ${gUnit}`);
          } else if (item.kind === 'removed') {
            lines.push(`  − ${item.name}: −${item.fromWeight.toFixed(2)} ${gUnit}`);
          } else if (item.kind === 'modified') {
            const sign = item.weightDelta > 0 ? '+' : '';
            const dilNote =
              Math.abs(item.dilutionDelta) >= 0.01
                ? `, ${dilShort} ${item.fromDilution}% → ${item.toDilution}%`
                : '';
            lines.push(
              `  ~ ${item.name}: ${item.fromWeight.toFixed(2)} → ${item.toWeight.toFixed(2)} ${gUnit} (${sign}${item.weightDelta.toFixed(2)} ${gUnit}${dilNote})`
            );
          }
        }
      }
    }

    return lines.join('\n');
  });

  return blocks.join('\n\n────────────────────────\n\n');
}

export function buildRevisionHistoryJournalEntry(
  project: PerfumeProject,
  revisions: ProjectRevision[],
  language: AppLanguage,
  existing?: JournalEntry
): JournalEntry | null {
  if (!revisions || revisions.length === 0) return null;

  const entryId = getRevisionHistoryJournalEntryId(project.id);
  const latest = revisions[0];
  const latestSum = calculateFormulaSummary(latest.components);
  const weightStr = formatGrams(latestSum.totalWeightGrams, 2, language);
  const pctStr = formatPercent(latestSum.pureConcentrationPercent, 1);
  const verCountLabel = tr(language, {
    ru: `${revisions.length} верс.`,
    en: `${revisions.length} ver.`,
    it: `${revisions.length} ver.`,
    es: `${revisions.length} ver.`,
    de: `${revisions.length} Vers.`,
  });
  const snapshotSummary = `${latest.versionCode} · ${weightStr} · ${pctStr} · ${verCountLabel}`;
  const content = buildRevisionHistoryJournalContent(revisions, language);
  const today = todayIsoDate();

  if (existing) {
    return {
      ...existing,
      date: latest.date || existing.date || today,
      formulaSnapshotSummary: snapshotSummary,
      content,
      updatedAt: today,
    };
  }

  return {
    id: entryId,
    date: latest.date || today,
    trialLabel: tr(language, {
      ru: 'История правок формулы',
      en: 'Formula Revision History',
      it: 'Cronologia modifiche formula',
      es: 'Historial de cambios de fórmula',
      de: 'Änderungsverlauf der Formel',
    }),
    verdict: 'promising',
    sectionId: 'adjustments',
    pinned: true,
    formulaSnapshotSummary: snapshotSummary,
    content,
    updatedAt: today,
  };
}

export function syncRevisionsToJournal(
  project: PerfumeProject,
  nextRevisions: ProjectRevision[],
  language: AppLanguage
): JournalEntry[] {
  const entryId = getRevisionHistoryJournalEntryId(project.id);
  const existing = project.journal.find((e) => e.id === entryId);

  if (!nextRevisions || nextRevisions.length === 0) {
    if (existing) {
      return project.journal.filter((e) => e.id !== entryId);
    }
    return project.journal;
  }

  const nextEntry = buildRevisionHistoryJournalEntry(project, nextRevisions, language, existing);
  if (!nextEntry) return project.journal;

  if (existing) {
    return project.journal.map((e) => (e.id === entryId ? nextEntry : e));
  }

  return [nextEntry, ...project.journal];
}
