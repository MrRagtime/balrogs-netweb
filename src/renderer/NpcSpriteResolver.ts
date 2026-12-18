import { NpcTableEntry } from '../core/formats/NpcTblParser';
import { StageEntry } from '../core/formats/StageTblParser';
import { EntityInfoEntry } from '../core/formats/EntityInfoParser';

export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ResolvedSheet {
  filename: string;
  canvas: HTMLCanvasElement;
}

export class NpcSpriteResolver {
  // Keys are "<campaignId>:<filename>" (e.g. "main:NpcSym.1.png" or "bossattack:NpcMaze.1.png")
  private sheets: Map<string, HTMLCanvasElement>;
  private npcTable: NpcTableEntry[];
  private entityInfo: Map<number, EntityInfoEntry>;
  private campaignId: string;

  constructor(
    sheets: Map<string, HTMLCanvasElement>,
    npcTable: NpcTableEntry[],
    entityInfo: Map<number, EntityInfoEntry> = new Map(),
    campaignId = 'main'
  ) {
    this.sheets = sheets;
    this.npcTable = npcTable;
    this.entityInfo = entityInfo;
    this.campaignId = campaignId;
  }

  private searchInCampaign(targetCampaign: string, targetStem: string): ResolvedSheet | null {
    let fallback: ResolvedSheet | null = null;

    for (const [key, canvas] of this.sheets) {
      const sep = key.indexOf(':');
      const cid = sep !== -1 ? key.slice(0, sep) : 'main';
      const filename = sep !== -1 ? key.slice(sep + 1) : key;
      if (cid !== targetCampaign) continue;

      const stem = filename
        .replace(/\.[^.]+$/, '')
        .replace(/\.\d+$/, '')
        .toLowerCase();

      if (stem === targetStem) {
        if (/\.1\.[^.]+$/i.test(filename)) {
          return { filename, canvas };
        }
        if (!fallback) {
          fallback = { filename, canvas };
        }
      }
    }

    return fallback;
  }

  private findSheetExact(sheetName: string): ResolvedSheet | null {
    if (!sheetName || sheetName === '0' || sheetName.toLowerCase() === 'npc0') return null;
    const target = sheetName.toLowerCase();

    // 1. Check active expansion first
    if (this.campaignId !== 'main') {
      const expMatch = this.searchInCampaign(this.campaignId, target);
      if (expMatch) return expMatch;
    }

    // 2. Fallback to base "main" game assets
    return this.searchInCampaign('main', target);
  }

  private findNpcSheetByStem(stem: string): ResolvedSheet | null {
    if (!stem || stem === '0') return null;
    return this.findSheetExact(`Npc${stem}`);
  }

  public resolveSheetWithName(
    npcType: number,
    stageMeta?: StageEntry | null
  ): ResolvedSheet | null {
    const info = this.entityInfo.get(npcType);

    if (info?.sheetName) {
      const explicit = this.findSheetExact(info.sheetName);
      if (explicit) return explicit;
    }

    const entry = this.npcTable[npcType];
    const surfaceId = info?.tileset ?? entry?.tileset;
    if (surfaceId === undefined) return null;

    switch (surfaceId) {
      case 20:
        return this.findNpcSheetByStem('Sym');
      case 21:
        return this.findNpcSheetByStem('Regu');
      case 22:
        return stageMeta ? this.findNpcSheetByStem(stageMeta.npcSheet1) : null;
      case 23:
        return stageMeta ? this.findNpcSheetByStem(stageMeta.npcSheet2) : null;
      default:
        return null;
    }
  }

  public resolveSheet(npcType: number, stageMeta?: StageEntry | null): HTMLCanvasElement | null {
    return this.resolveSheetWithName(npcType, stageMeta)?.canvas ?? null;
  }

  public drawEntitySprite(
    ctx: CanvasRenderingContext2D,
    npcType: number,
    tileX: number,
    tileY: number,
    zoom: number,
    baseTileSize: number,
    stageMeta?: StageEntry | null
  ): boolean {
    const rect = this.entityInfo.get(npcType)?.rect;
    if (!rect || rect.w <= 0 || rect.h <= 0) return false;

    const entry = this.npcTable[npcType];
    const resolved = this.resolveSheetWithName(npcType, stageMeta);
    if (!resolved) return false;

    const { filename, canvas: sheet } = resolved;

    // Remastered CS+ sheets end in ".1.<ext>" (2x HD) or are >= 512px wide; ".0.<ext>" is Classic (1x)
    const isClassicDot0 = /\.0\.[^.]+$/i.test(filename);
    const is2xSheet = !isClassicDot0 && (/\.1\.[^.]+$/i.test(filename) || sheet.width >= 512);
    const sheetScale = is2xSheet ? 2 : 1;

    const left = entry ? entry.displayBox.left : Math.floor(rect.w / 2);
    const top = entry ? entry.displayBox.top : Math.floor(rect.h / 2);
    const centerX = tileX * 16 + 8;
    const centerY = tileY * 16 + 8;

    const tileScale = zoom * (baseTileSize / 16);
    const drawX = (centerX - left) * tileScale;
    const drawY = (centerY - top) * tileScale;
    const drawW = rect.w * tileScale;
    const drawH = rect.h * tileScale;

    ctx.drawImage(
      sheet,
      rect.x * sheetScale,
      rect.y * sheetScale,
      rect.w * sheetScale,
      rect.h * sheetScale,
      Math.round(drawX),
      Math.round(drawY),
      Math.round(drawW),
      Math.round(drawH)
    );

    return true;
  }
}
