import { PxeEntity } from './formats/PxeParser';

export interface EditorSnapshot {
  tiles: Uint8Array;
  entities: PxeEntity[];
}

export class HistoryManager {
  private undoStack: EditorSnapshot[] = [];
  private redoStack: EditorSnapshot[] = [];
  private maxSteps: number;

  constructor(maxSteps = 50) {
    this.maxSteps = maxSteps;
  }

  private cloneSnapshot(tiles: Uint8Array, entities: PxeEntity[]): EditorSnapshot {
    return {
      tiles: new Uint8Array(tiles),
      entities: entities.map((e) => ({ ...e })),
    };
  }

  push(tiles: Uint8Array, entities: PxeEntity[]): void {
    this.undoStack.push(this.cloneSnapshot(tiles, entities));
    if (this.undoStack.length > this.maxSteps) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0; // Clear redo branch on new edit
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(currentTiles: Uint8Array, currentEntities: PxeEntity[]): EditorSnapshot | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(this.cloneSnapshot(currentTiles, currentEntities));
    return prev;
  }

  redo(currentTiles: Uint8Array, currentEntities: PxeEntity[]): EditorSnapshot | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(this.cloneSnapshot(currentTiles, currentEntities));
    return next;
  }

  clear(): void {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }
}
