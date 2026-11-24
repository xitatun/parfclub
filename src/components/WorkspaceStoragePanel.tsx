import {
  CheckCircle2,
  Download,
  FolderOpen,
  FolderSync,
  HardDrive,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { tr } from '../data/i18n';
import type { AppLanguage } from '../types/perfume';
import {
  clearSavedWorkingFolderHandle,
  getLocalStorageUsageStats,
  getSavedWorkingFolderHandle,
  isLocalFolderApiSupported,
  listLocalFolderJsonFiles,
  loadStudioFromLocalFolder,
  LOCAL_WORKSPACE_FILE_NAME,
  pickWorkingFolder,
  saveStudioToLocalFolder,
  verifyFolderPermission,
  type DirectoryHandleLike,
  type LocalFolderFileMeta,
  type LocalStorageUsageStats,
} from '../utils/localFolderSync';
import type { StudioBackupPayload } from '../utils/storage';

interface WorkspaceStoragePanelProps {
  language: AppLanguage;
  lastBackupAt?: string;
  buildCurrentPayload: () => StudioBackupPayload;
  onImportRawStudioData: (raw: unknown, sourceLabel: string) => boolean;
  onExportLocalJsonFile: () => void;
  onMarkSynced: () => void;
  onToast?: (msg: string) => void;
  autoSaveFolderEnabled?: boolean;
  onToggleAutoSaveFolder?: (enabled: boolean) => void;
  workingFolderHandle?: DirectoryHandleLike | null;
  onChangeWorkingFolderHandle?: (handle: DirectoryHandleLike | null) => void;
  lastFolderSyncAt?: string | null;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val < 10 && idx > 0 ? val.toFixed(2) : val.toFixed(1)} ${units[idx]}`;
}

export function WorkspaceStoragePanel({
  language,
  buildCurrentPayload,
  onImportRawStudioData,
  onExportLocalJsonFile,
  onMarkSynced,
  onToast,
  autoSaveFolderEnabled = false,
  onToggleAutoSaveFolder,
  workingFolderHandle = null,
  onChangeWorkingFolderHandle,
  lastFolderSyncAt = null,
}: WorkspaceStoragePanelProps) {
  const [folderBusy, setFolderBusy] = useState(false);
  const [folderStatus, setFolderStatus] = useState<string | null>(null);
  const [savedFolderName, setSavedFolderName] = useState<string | null>(
    workingFolderHandle?.name || null
  );
  const [localFiles, setLocalFiles] = useState<LocalFolderFileMeta[]>([]);
  const [storageStats, setStorageStats] = useState<LocalStorageUsageStats>(() =>
    getLocalStorageUsageStats()
  );
  const fsSupported = isLocalFolderApiSupported();

  const refreshStorageUsage = () => {
    setStorageStats(getLocalStorageUsageStats());
  };

  useEffect(() => {
    if (workingFolderHandle) {
      setSavedFolderName(workingFolderHandle.name);
      void listLocalFolderJsonFiles(workingFolderHandle)
        .then(setLocalFiles)
        .catch(() => {});
      return;
    }
    if (!fsSupported) return;
    void getSavedWorkingFolderHandle().then((handle) => {
      if (handle) {
        setSavedFolderName(handle.name);
      }
    });
  }, [workingFolderHandle, fsSupported]);

  const handleChooseFolder = async () => {
    if (!fsSupported) return;
    setFolderBusy(true);
    setFolderStatus(null);
    try {
      const handle = await pickWorkingFolder();
      onChangeWorkingFolderHandle?.(handle);
      setSavedFolderName(handle.name);
      const payload = buildCurrentPayload();
      await saveStudioToLocalFolder(handle, payload);
      const files = await listLocalFolderJsonFiles(handle);
      setLocalFiles(files);
      onMarkSynced();
      const msg = tr(language, {
        ru: `Папка «${handle.name}» подключена и файл ${LOCAL_WORKSPACE_FILE_NAME} сохранён.`,
        en: `Folder "${handle.name}" connected and ${LOCAL_WORKSPACE_FILE_NAME} saved.`,
        it: `Cartella "${handle.name}" collegata e ${LOCAL_WORKSPACE_FILE_NAME} salvato.`,
        es: `Carpeta "${handle.name}" conectada y ${LOCAL_WORKSPACE_FILE_NAME} guardado.`,
        de: `Ordner „${handle.name}“ verbunden und ${LOCAL_WORKSPACE_FILE_NAME} gespeichert.`,
      });
      setFolderStatus(msg);
      onToast?.(msg);
      refreshStorageUsage();
    } catch (err) {
      const name = (err as Error)?.name || '';
      if (name !== 'AbortError') {
        const msg = tr(language, {
          ru: 'Не удалось выбрать локальную папку (возможно, браузер ограничивает прямой доступ — используйте экспорт JSON).',
          en: 'Failed to open local folder picker — use JSON backup export instead.',
          it: 'Impossibile selezionare la cartella locale — usa il backup JSON.',
          es: 'No se pudo abrir la carpeta local — usa la exportación JSON.',
          de: 'Lokaler Ordner konnte nicht gewählt werden — nutzen Sie den JSON-Export.',
        });
        setFolderStatus(msg);
        onToast?.(msg);
      }
    } finally {
      setFolderBusy(false);
    }
  };

  const handleReconnectSavedFolder = async () => {
    setFolderBusy(true);
    setFolderStatus(null);
    try {
      const saved = await getSavedWorkingFolderHandle();
      if (!saved) {
        await handleChooseFolder();
        return;
      }
      const ok = await verifyFolderPermission(saved, true);
      if (!ok) {
        setFolderStatus(
          tr(language, {
            ru: 'Доступ к папке не подтверждён.',
            en: 'Folder permission was not granted.',
            it: 'Permesso alla cartella negato.',
            es: 'Permiso de carpeta denegado.',
            de: 'Ordnerzugriff verweigert.',
          })
        );
        return;
      }
      onChangeWorkingFolderHandle?.(saved);
      setSavedFolderName(saved.name);
      const files = await listLocalFolderJsonFiles(saved);
      setLocalFiles(files);
    } finally {
      setFolderBusy(false);
    }
  };

  const handleSaveToFolderNow = async () => {
    if (!workingFolderHandle) return;
    setFolderBusy(true);
    setFolderStatus(null);
    try {
      const ok = await verifyFolderPermission(workingFolderHandle, true);
      if (!ok) {
        setFolderStatus(
          tr(language, {
            ru: 'Нет прав записи в выбранную папку.',
            en: 'Write permission denied for folder.',
            it: 'Permesso di scrittura negato.',
            es: 'Permiso de escritura denegado.',
            de: 'Schreibberechtigung verweigert.',
          })
        );
        return;
      }
      const payload = buildCurrentPayload();
      await saveStudioToLocalFolder(workingFolderHandle, payload);
      const files = await listLocalFolderJsonFiles(workingFolderHandle);
      setLocalFiles(files);
      onMarkSynced();
      const msg = tr(language, {
        ru: `Сохранено в папку «${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}»`,
        en: `Saved to "${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}"`,
        it: `Salvato in "${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}"`,
        es: `Guardado en "${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}"`,
        de: `Gespeichert in „${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}“`,
      });
      setFolderStatus(msg);
      onToast?.(msg);
    } catch {
      const msg = tr(language, {
        ru: 'Ошибка записи в папку. Выберите папку повторно.',
        en: 'Failed to write to folder. Reconnect folder.',
        it: 'Errore di scrittura nella cartella.',
        es: 'Error al escribir en la carpeta.',
        de: 'Fehler beim Schreiben in den Ordner.',
      });
      setFolderStatus(msg);
      onToast?.(msg);
    } finally {
      setFolderBusy(false);
    }
  };

  const handleLoadFromFolder = async (fileName = LOCAL_WORKSPACE_FILE_NAME) => {
    if (!workingFolderHandle) return;
    setFolderBusy(true);
    setFolderStatus(null);
    try {
      const okPerm = await verifyFolderPermission(workingFolderHandle, true);
      if (!okPerm) {
        setFolderStatus(
          tr(language, {
            ru: 'Нет прав чтения для выбранной папки.',
            en: 'Read permission denied for folder.',
            it: 'Permesso di lettura negato.',
            es: 'Permiso de lectura denegado.',
            de: 'Leseberechtigung verweigert.',
          })
        );
        return;
      }
      const raw = await loadStudioFromLocalFolder(workingFolderHandle, fileName);
      const ok = onImportRawStudioData(raw, `${workingFolderHandle.name}/${fileName}`);
      if (ok) {
        onMarkSynced();
        setFolderStatus(
          tr(language, {
            ru: `Данные загружены из «${workingFolderHandle.name}/${fileName}»`,
            en: `Loaded from "${workingFolderHandle.name}/${fileName}"`,
            it: `Caricato da "${workingFolderHandle.name}/${fileName}"`,
            es: `Cargado desde "${workingFolderHandle.name}/${fileName}"`,
            de: `Geladen aus „${workingFolderHandle.name}/${fileName}“`,
          })
        );
      }
    } catch {
      const msg = tr(language, {
        ru: `Файл ${fileName} не найден или повреждён в папке «${workingFolderHandle.name}».`,
        en: `${fileName} not found or unreadable in "${workingFolderHandle.name}".`,
        it: `${fileName} non trovato in "${workingFolderHandle.name}".`,
        es: `${fileName} no encontrado en "${workingFolderHandle.name}".`,
        de: `${fileName} wurde in „${workingFolderHandle.name}“ nicht gefunden.`,
      });
      setFolderStatus(msg);
      onToast?.(msg);
    } finally {
      setFolderBusy(false);
    }
  };

  const handleDisconnectFolder = async () => {
    await clearSavedWorkingFolderHandle();
    onChangeWorkingFolderHandle?.(null);
    onToggleAutoSaveFolder?.(false);
    setSavedFolderName(null);
    setLocalFiles([]);
    setFolderStatus(
      tr(language, {
        ru: 'Рабочая папка отключена.',
        en: 'Working folder disconnected.',
        it: 'Cartella di lavoro scollegata.',
        es: 'Carpeta de trabajo desconectada.',
        de: 'Arbeitsordner getrennt.',
      })
    );
  };

  return (
    <div className="space-y-4">
      {/* Local Working Folder Card */}
      <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-[var(--theme-accent-soft)] p-2.5 text-[var(--theme-accent)] shrink-0">
              <FolderSync className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Локальная рабочая папка на диске',
                  en: 'Local Working Folder on Disk',
                  it: 'Cartella di Lavoro Locale su Disco',
                  es: 'Carpeta de Trabajo Local en Disco',
                  de: 'Lokaler Arbeitsordner auf der Festplatte',
                })}
              </h2>
              <p className="mt-0.5 text-xs text-[#605E5C] leading-relaxed">
                {tr(language, {
                  ru: `Выберите папку на компьютере (в том числе синхронизируемую через Яндекс.Диск, iCloud или OneDrive) для автоматического сохранения файла ${LOCAL_WORKSPACE_FILE_NAME}.`,
                  en: `Pick a folder on your device (including any desktop sync folder) to automatically store ${LOCAL_WORKSPACE_FILE_NAME}.`,
                  it: `Scegli una cartella sul computer per salvare automaticamente il file ${LOCAL_WORKSPACE_FILE_NAME}.`,
                  es: `Elige una carpeta en tu equipo para guardar automáticamente el archivo ${LOCAL_WORKSPACE_FILE_NAME}.`,
                  de: `Wählen Sie einen lokalen Ordner auf Ihrem Gerät zum automatischen Speichern von ${LOCAL_WORKSPACE_FILE_NAME}.`,
                })}
              </p>
            </div>
          </div>

          {workingFolderHandle && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] shrink-0">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-mono">{workingFolderHandle.name}</span>
            </span>
          )}
        </div>

        {!fsSupported ? (
          <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-xs text-[#605E5C] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span>
              {tr(language, {
                ru: 'Прямой доступ к папке поддерживается в Chrome, Edge и Opera. В текущем браузере используйте скачивание JSON-копии.',
                en: 'Direct folder access is supported in Chrome, Edge, and Opera. In this browser, use JSON backup downloads below.',
                it: 'L’accesso diretto alla cartella è supportato in Chrome, Edge e Opera. Usa il download JSON.',
                es: 'El acceso directo a carpetas es compatible con Chrome, Edge y Opera. Usa la descarga JSON.',
                de: 'Direkter Ordnerzugriff wird in Chrome, Edge und Opera unterstützt. Nutzen Sie hier den JSON-Download.',
              })}
            </span>
            <button
              type="button"
              onClick={onExportLocalJsonFile}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Скачать JSON',
                  en: 'Download JSON',
                  it: 'Scarica JSON',
                  es: 'Descargar JSON',
                  de: 'JSON herunterladen',
                })}
              </span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {!workingFolderHandle && savedFolderName && (
                <button
                  type="button"
                  disabled={folderBusy}
                  onClick={() => void handleReconnectSavedFolder()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--theme-accent)] hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                >
                  <FolderSync className="h-3.5 w-3.5" />
                  <span>
                    {tr(language, {
                      ru: `Подключить «${savedFolderName}»`,
                      en: `Reconnect "${savedFolderName}"`,
                      it: `Ricollega "${savedFolderName}"`,
                      es: `Reconectar "${savedFolderName}"`,
                      de: `„${savedFolderName}“ verbinden`,
                    })}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={folderBusy}
                onClick={() => void handleChooseFolder()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>
                  {workingFolderHandle
                    ? tr(language, {
                        ru: 'Сменить папку',
                        en: 'Change folder',
                        it: 'Cambia cartella',
                        es: 'Cambiar carpeta',
                        de: 'Ordner wechseln',
                      })
                    : tr(language, {
                        ru: 'Выбрать рабочую папку',
                        en: 'Select working folder',
                        it: 'Seleziona cartella',
                        es: 'Seleccionar carpeta',
                        de: 'Arbeitsordner wählen',
                      })}
                </span>
              </button>

              {workingFolderHandle && (
                <>
                  <button
                    type="button"
                    disabled={folderBusy}
                    onClick={() => void handleSaveToFolderNow()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    <span>
                      {tr(language, {
                        ru: 'Сохранить сейчас',
                        en: 'Save now',
                        it: 'Salva ora',
                        es: 'Guardar ahora',
                        de: 'Jetzt speichern',
                      })}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={folderBusy}
                    onClick={() => void handleLoadFromFolder(LOCAL_WORKSPACE_FILE_NAME)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    <span>
                      {tr(language, {
                        ru: 'Загрузить из папки',
                        en: 'Load from folder',
                        it: 'Carica da cartella',
                        es: 'Cargar desde carpeta',
                        de: 'Aus Ordner laden',
                      })}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={folderBusy}
                    onClick={() => void handleDisconnectFolder()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-xs font-medium text-[#605E5C] hover:text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50 whitespace-nowrap"
                  >
                    <span>
                      {tr(language, {
                        ru: 'Отключить',
                        en: 'Disconnect',
                        it: 'Scollega',
                        es: 'Desconectar',
                        de: 'Trennen',
                      })}
                    </span>
                  </button>
                </>
              )}
            </div>

            {workingFolderHandle && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[#181917]">
                  <input
                    type="checkbox"
                    checked={autoSaveFolderEnabled}
                    onChange={(e) => onToggleAutoSaveFolder?.(e.target.checked)}
                    className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
                  />
                  <span>
                    {tr(language, {
                      ru: 'Автоматически сохранять изменения в рабочую папку',
                      en: 'Auto-save changes to working folder',
                      it: 'Salva automaticamente nella cartella di lavoro',
                      es: 'Guardar cambios automáticamente en la carpeta',
                      de: 'Änderungen automatisch im Arbeitsordner speichern',
                    })}
                  </span>
                </label>
                {lastFolderSyncAt && (
                  <span className="font-mono text-[11px] text-[#605E5C] tabular-nums">
                    {tr(language, {
                      ru: 'Синхронизация:',
                      en: 'Last sync:',
                      it: 'Ultimo salvataggio:',
                      es: 'Última sincronización:',
                      de: 'Letzte Speicherung:',
                    })}{' '}
                    {lastFolderSyncAt}
                  </span>
                )}
              </div>
            )}

            {localFiles.length > 0 && (
              <div className="rounded-lg border border-[#EAEAE6] divide-y divide-[#EDEBE9] bg-[#FAF9F8]">
                {localFiles.slice(0, 5).map((f) => (
                  <div
                    key={f.name}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                  >
                    <span className="font-mono text-[#181917] truncate">{f.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] text-[#605E5C] tabular-nums">
                        {formatBytes(f.sizeBytes)}
                      </span>
                      <button
                        type="button"
                        disabled={folderBusy}
                        onClick={() => void handleLoadFromFolder(f.name)}
                        className="rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
                      >
                        {tr(language, {
                          ru: 'Загрузить',
                          en: 'Load',
                          it: 'Carica',
                          es: 'Cargar',
                          de: 'Laden',
                        })}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {folderStatus && (
          <div className="text-xs text-[#323130] bg-[#FAF9F8] border border-[#EDEBE9] rounded-lg px-3 py-2">
            {folderStatus}
          </div>
        )}
      </section>

      {/* Browser Storage Usage */}
      <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
            <h2 className="text-sm font-semibold text-[#181917]">
              {tr(language, {
                ru: 'Локальное хранилище браузера',
                en: 'Browser Local Storage',
                it: 'Archivio Locale del Browser',
                es: 'Almacenamiento Local del Navegador',
                de: 'Lokaler Browser-Speicher',
              })}
            </h2>
          </div>
          <button
            type="button"
            onClick={refreshStorageUsage}
            className="inline-flex items-center gap-1 rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1 text-[11px] font-medium text-[#605E5C] hover:text-[#181917]"
          >
            <RefreshCw className="h-3 w-3" />
            <span>
              {tr(language, {
                ru: 'Обновить',
                en: 'Refresh',
                it: 'Aggiorna',
                es: 'Actualizar',
                de: 'Aktualisieren',
              })}
            </span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#605E5C] font-mono tabular-nums">
            <span>
              {tr(language, {
                ru: 'Данные мастерской:',
                en: 'Studio data:',
                it: 'Dati studio:',
                es: 'Datos del taller:',
                de: 'Atelierdaten:',
              })}{' '}
              <strong className="text-[#181917]">{formatBytes(storageStats.usedBytes)}</strong>
            </span>
            <span>
              {formatBytes(storageStats.usedBytes)} / {formatBytes(storageStats.quotaBytes)} (
              {storageStats.percentUsed}%)
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDEBE9]">
            <div
              className={`h-full rounded-full transition-all ${
                storageStats.isCritical
                  ? 'bg-[#DC2626]'
                  : storageStats.isHigh
                    ? 'bg-[#D97706]'
                    : 'bg-[var(--theme-accent)]'
              }`}
              style={{ width: `${Math.max(2, storageStats.percentUsed)}%` }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
