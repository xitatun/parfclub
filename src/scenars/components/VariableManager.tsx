import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { GameVariable, Project, VariableType } from '../types/scenario';
import { ScenarsRibbonPortal } from './ScenarsRibbonPortal';

interface VariableManagerProps {
  project: Project;
  onAddVariable: (variable: Omit<GameVariable, 'id'>) => GameVariable;
  onUpdateVariable: (varId: string, patch: Partial<GameVariable>) => void;
  onDeleteVariable: (varId: string) => void;
}

const TYPE_LABELS: Record<VariableType, string> = {
  boolean: 'Флаг (Да / Нет)',
  number: 'Число',
  string: 'Текст',
};

export function VariableManager({
  project,
  onAddVariable,
  onUpdateVariable,
  onDeleteVariable,
}: VariableManagerProps) {
  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  const [type, setType] = useState<VariableType>('boolean');
  const [initialRaw, setInitialRaw] = useState('false');
  const [description, setDescription] = useState('');

  const usageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of project.variables) counts.set(v.id, 0);

    for (const sc of project.scenes) {
      for (const blk of sc.blocks) {
        if (blk.type === 'effect' && blk.effect && counts.has(blk.effect.variableId)) {
          counts.set(blk.effect.variableId, (counts.get(blk.effect.variableId) ?? 0) + 1);
        }
      }
      for (const ch of sc.choices) {
        for (const cond of ch.conditions) {
          if (counts.has(cond.variableId)) {
            counts.set(cond.variableId, (counts.get(cond.variableId) ?? 0) + 1);
          }
        }
        for (const eff of ch.effects) {
          if (counts.has(eff.variableId)) {
            counts.set(eff.variableId, (counts.get(eff.variableId) ?? 0) + 1);
          }
        }
      }
    }
    return counts;
  }, [project.scenes, project.variables]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const sanitizedKey =
      key.trim().replace(/[^a-zA-Z0-9_]/g, '_') ||
      `var_${project.variables.length + 1}`;
    const initialValue =
      type === 'boolean'
        ? initialRaw === 'true'
        : type === 'number'
          ? Number(initialRaw) || 0
          : initialRaw;

    onAddVariable({
      key: sanitizedKey,
      label: label.trim(),
      type,
      initialValue,
      description: description.trim(),
    });
    setLabel('');
    setKey('');
    setDescription('');
    setInitialRaw(type === 'boolean' ? 'false' : type === 'number' ? '0' : '');
  };

  const boolCount = project.variables.filter((v) => v.type === 'boolean').length;
  const numCount = project.variables.filter((v) => v.type === 'number').length;
  const strCount = project.variables.filter((v) => v.type === 'string').length;

  return (
    <div className="flex-1 overflow-y-auto bg-[#EAE9E7] px-5 md:px-10 py-6">
      <ScenarsRibbonPortal>
        <div className="flex items-center justify-between gap-4 w-full min-w-max py-0.5 text-xs text-[#605E5C]">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[#181917]">Переменные состояния мира</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono">Всего: {project.variables.length}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Флаги: {boolCount}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Числа: {numCount}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Текст: {strCount}</span>
          </div>
          <span className="hidden md:inline">
            Используйте флаги и счётчики в условиях выборов и блоках «Событие»
          </span>
        </div>
      </ScenarsRibbonPortal>
      <div className="max-w-5xl mx-auto rounded-xl bg-white border border-[#E1DFDD] p-6 md:p-8 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E1DFDD]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#181917]">
              Переменные и состояние мира
            </h2>
            <p className="mt-1 text-sm text-[#605E5C]">
              Флаги предметов, отношения с персонажами и счётчики, которые управляют ветвлениями в сценарии и плейтесте.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#605E5C]">
            {project.variables.length} переменных
          </span>
        </div>

        {/* New Variable Form */}
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] space-y-4"
        >
          <div className="text-xs font-semibold text-[#181917]">Новая переменная</div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <label className="block text-xs text-[#605E5C] mb-1">Название</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Напр. Ключ от архива"
                required
                className="w-full px-3 py-1.5 text-sm rounded-md border border-[#D2D0CE] bg-white text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs text-[#605E5C] mb-1">
                Ключ (для кода и экспорта)
              </label>
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="has_archive_key"
                className="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-[#D2D0CE] bg-white text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs text-[#605E5C] mb-1">Тип</label>
              <select
                value={type}
                onChange={(e) => {
                  const next = e.target.value as VariableType;
                  setType(next);
                  setInitialRaw(next === 'boolean' ? 'false' : next === 'number' ? '0' : '');
                }}
                className="w-full px-2.5 py-1.5 text-sm rounded-md border border-[#D2D0CE] bg-white text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
              >
                <option value="boolean">Флаг</option>
                <option value="number">Число</option>
                <option value="string">Текст</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs text-[#605E5C] mb-1">Начальное</label>
              {type === 'boolean' ? (
                <select
                  value={initialRaw}
                  onChange={(e) => setInitialRaw(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm rounded-md border border-[#D2D0CE] bg-white text-[#181917]"
                >
                  <option value="false">Нет</option>
                  <option value="true">Да</option>
                </select>
              ) : (
                <input
                  type={type === 'number' ? 'number' : 'text'}
                  value={initialRaw}
                  onChange={(e) => setInitialRaw(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-[#D2D0CE] bg-white text-[#181917]"
                />
              )}
            </div>

            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Добавить
              </button>
            </div>
          </div>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Пояснение (необязательно): на что влияет эта переменная..."
            className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-white text-[#252423] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)]"
          />
        </form>

        {/* Variables Table */}
        {project.variables.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-xl border border-dashed border-[#D2D0CE] text-sm text-[#605E5C]">
            Переменных пока нет. Добавьте первый флаг или счётчик выше, чтобы использовать условия в диалогах.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E1DFDD]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E1DFDD] bg-[#FAF9F8] text-xs font-semibold text-[#605E5C]">
                  <th className="py-3 px-4">Название и описание</th>
                  <th className="py-3 px-4">Ключ</th>
                  <th className="py-3 px-4">Тип</th>
                  <th className="py-3 px-4">Старт</th>
                  <th className="py-3 px-4 text-right">Связей</th>
                  <th className="py-3 px-4 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1DFDD] text-sm">
                {project.variables.map((v) => {
                  const used = usageCounts.get(v.id) ?? 0;
                  return (
                    <tr
                      key={v.id}
                      className="hover:bg-[#FAF9F8] transition-colors"
                    >
                      <td className="py-3 px-4 min-w-[220px]">
                        <input
                          type="text"
                          value={v.label}
                          onChange={(e) =>
                            onUpdateVariable(v.id, { label: e.target.value })
                          }
                          className="w-full font-medium text-[#181917] bg-transparent focus:outline-none focus:text-[var(--theme-accent-ink)]"
                        />
                        <input
                          type="text"
                          value={v.description}
                          onChange={(e) =>
                            onUpdateVariable(v.id, { description: e.target.value })
                          }
                          placeholder="Добавить описание..."
                          className="w-full mt-0.5 text-xs text-[#605E5C] bg-transparent focus:outline-none"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={v.key}
                          onChange={(e) =>
                            onUpdateVariable(v.id, {
                              key: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_'),
                            })
                          }
                          className="w-36 font-mono text-xs text-[#575955] bg-transparent focus:outline-none focus:text-[#181917]"
                        />
                      </td>
                      <td className="py-3 px-4 text-xs text-[#605E5C] whitespace-nowrap">
                        {TYPE_LABELS[v.type]}
                      </td>
                      <td className="py-3 px-4">
                        {v.type === 'boolean' ? (
                          <select
                            value={String(Boolean(v.initialValue))}
                            onChange={(e) =>
                              onUpdateVariable(v.id, {
                                initialValue: e.target.value === 'true',
                              })
                            }
                            className="px-2 py-1 text-xs rounded border border-[#D2D0CE] bg-white text-[#181917]"
                          >
                            <option value="false">Нет</option>
                            <option value="true">Да</option>
                          </select>
                        ) : (
                          <input
                            type={v.type === 'number' ? 'number' : 'text'}
                            value={String(v.initialValue)}
                            onChange={(e) =>
                              onUpdateVariable(v.id, {
                                initialValue:
                                  v.type === 'number'
                                    ? Number(e.target.value) || 0
                                    : e.target.value,
                              })
                            }
                            className="w-24 px-2 py-1 text-xs font-mono tabular-nums rounded border border-[#D2D0CE] bg-white text-[#181917]"
                          />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#605E5C]">
                        {used}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteVariable(v.id)}
                          aria-label={`Удалить переменную ${v.label}`}
                          className="p-1 text-[#787A74] hover:text-[#B91C1C] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
