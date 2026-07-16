import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Design } from '@open-codesign/shared';
import type { BrowserWindow, OpenDialogOptions } from 'electron';
import { app, dialog, ipcMain } from '../electron-runtime.js';
import type { Database } from '../snapshots-db.js';
import { importZavodPackageToWorkspace } from './workspace-import.js';

export type OpenZavodPackageResult =
  | { status: 'cancelled' }
  | { status: 'imported'; design: Design };

export interface RegisterZavodPackageIpcInput {
  db: Database;
  getMainWindow: () => BrowserWindow | null;
  /** Injectable in tests; production keeps imported designs in Documents. */
  workspaceRoot?: string;
}

function defaultWorkspaceRoot(): string {
  return path.join(app.getPath('documents'), 'Zavod Studio');
}

/**
 * A tiny, permissioned bridge: the renderer may ask to choose a package but
 * receives only the newly created design metadata—never an arbitrary path or
 * filesystem handle.
 */
export function registerZavodPackageIpc(input: RegisterZavodPackageIpcInput): void {
  ipcMain.handle('zavod:v1:open-package', async (): Promise<OpenZavodPackageResult> => {
    const options: OpenDialogOptions = {
      title: 'Open Zavod carousel',
      properties: ['openFile'],
      filters: [{ name: 'Zavod carousel', extensions: ['zip'] }],
    };
    const mainWindow = input.getMainWindow();
    const selected = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options);
    const filePath = selected.filePaths[0];
    if (selected.canceled || filePath === undefined) return { status: 'cancelled' };

    const imported = await importZavodPackageToWorkspace({
      db: input.db,
      packageBuffer: await readFile(filePath),
      workspaceRoot: input.workspaceRoot ?? defaultWorkspaceRoot(),
    });
    return { status: 'imported', design: imported.design };
  });
}
