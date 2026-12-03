import {
  CheckCircle2,
  Database,
  Download,
  FolderOpen,
  FolderSync,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { tr } from '../data/i18n';
import type { AppLanguage } from '../types/perfume';
import {
  getBrowserStorageStats,
  requestPersistentStorage,
  type BrowserStorageStats,
} from '../utils/idbStorage';
import {
  clearSavedWorkingFolderHandle,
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
} from '../utils/localFolderSync';
import { STUDIO_STORAGE_KEY_LIST, type StudioBackupPayload } from '../utils/storage';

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
  const [storageStats, setStorageStats] = useState<BrowserStorageStats | null>(null);
  const [storageLoading, setStorageLoading] = useState(false);
  const [requestingPersist, setRequestingPersist] = useState(false);
  const fsSupported = isLocalFolderApiSupported();

  const refreshStorageUsage = useCallback(() => {
    setStorageLoading(true);
    void getBrowserStorageStats(STUDIO_STORAGE_KEY_LIST)
      .then((stats) => {
        setStorageStats(stats);
      })
      .finally(() => {
        setStorageLoading(false);
      });
  }, []);

  useEffect(() => {
    refreshStorageUsage();
  }, [refreshStorageUsage]);

  const handleRequestPersistentStorage = async () => {
    setRequestingPersist(true);
    try {
      const granted = await requestPersistentStorage();
      refreshStorageUsage();
      onToast?.(
        granted
          ? tr(language, {
              ru: 'Включена защита хранилища браузера от автоочистки.',
              en: 'Persistent browser storage protection enabled.',
              it: 'Protezione archivio persistente attivata.',
              es: 'Protección de almacenamiento persistente activada.',
              de: 'Schutz für dauerhaften Browser-Speicher aktiviert.',
            })
          : tr(language, {
              ru: 'Браузер пока не выдал постоянную квоту (часто выдаётся после установки как PWA или добавления в закладки).',
              en: 'Browser did not grant persistent storage yet (often granted after installing as a PWA or bookmarking).',
              it: 'Il browser non ha ancora concesso la memoria persistente.',
              es: 'El navegador aún no concedió almacenamiento persistente.',
              de: 'Der Browser hat dauerhaften Speicher noch nicht freigegeben.',
            })
      );
    } finally {
      setRequestingPersist(false);
    }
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

      {/* Browser Storage Usage (IndexedDB + Quota) */}
      <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {storageStats?.backend === 'indexeddb' ? (
              <Database className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
            ) : (
              <HardDrive className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
            )}
            <div>
              <h2 className="text-sm font-semibold text-[#181917]">
                {storageStats?.backend === 'indexeddb'
                  ? tr(language, {
                      ru: 'Хранилище браузера (IndexedDB)',
                      en: 'Browser Storage (IndexedDB)',
                      it: 'Archivio del Browser (IndexedDB)',
                      es: 'Almacenamiento del Navegador (IndexedDB)',
                      de: 'Browser-Speicher (IndexedDB)',
                    })
                  : tr(language, {
                      ru: 'Локальное хранилище браузера',
                      en: 'Browser Local Storage',
                      it: 'Archivio Locale del Browser',
                      es: 'Almacenamiento Local del Navegador',
                      de: 'Lokaler Browser-Speicher',
                    })}
              </h2>
              <p className="text-[11px] text-[#605E5C]">
                {storageStats?.backend === 'indexeddb'
                  ? tr(language, {
                      ru: 'Проекты, формулы, склад и библиотека хранятся в IndexedDB без жёсткого лимита 5 МБ.',
                      en: 'Projects, formulas, inventory, and library are stored in IndexedDB without the 5 MB localStorage ceiling.',
                      it: 'Progetti, formule, inventario e libreria sono salvati in IndexedDB senza il limite di 5 MB.',
                      es: 'Proyectos, fórmulas, inventario y biblioteca se guardan en IndexedDB sin el límite de 5 MB.',
                      de: 'Projekte, Formeln, Bestand und Bibliothek liegen in IndexedDB ohne 5-MB-Limit.',
                    })
                  : tr(language, {
                      ru: 'IndexedDB недоступна в текущем режиме браузера — используется резервное localStorage.',
                      en: 'IndexedDB is unavailable in this browser mode — using localStorage fallback.',
                      it: 'IndexedDB non disponibile — uso di localStorage come riserva.',
                      es: 'IndexedDB no disponible — usando localStorage de respaldo.',
                      de: 'IndexedDB nicht verfügbar — localStorage wird als Fallback verwendet.',
                    })}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={storageLoading}
            onClick={refreshStorageUsage}
            className="inline-flex items-center gap-1 rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1 text-[11px] font-medium text-[#605E5C] hover:text-[#181917] disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${storageLoading ? 'animate-spin' : ''}`} />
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

        {storageStats && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#605E5C] font-mono tabular-nums">
              <span>
                {tr(language, {
                  ru: 'Данные мастерской:',
                  en: 'Studio data:',
                  it: 'Dati studio:',
                  es: 'Datos del taller:',
                  de: 'Atelierdaten:',
                })}{' '}
                <strong className="text-[#181917]">{formatBytes(storageStats.studioDataBytes)}</strong>
              </span>
              <span>
                {tr(language, {
                  ru: 'Квота браузера:',
                  en: 'Browser quota:',
                  it: 'Quota browser:',
                  es: 'Cuota del navegador:',
                  de: 'Browser-Kontingent:',
                })}{' '}
                {formatBytes(storageStats.effectiveUsedBytes)} /{' '}
                {formatBytes(storageStats.effectiveQuotaBytes)} (
                {storageStats.percentUsed < 0.1 && storageStats.effectiveUsedBytes > 0
                  ? '<0.1'
                  : storageStats.percentUsed}
                %)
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
                style={{ width: `${Math.max(2, Math.min(100, storageStats.percentUsed))}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#605E5C]">
              <span className="font-mono tabular-nums">
                {tr(language, {
                  ru: 'Настройки интерфейса (localStorage):',
                  en: 'UI preferences (localStorage):',
                  it: 'Preferenze UI (localStorage):',
                  es: 'Preferencias UI (localStorage):',
                  de: 'UI-Einstellungen (localStorage):',
                })}{' '}
                {formatBytes(storageStats.localStorageBytes)}
              </span>

              {storageStats.persistSupported && (
                storageStats.persisted ? (
                  <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: 'Защищено от автоочистки',
                        en: 'Protected from auto-eviction',
                        it: 'Protetto da pulizia automatica',
                        es: 'Protegido contra borrado automático',
                        de: 'Vor automatischer Bereinigung geschützt',
                      })}
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={requestingPersist}
                    onClick={() => void handleRequestPersistentStorage()}
                    className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-[#FAF9F8] px-2 py-0.5 text-[11px] font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    <span>
                      {tr(language, {
                        ru: 'Запросить защиту от автоочистки',
                        en: 'Request persistent storage',
                        it: 'Richiedi archivio persistente',
                        es: 'Solicitar almacenamiento persistente',
                        de: 'Dauerhaften Speicher anfordern',
                      })}
                    </span>
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
