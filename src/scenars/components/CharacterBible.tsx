import { useMemo, useRef, useState } from 'react';
import { ArrowRight, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { CHARACTER_SWATCHES } from '../data/sampleProject';
import { Character, Project } from '../types/scenario';
import { importImageFile } from '../utils/imageImport';
import { ScenarsRibbonPortal } from './ScenarsRibbonPortal';

interface CharacterBibleProps {
  project: Project;
  onAddCharacter: (character: Omit<Character, 'id'>) => Character;
  onUpdateCharacter: (charId: string, patch: Partial<Character>) => void;
  onDeleteCharacter: (charId: string) => void;
  onJumpToScene: (sceneId: string) => void;
}

export function CharacterBible({
  project,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
  onJumpToScene,
}: CharacterBibleProps) {
  const [selectedCharId, setSelectedCharId] = useState<string | null>(
    project.characters[0]?.id ?? null
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [portraitError, setPortraitError] = useState<string | null>(null);
  const portraitInputRef = useRef<HTMLInputElement>(null);

  const statsByChar = useMemo(() => {
    const map = new Map<string, { lines: number; scenes: Array<{ id: string; title: string }> }>();
    for (const c of project.characters) {
      map.set(c.id, { lines: 0, scenes: [] });
    }
    for (const sc of project.scenes) {
      const seenInScene = new Set<string>();
      for (const blk of sc.blocks) {
        if (blk.type === 'dialogue' && blk.characterId && map.has(blk.characterId)) {
          const entry = map.get(blk.characterId)!;
          entry.lines += 1;
          if (!seenInScene.has(blk.characterId)) {
            seenInScene.add(blk.characterId);
            entry.scenes.push({ id: sc.id, title: sc.title });
          }
        }
      }
    }
    return map;
  }, [project.characters, project.scenes]);

  const activeChar =
    project.characters.find((c) => c.id === selectedCharId) ?? project.characters[0] ?? null;

  const handleCreate = () => {
    const nextSwatch =
      CHARACTER_SWATCHES[project.characters.length % CHARACTER_SWATCHES.length].value;
    const created = onAddCharacter({
      name: 'Новый персонаж',
      role: 'Роль в истории',
      color: nextSwatch,
      ageOrTitle: '',
      motivation: '',
      secret: '',
      speechStyle: '',
      bio: '',
    });
    setSelectedCharId(created.id);
    setConfirmDelete(false);
    setPortraitError(null);
  };

  const handlePortraitChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeChar) return;
    try {
      const imported = await importImageFile(file, {
        maxWidth: 320,
        maxHeight: 320,
        quality: 0.82,
      });
      setPortraitError(null);
      onUpdateCharacter(activeChar.id, { avatarDataUrl: imported.dataUrl });
    } catch (err) {
      setPortraitError(
        err instanceof Error ? err.message : 'Не удалось загрузить портрет.'
      );
    }
  };

  return (
    <div className="flex-1 flex min-w-0 h-full overflow-hidden bg-[#EAE9E7]">
      <ScenarsRibbonPortal>
        <div className="flex items-center justify-between gap-4 w-full min-w-max py-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Новый персонаж
            </button>

            {activeChar && (
              <button
                type="button"
                onClick={() => portraitInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded transition-colors whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                Портрет: {activeChar.name}
              </button>
            )}
          </div>

          <span className="text-xs text-[#605E5C] font-mono tabular-nums">
            Персонажей: {project.characters.length}
          </span>
        </div>
      </ScenarsRibbonPortal>

      {/* Character List Column */}
      <div className="w-72 sm:w-80 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] flex flex-col">
        <div className="p-4 border-b border-[#E1DFDD] bg-[#F3F2F1] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#181917]">Персонажи</h2>
            <p className="text-xs text-[#605E5C] tabular-nums mt-0.5">
              Всего {project.characters.length}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Добавить
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {project.characters.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#605E5C]">
              Персонажей пока нет. Создайте первого героя для диалогов.
            </div>
          ) : (
            project.characters.map((char) => {
              const isSelected = activeChar?.id === char.id;
              const stats = statsByChar.get(char.id) ?? { lines: 0, scenes: [] };
              const initial = (char.name.trim()[0] || '?').toUpperCase();

              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    setSelectedCharId(char.id);
                    setConfirmDelete(false);
                  }}
                  className={`w-full text-left p-3 rounded-lg transition-colors flex items-start gap-3 border ${
                    isSelected
                      ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent)]/40 text-[#181917]'
                      : 'bg-white border-transparent hover:border-[#E1DFDD] text-[#252423]'
                  }`}
                >
                  {char.avatarDataUrl ? (
                    <img
                      src={char.avatarDataUrl}
                      alt={`Портрет ${char.name}`}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg shrink-0 object-cover border border-[#D2D0CE]"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: char.color }}
                      className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-white text-base font-semibold"
                    >
                      {initial}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate text-[#181917]">{char.name}</div>
                    <div className="text-xs text-[#605E5C] truncate mt-0.5">
                      {char.role || 'Без роли'}
                    </div>
                    <div className="text-[11px] text-[#787A74] tabular-nums mt-1">
                      {stats.lines} реплик · {stats.scenes.length} сцен
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Character Detail Sheet */}
      <div className="flex-1 overflow-y-auto px-5 md:px-10 py-6">
        {!activeChar ? (
          <div className="max-w-xl mx-auto mt-14 rounded-xl bg-white border border-[#E1DFDD] p-10 text-center">
            <h3 className="text-xl font-semibold text-[#181917]">База персонажей пуста</h3>
            <p className="mt-2 text-sm text-[#605E5C]">
              Опишите героев вашей игры: их мотивацию, секреты и манеру речи, чтобы диалоги оставались последовательными.
            </p>
            <button
              type="button"
              onClick={handleCreate}
              className="mt-6 px-4 py-2 text-sm font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-lg"
            >
              Создать первого персонажа
            </button>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto rounded-xl bg-white border border-[#E1DFDD] p-6 md:p-8 space-y-7">
            <div className="pb-6 border-b border-[#E1DFDD] flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <input
                  ref={portraitInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePortraitChange}
                  className="hidden"
                />
                <div className="shrink-0 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => portraitInputRef.current?.click()}
                    title="Загрузить портрет персонажа"
                    className="group relative w-16 h-16 rounded-xl overflow-hidden shrink-0 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
                  >
                    {activeChar.avatarDataUrl ? (
                      <img
                        src={activeChar.avatarDataUrl}
                        alt={`Портрет ${activeChar.name}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover border border-[#D2D0CE]"
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: activeChar.color }}
                        className="w-full h-full flex items-center justify-center text-white text-2xl font-semibold"
                      >
                        {(activeChar.name.trim()[0] || '?').toUpperCase()}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-[#181917]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <ImagePlus className="w-4 h-4" />
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => portraitInputRef.current?.click()}
                      className="text-[var(--theme-accent-ink)] hover:underline whitespace-nowrap"
                    >
                      {activeChar.avatarDataUrl ? 'Заменить' : 'Портрет'}
                    </button>
                    {activeChar.avatarDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCharacter(activeChar.id, { avatarDataUrl: undefined })
                        }
                        aria-label="Удалить портрет"
                        className="text-[#787A74] hover:text-[#B91C1C]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={activeChar.name}
                    onChange={(e) =>
                      onUpdateCharacter(activeChar.id, { name: e.target.value })
                    }
                    placeholder="Имя персонажа"
                    className="w-full text-2xl sm:text-3xl font-semibold tracking-tight text-[#181917] bg-transparent focus:outline-none"
                  />
                  <input
                    type="text"
                    value={activeChar.role}
                    onChange={(e) =>
                      onUpdateCharacter(activeChar.id, { role: e.target.value })
                    }
                    placeholder="Роль в сюжете (напр. Смотритель маяка)"
                    className="w-full mt-1 text-sm text-[#605E5C] bg-transparent focus:outline-none"
                  />
                  {portraitError && (
                    <p className="mt-1.5 text-xs text-[#B91C1C]">{portraitError}</p>
                  )}
                </div>
              </div>

              {confirmDelete ? (
                <div className="flex items-center gap-2 shrink-0 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCharacter(activeChar.id);
                      setConfirmDelete(false);
                    }}
                    className="text-xs font-medium text-[#B91C1C] hover:underline whitespace-nowrap"
                  >
                    Удалить
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs text-[#605E5C] hover:text-[#181917]"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Удалить персонажа"
                  className="p-2 text-[#787A74] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Color Swatch & Age */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-2">
                  Цвет имени в диалогах
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {CHARACTER_SWATCHES.map((swatch) => {
                    const selected = activeChar.color === swatch.value;
                    return (
                      <button
                        key={swatch.value}
                        type="button"
                        title={swatch.label}
                        aria-label={`Цвет ${swatch.label}`}
                        onClick={() =>
                          onUpdateCharacter(activeChar.id, { color: swatch.value })
                        }
                        style={{ backgroundColor: swatch.value }}
                        className={`w-7 h-7 rounded-md transition-transform ${
                          selected
                            ? 'ring-2 ring-offset-2 ring-[var(--theme-accent)] scale-105'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-2">
                  Возраст, звание или статус
                </label>
                <input
                  type="text"
                  value={activeChar.ageOrTitle}
                  onChange={(e) =>
                    onUpdateCharacter(activeChar.id, { ageOrTitle: e.target.value })
                  }
                  placeholder="Например: 31 год, инспектор морской службы"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                />
              </div>
            </div>

            {/* Narrative Profile Fields */}
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                  Главная цель и мотивация
                </label>
                <textarea
                  rows={2}
                  value={activeChar.motivation}
                  onChange={(e) =>
                    onUpdateCharacter(activeChar.id, { motivation: e.target.value })
                  }
                  placeholder="Чего персонаж добивается в рамках сюжета?"
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                  Тайна или внутренний конфликт
                </label>
                <textarea
                  rows={2}
                  value={activeChar.secret}
                  onChange={(e) =>
                    onUpdateCharacter(activeChar.id, { secret: e.target.value })
                  }
                  placeholder="Что персонаж скрывает от игрока или других героев?"
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                  Манера речи и голос
                </label>
                <input
                  type="text"
                  value={activeChar.speechStyle}
                  onChange={(e) =>
                    onUpdateCharacter(activeChar.id, { speechStyle: e.target.value })
                  }
                  placeholder="Например: короткие фразы, морской жаргон, избегает прямых ответов"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                  Биография и заметки
                </label>
                <textarea
                  rows={4}
                  value={activeChar.bio}
                  onChange={(e) =>
                    onUpdateCharacter(activeChar.id, { bio: e.target.value })
                  }
                  placeholder="Предыстория, характер, визуальные детали..."
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-y"
                />
              </div>
            </div>

            {/* Appearances */}
            <div className="pt-6 border-t border-[#E1DFDD] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#181917]">Участие в сценах</h3>
                <span className="text-xs font-mono tabular-nums text-[#605E5C]">
                  {statsByChar.get(activeChar.id)?.lines ?? 0} реплик
                </span>
              </div>
              {(() => {
                const appearances = statsByChar.get(activeChar.id)?.scenes ?? [];
                if (appearances.length === 0) {
                  return (
                    <p className="text-sm text-[#605E5C]">
                      Этот персонаж пока не говорит ни в одной сцене.
                    </p>
                  );
                }
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {appearances.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => onJumpToScene(sc.id)}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] hover:border-[var(--theme-accent)] transition-colors text-left"
                      >
                        <span className="text-sm font-medium text-[#181917] truncate">
                          {sc.title}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#787A74] shrink-0" />
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
