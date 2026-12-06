import { useEffect, useMemo, useState } from 'react';
import { CharacterBible } from './components/CharacterBible';
import { ExportModal } from './components/ExportModal';
import { PlaytestView } from './components/PlaytestView';
import { MediaBoard } from './components/MediaBoard';
import { ProjectOverview } from './components/ProjectOverview';
import { SceneSidebar, LeftDrawerTab } from './components/SceneSidebar';
import { ScriptEditor } from './components/ScriptEditor';
import { StoryGraph } from './components/StoryGraph';
import { TopBar } from './components/TopBar';
import { VariableManager } from './components/VariableManager';
import { HubSection, WorkspaceHubModal } from './components/WorkspaceHubModal';
import { analyzeProject } from './data/sampleProject';
import { useScenarioStore } from './hooks/useScenarioStore';
import { useWorkspaceFolder } from './hooks/useWorkspaceFolder';
import { DocumentSettings, WorkspaceTab } from './types/scenario';

const DOC_SETTINGS_KEY = 'scenarium_doc_settings_v3';

const DEFAULT_DOC_SETTINGS: DocumentSettings = {
  fontFamily: 'serif',
  fontSize: 16,
  lineHeight: 1.65,
  textAlign: 'left',
  zoom: 100,
  viewMode: 'single',
  showRuler: true,
  showSidebar: true,
  showInspector: false,
};

function loadDocSettings(): DocumentSettings {
  try {
    const raw = localStorage.getItem(DOC_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_DOC_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // fallback
  }
  return DEFAULT_DOC_SETTINGS;
}

export interface ScenarsAppProps {
  darkMode: boolean;
  onToggleDarkMode: (dark: boolean) => void;
  studioName?: string;
  onReturnToStudio: () => void;
  onOpenDiary?: () => void;
  onOpenDoska?: () => void;
}

export function ScenarsApp({
  darkMode,
  onToggleDarkMode,
  studioName,
  onReturnToStudio,
  onOpenDiary,
  onOpenDoska,
}: ScenarsAppProps) {
  const store = useScenarioStore();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('script');
  const [leftDrawerTab, setLeftDrawerTab] = useState<LeftDrawerTab>('outline');
  const [selectedSceneId, setSelectedSceneIdState] = useState<string | null>(
    () => store.savedSelectedSceneId ?? store.activeProject.scenes[0]?.id ?? null
  );
  const [playtestStartSceneId, setPlaytestStartSceneId] = useState<string | null>(null);
  const [showHubModal, setShowHubModal] = useState(false);
  const [hubInitialSection, setHubInitialSection] = useState<HubSection>('home');
  const [showExportModal, setShowExportModal] = useState(false);
  const [docSettings, setDocSettings] = useState<DocumentSettings>(loadDocSettings);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        store.undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        store.redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store.undo, store.redo]);

  const setSelectedSceneId = (sceneId: string | null) => {
    setSelectedSceneIdState(sceneId);
    store.setSelectedSceneForActiveProject(sceneId);
  };

  const folder = useWorkspaceFolder({
    workspace: store.workspace,
    activeProject: store.activeProject,
    onOpenProjectJson: (jsonText, mode) => {
      const res = store.importProjectFromJSON(jsonText, mode);
      if (res.ok && res.project) {
        setSelectedSceneId(res.project.scenes[0]?.id ?? null);
        setActiveTab('script');
      }
      return res;
    },
    onRestoreWorkspace: (payload) => {
      store.replaceWorkspace(payload);
      const nextProj =
        payload.projects.find((p) => p.id === payload.activeProjectId) ?? payload.projects[0];
      setSelectedSceneIdState(nextProj?.scenes[0]?.id ?? null);
      setActiveTab('script');
    },
  });

  useEffect(() => {
    try {
      localStorage.setItem(DOC_SETTINGS_KEY, JSON.stringify(docSettings));
    } catch {
      // ignore
    }
  }, [docSettings]);

  // Intercept Ctrl+S / Cmd+S to trigger immediate save and Ctrl+K / Cmd+K to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        store.saveNow();
        if (folder.status === 'connected') {
          void folder.syncFolderNow();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setLeftDrawerTab('search');
        setDocSettings((prev) => ({ ...prev, showSidebar: true }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [store.saveNow, folder.status, folder.syncFolderNow]);

  // Keep selected scene valid when switching or modifying projects
  useEffect(() => {
    const exists = store.activeProject.scenes.some((s) => s.id === selectedSceneId);
    if (!exists) {
      const restored =
        store.savedSelectedSceneId &&
        store.activeProject.scenes.some((s) => s.id === store.savedSelectedSceneId)
          ? store.savedSelectedSceneId
          : null;
      const start =
        store.activeProject.scenes.find((s) => s.role === 'start') ??
        store.activeProject.scenes[0] ??
        null;
      setSelectedSceneIdState(restored ?? start?.id ?? null);
    }
  }, [store.activeProject, store.savedSelectedSceneId, selectedSceneId]);

  const issues = useMemo(
    () => analyzeProject(store.activeProject),
    [store.activeProject]
  );

  const selectedScene =
    store.activeProject.scenes.find((s) => s.id === selectedSceneId) ??
    store.activeProject.scenes[0] ??
    null;

  const handleOpenSceneInEditor = (sceneId: string) => {
    setSelectedSceneId(sceneId);
    setActiveTab('script');
  };

  const handlePlaytestFromScene = (sceneId: string) => {
    setPlaytestStartSceneId(sceneId);
    setActiveTab('playtest');
  };

  const handleUpdateDocSettings = (patch: Partial<DocumentSettings>) => {
    setDocSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleQuickAddScene = () => {
    const created = store.addScene({ act: selectedScene?.act || 'Акт I' });
    setSelectedSceneId(created.id);
    if (activeTab !== 'script' && activeTab !== 'graph') {
      setActiveTab('script');
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#EAE9E7] text-[#252423]">
      <TopBar
        activeTab={activeTab}
        hubOpen={showHubModal}
        projectTitle={store.activeProject.title}
        studioName={studioName}
        darkMode={darkMode}
        scenesCount={store.activeProject.scenes.length}
        charactersCount={store.activeProject.characters.length}
        variablesCount={store.activeProject.variables.length}
        mediaCount={store.activeProject.media?.length ?? 0}
        issues={issues}
        docSettings={docSettings}
        saveStatus={store.saveStatus}
        lastSavedAt={store.lastSavedAt}
        folderName={folder.folderName}
        folderStatus={folder.status}
        onToggleDarkMode={() => onToggleDarkMode(!darkMode)}
        onTabChange={(tab) => {
          if (tab === 'playtest') setPlaytestStartSceneId(null);
          setActiveTab(tab);
        }}
        onOpenHub={(section = 'home') => {
          setHubInitialSection(section);
          setShowHubModal((prev) => (prev && hubInitialSection === section ? false : true));
        }}
        onOpenExport={() => setShowExportModal(true)}
        onOpenSearch={() => {
          setLeftDrawerTab('search');
          handleUpdateDocSettings({ showSidebar: true });
        }}
        onAddScene={handleQuickAddScene}
        onSelectScene={setSelectedSceneId}
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        onUndo={store.undo}
        onRedo={store.redo}
        onSaveNow={() => {
          store.saveNow();
          if (folder.status === 'connected') {
            void folder.syncFolderNow();
          }
        }}
        onUpdateDocSettings={handleUpdateDocSettings}
        onResetDocSettings={() => setDocSettings(DEFAULT_DOC_SETTINGS)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <SceneSidebar
          projects={store.projects}
          activeProject={store.activeProject}
          selectedSceneId={selectedScene?.id ?? null}
          issues={issues}
          isOpen={docSettings.showSidebar}
          drawerTab={leftDrawerTab}
          onChangeDrawerTab={setLeftDrawerTab}
          onToggleOpen={(open) => handleUpdateDocSettings({ showSidebar: open })}
          onSelectProject={(projectId) => {
            store.selectProject(projectId);
            setPlaytestStartSceneId(null);
          }}
          onCreateProject={(title, genre) => {
            const created = store.createProject(title, genre);
            setSelectedSceneId(created.scenes[0]?.id ?? null);
            setActiveTab('script');
          }}
          onDeleteProject={store.deleteProject}
          onUpdateProjectMeta={store.updateProjectMeta}
          onSelectScene={(sceneId) => {
            setSelectedSceneId(sceneId);
            if (activeTab !== 'script' && activeTab !== 'graph') {
              setActiveTab('script');
            }
          }}
          onAddScene={handleQuickAddScene}
        />

        <main className="flex-1 flex min-w-0 overflow-hidden">
          {activeTab === 'overview' && (
            <ProjectOverview
              project={store.activeProject}
              onUpdateProjectMeta={store.updateProjectMeta}
              onUpdateProjectBible={store.updateProjectBible}
              onAddNoteSection={store.addProjectNoteSection}
              onUpdateNoteSection={store.updateProjectNoteSection}
              onDeleteNoteSection={store.deleteProjectNoteSection}
              onMoveNoteSection={store.moveProjectNoteSection}
              onAddReference={store.addProjectReference}
              onUpdateReference={store.updateProjectReference}
              onDeleteReference={store.deleteProjectReference}
              onOpenScript={() => setActiveTab('script')}
              onOpenExport={() => setShowExportModal(true)}
              onDeleteProject={() => store.deleteProject(store.activeProject.id)}
            />
          )}

          {activeTab === 'script' && (
            <ScriptEditor
              project={store.activeProject}
              scene={selectedScene}
              issues={issues}
              docSettings={docSettings}
              saveStatus={store.saveStatus}
              lastSavedAt={store.lastSavedAt}
              saveError={store.saveError}
              folderName={folder.folderName}
              folderConnected={folder.status === 'connected' || folder.status === 'syncing'}
              onSaveNow={() => {
                store.saveNow();
                if (folder.status === 'connected') {
                  void folder.syncFolderNow();
                }
              }}
              onOpenFolderHub={() => {
                setHubInitialSection('folder');
                setShowHubModal(true);
              }}
              onOpenExport={() => setShowExportModal(true)}
              onUpdateDocSettings={handleUpdateDocSettings}
              onSelectScene={setSelectedSceneId}
              onAddScene={store.addScene}
              onUpdateScene={store.updateScene}
              onDeleteScene={store.deleteScene}
              onAddBlock={store.addBlock}
              onUpdateBlock={store.updateBlock}
              onDeleteBlock={store.deleteBlock}
              onMoveBlock={store.moveBlock}
              onAddChoice={store.addChoice}
              onUpdateChoice={store.updateChoice}
              onDeleteChoice={store.deleteChoice}
              onPlaytestFromScene={handlePlaytestFromScene}
            />
          )}

          {activeTab === 'graph' && (
            <StoryGraph
              project={store.activeProject}
              selectedSceneId={selectedScene?.id ?? null}
              issues={issues}
              onSelectScene={setSelectedSceneId}
              onEditScene={handleOpenSceneInEditor}
              onPlaytestFromScene={handlePlaytestFromScene}
              onUpdateScenePosition={(sceneId, position) =>
                store.updateScene(sceneId, { position })
              }
              onAddScene={store.addScene}
              onAutoLayout={store.autoLayoutScenes}
            />
          )}

          {activeTab === 'characters' && (
            <CharacterBible
              project={store.activeProject}
              onAddCharacter={store.addCharacter}
              onUpdateCharacter={store.updateCharacter}
              onDeleteCharacter={store.deleteCharacter}
              onJumpToScene={handleOpenSceneInEditor}
            />
          )}

          {activeTab === 'variables' && (
            <VariableManager
              project={store.activeProject}
              onAddVariable={store.addVariable}
              onUpdateVariable={store.updateVariable}
              onDeleteVariable={store.deleteVariable}
            />
          )}

          {activeTab === 'media' && (
            <MediaBoard
              project={store.activeProject}
              selectedSceneId={selectedSceneId}
              onAddMediaItems={store.addMediaItems}
              onUpdateMediaItem={store.updateMediaItem}
              onDeleteMediaItem={store.deleteMediaItem}
              onInsertImageToScene={(sceneId, dataUrl, name) =>
                store.addBlock(sceneId, 'image', undefined, {
                  imageDataUrl: dataUrl,
                  text: name,
                  imageWidth: 85,
                })
              }
            />
          )}

          {activeTab === 'playtest' && (
            <PlaytestView
              project={store.activeProject}
              initialSceneId={playtestStartSceneId}
              onEditScene={handleOpenSceneInEditor}
            />
          )}
        </main>
      </div>

      {showHubModal && (
        <WorkspaceHubModal
          initialSection={hubInitialSection}
          projects={store.projects}
          activeProject={store.activeProject}
          issues={issues}
          docSettings={docSettings}
          darkMode={darkMode}
          saveStatus={store.saveStatus}
          lastSavedAt={store.lastSavedAt}
          saveError={store.saveError}
          studioName={studioName}
          onReturnToStudio={() => {
            setShowHubModal(false);
            onReturnToStudio();
          }}
          onOpenDiary={
            onOpenDiary
              ? () => {
                  setShowHubModal(false);
                  onOpenDiary();
                }
              : undefined
          }
          onOpenDoska={
            onOpenDoska
              ? () => {
                  setShowHubModal(false);
                  onOpenDoska();
                }
              : undefined
          }
          folder={{
            supportsNativePicker: folder.supportsNativePicker,
            folderName: folder.folderName,
            status: folder.status,
            autoSync: folder.autoSync,
            onSetAutoSync: folder.setAutoSync,
            lastSyncedAt: folder.lastSyncedAt,
            folderFiles: folder.folderFiles,
            isFallbackFolder: folder.isFallbackFolder,
            folderNotice: folder.folderNotice,
            folderError: folder.folderError,
            snapshots: folder.snapshots,
            onChooseWorkingFolder: folder.chooseWorkingFolder,
            onReconnectFolderPermission: folder.reconnectFolderPermission,
            onDisconnectWorkingFolder: folder.disconnectWorkingFolder,
            onSyncFolderNow: folder.syncFolderNow,
            onOpenFileFromWorkingFolder: folder.openFileFromWorkingFolder,
            onLoadFilesFromFallbackFolder: folder.loadFilesFromFallbackFolder,
            onCreateManualSnapshot: folder.createManualSnapshot,
            onRestoreFromSnapshot: folder.restoreFromSnapshot,
            onRemoveSnapshot: folder.removeSnapshot,
            onSaveActiveProjectToDisk: folder.saveActiveProjectToDisk,
          }}
          onClose={() => setShowHubModal(false)}
          onSelectProject={(projectId) => {
            store.selectProject(projectId);
            setPlaytestStartSceneId(null);
          }}
          onCreateProject={(title, genre, logline) => {
            const created = store.createProject(title, genre, logline);
            setSelectedSceneId(created.scenes[0]?.id ?? null);
            setActiveTab('script');
          }}
          onDuplicateProject={(projectId) => {
            const cloned = store.duplicateProject(projectId);
            if (cloned) {
              setSelectedSceneId(cloned.scenes[0]?.id ?? null);
            }
          }}
          onDeleteProject={store.deleteProject}
          onUpdateProjectMeta={store.updateProjectMeta}
          onImportProject={(jsonText) => {
            const res = store.importProjectFromJSON(jsonText);
            if (res.ok && res.project) {
              setSelectedSceneId(res.project.scenes[0]?.id ?? null);
              setActiveTab('script');
            }
            return res;
          }}
          onOpenExport={() => setShowExportModal(true)}
          onOpenOverview={() => setActiveTab('overview')}
          onOpenTab={(tab) => {
            if (tab === 'playtest') setPlaytestStartSceneId(null);
            setActiveTab(tab);
          }}
          onSelectScene={setSelectedSceneId}
          onOpenSearch={() => {
            setLeftDrawerTab('search');
            handleUpdateDocSettings({ showSidebar: true });
          }}
          onSaveNow={() => {
            store.saveNow();
            if (folder.status === 'connected') {
              void folder.syncFolderNow();
            }
          }}
          onToggleDarkMode={onToggleDarkMode}
          onUpdateDocSettings={handleUpdateDocSettings}
          onResetDocSettings={() => setDocSettings(DEFAULT_DOC_SETTINGS)}
        />
      )}

      {showExportModal && (
        <ExportModal
          project={store.activeProject}
          onClose={() => setShowExportModal(false)}
          onImportProject={(jsonText) => {
            const res = store.importProjectFromJSON(jsonText);
            if (res.ok && res.project) {
              setSelectedSceneId(res.project.scenes[0]?.id ?? null);
              setActiveTab('script');
            }
            return res;
          }}
        />
      )}
    </div>
  );
}

export default ScenarsApp;
