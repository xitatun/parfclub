// Модель данных студии «Дневник».

export interface DiaryTask {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export type DiaryAttachmentKind = 'image' | 'audio' | 'video' | 'file';

export interface DiaryAttachment {
  id: string;
  name: string;
  kind: DiaryAttachmentKind;
  mimeType: string;
  size: number;
  createdAt: number;
}

export interface DiaryDrawing {
  id: string;
  dataUrl: string;
  createdAt: number;
}

export interface DiaryNotebook {
  id: string;
  name: string;
}

export interface DiaryAnnotationPoint {
  x: number;
  y: number;
}

export interface DiaryAnnotationStroke {
  id: string;
  color: string;
  width: number;
  points: DiaryAnnotationPoint[];
}

export interface DiaryEntry {
  id: string;
  sectionId: string;
  title: string;
  content: string;
  contentHtml: string;
  tags: string[];
  annotations: DiaryAnnotationStroke[];
  createdAt: number;
  updatedAt: number;
  tasks: DiaryTask[];
  attachments: DiaryAttachment[];
  drawings: DiaryDrawing[];
}

export interface DiarySection {
  id: string;
  notebookId: string;
  name: string;
  color: string;
}

export type DiaryBoardCardKind = 'task' | 'note' | 'media';
export type DiaryBoardColumn = 'todo' | 'doing' | 'done';

export interface DiaryBoardCard {
  id: string;
  kind: DiaryBoardCardKind;
  title: string;
  column: DiaryBoardColumn;
  x: number;
  y: number;
  color?: string;
  linkedTaskId?: string;
  attachmentId?: string;
  entryId?: string;
  createdAt: number;
}

export interface DiaryWorkspace {
  version: 1;
  notebooks: DiaryNotebook[];
  sections: DiarySection[];
  entries: DiaryEntry[];
  quickTasks: DiaryTask[];
  quickNote: string;
  boardCards: DiaryBoardCard[];
  activeSectionId: string | null;
  activeEntryId: string | null;
}
