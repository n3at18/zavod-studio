import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Design } from '@open-codesign/shared';
import {
  createDesign,
  createSnapshot,
  type Database,
  deleteDesignForRollback,
  updateDesignWorkspace,
  upsertDesignFile,
} from '../snapshots-db.js';
import { renderInitialCarouselDraft } from './initial-draft.js';
import { readZavodPackage } from './package-reader.js';

export interface ZavodWorkspaceImportInput {
  db: Database;
  packageBuffer: Buffer | Uint8Array;
  /** Injectable for tests; production passes a dedicated Zavod Studio root. */
  workspaceRoot: string;
}

export interface ZavodWorkspaceImportResult {
  design: Design;
  workspacePath: string;
}

/**
 * Materialize a verified carousel into its own normal CoDesign workspace.
 *
 * The generated HTML is an initial snapshot rather than a disposable preview,
 * which means all existing Studio history and AI refinement flows work from the
 * first open. The package reader has already constrained every relative asset
 * path before this code writes to disk.
 */
export async function importZavodPackageToWorkspace(
  input: ZavodWorkspaceImportInput,
): Promise<ZavodWorkspaceImportResult> {
  const opened = await readZavodPackage(input.packageBuffer);
  const name = `Zavod carousel · ${opened.manifest.source.deckId}`;
  const created = createDesign(input.db, name);
  const workspacePath = path.join(input.workspaceRoot, created.id);

  try {
    const draft = renderInitialCarouselDraft(opened.manifest);
    await mkdir(input.workspaceRoot, { recursive: true });
    await mkdir(workspacePath, { recursive: false });
    await writeFile(path.join(workspacePath, 'index.html'), draft, 'utf8');
    await writeFile(
      path.join(workspacePath, 'zavod-carousel.json'),
      `${JSON.stringify(opened.manifest, null, 2)}\n`,
      'utf8',
    );
    for (const [assetPath, content] of opened.assets) {
      const destination = path.join(workspacePath, assetPath);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, content);
    }

    const design = updateDesignWorkspace(input.db, created.id, workspacePath, 'work-on-project');
    if (design === null) throw new Error('zavod_workspace_design_missing');

    upsertDesignFile(input.db, design.id, 'index.html', draft);
    upsertDesignFile(
      input.db,
      design.id,
      'zavod-carousel.json',
      `${JSON.stringify(opened.manifest, null, 2)}\n`,
    );
    createSnapshot(input.db, {
      designId: design.id,
      parentId: null,
      type: 'initial',
      prompt: 'Imported from Zavod',
      artifactType: 'html',
      artifactSource: draft,
      message: 'Zavod first draft',
    });
    return { design, workspacePath };
  } catch (cause) {
    await rm(workspacePath, { recursive: true, force: true });
    deleteDesignForRollback(input.db, created.id);
    throw cause;
  }
}
