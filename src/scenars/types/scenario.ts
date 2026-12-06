export type VariableType = 'boolean' | 'number' | 'string';

export interface GameVariable {
  id: string;
  key: string;
  label: string;
  type: VariableType;
  initialValue: string | number | boolean;
  description: string;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  color: string;
  avatarDataUrl?: string;
  ageOrTitle: string;
  motivation: string;
  secret: string;
  speechStyle: string;
  bio: string;
}

export type BlockType = 'narration' | 'dialogue' | 'effect' | 'note' | 'image';

export type ComparisonOperator = '==' | '!=' | '>' | '>=' | '<' | '<=';
export type EffectOperator = 'set' | 'add' | 'subtract';

export interface Condition {
  id: string;
  variableId: string;
  operator: ComparisonOperator;
  value: string;
}

export interface StateEffect {
  id: string;
  variableId: string;
  operator: EffectOperator;
  value: string;
}

export interface ScriptBlock {
  id: string;
  type: BlockType;
  text: string;
  characterId?: string;
  tone?: string;
  effect?: StateEffect;
  imageDataUrl?: string;
  imageWidth?: number;
}

export interface Choice {
  id: string;
  text: string;
  targetSceneId: string | null;
  isAutoContinue?: boolean;
  conditions: Condition[];
  effects: StateEffect[];
  lockedBehavior: 'hide' | 'disable';
  lockedHint?: string;
}

export type SceneRole = 'start' | 'scene' | 'ending';

export interface Scene {
  id: string;
  title: string;
  act: string;
  location: string;
  timeOfDay: string;
  role: SceneRole;
  summary: string;
  blocks: ScriptBlock[];
  choices: Choice[];
  position: { x: number; y: number };
  updatedAt: number;
}

export interface ProjectNoteSection {
  id: string;
  title: string;
  category: string;
  content: string;
  updatedAt: number;
}

export type ProjectReferenceKind = 'image' | 'link';

export interface ProjectReference {
  id: string;
  sectionId?: string;
  kind: ProjectReferenceKind;
  title: string;
  category: string;
  note: string;
  imageDataUrl?: string;
  url?: string;
  createdAt: number;
}

export type MediaKind = 'image' | 'audio' | 'video';

export interface ProjectMediaItem {
  id: string;
  name: string;
  kind: MediaKind;
  mimeType: string;
  size: number;
  createdAt: number;
  x: number;
  y: number;
  origin?: 'upload' | 'drop' | 'paste' | 'project';
  originRef?: string;
}

export interface ProjectBible {
  premise: string;
  worldLore: string;
  plotOutline: string;
  gameplayNotes: string;
  visualAudio: string;
  targetAudience: string;
  sections: ProjectNoteSection[];
  references?: ProjectReference[];
}

export interface Project {
  id: string;
  title: string;
  genre: string;
  logline: string;
  bible?: ProjectBible;
  createdAt: number;
  updatedAt: number;
  characters: Character[];
  variables: GameVariable[];
  scenes: Scene[];
  media?: ProjectMediaItem[];
}

export type WorkspaceTab =
  | 'overview'
  | 'script'
  | 'graph'
  | 'characters'
  | 'variables'
  | 'media'
  | 'playtest';

export interface DiagnosticIssue {
  id: string;
  severity: 'warning' | 'error';
  sceneId?: string;
  message: string;
}

export interface DocumentSettings {
  fontFamily: 'serif' | 'sans' | 'mono';
  fontSize: number;
  lineHeight: number;
  textAlign: 'left' | 'justify';
  zoom: number;
  viewMode: 'single' | 'all';
  showRuler: boolean;
  showSidebar: boolean;
  showInspector: boolean;
}

