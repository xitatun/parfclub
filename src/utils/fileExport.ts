import * as XLSX from 'xlsx';
import { isTauriRuntime } from './runtime';

// Сохранение файла: в настольной версии (Tauri) через системный диалог,
// в браузере — обычным скачиванием.
export async function saveBlobFile(blob: Blob, filename: string): Promise<boolean> {
  if (isTauriRuntime()) {
    const [{ save }, { writeFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ]);
    const path = await save({ title: 'Сохранить файл', defaultPath: filename });
    if (!path) return false;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    await writeFile(path, bytes);
    return true;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}

export function saveWorkbookFile(workbook: XLSX.WorkBook, filename: string): Promise<boolean> {
  const data = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const blob = new Blob([data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  return saveBlobFile(blob, filename);
}

export async function saveDataUrlFile(dataUrl: string, filename: string): Promise<boolean> {
  const blob = await (await fetch(dataUrl)).blob();
  return saveBlobFile(blob, filename);
}
