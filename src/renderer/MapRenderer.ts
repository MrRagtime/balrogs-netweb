import { PxmMap } from '../core/formats/PxmParser';
import { PxeEntity } from '../core/formats/PxeParser';
import { StageEntry } from '../core/formats/StageTblParser';
import { EntityInfoEntry } from '../core/formats/EntityInfoParser';
import { NpcSpriteResolver } from './NpcSpriteResolver';

export interface RenderOptions {
  zoom: number;
  showGrid: boolean;
  showTileTypes?: boolean;
  showBackground?: boolean;
  showEntityBoxes?: boolean;
  showEntitySprites?: boolean;
  showEntityNames?: boolean;
  background?: HTMLCanvasElement | null;
  pxa?: Uint8Array | null;
  tileSize?: number;
  hoveredTile?: { x: number; y: number } | null;
  rectPreview?: { x1: number; y1: number; x2: number; y2: number } | null;
  selectedEntityIndex?: number | null;
  spriteResolver?: NpcSpriteResolver | null;
  entityInfo?: Map<number, EntityInfoEntry>;
  stageMeta?: StageEntry | null;
}

function getPxaStyle(attr: number): { color: string; label: string } | null {
  if (attr === 0x00) return null;
  if (attr === 0x41 || attr === 0x43 || attr === 0x44 || attr === 0x61 || attr === 0x64) {
    return { color: 'rgba(244, 67, 54, 0.45)', label: 'SOL' };
  }
  if (attr === 0x42) {
    return { color: 'rgba(255, 23, 68, 0.60)', label: 'SPK' };
  }
  if (attr >= 0x50 && attr <= 0x57) {
    return { color: 'rgba(255, 152, 0, 0.45)', label: 'SLP' };
  }
  if (attr === 0x02 || (attr >= 0x60 && attr <= 0x77) || (attr >= 0xa0 && attr <= 0xa3)) {
    return { color: 'rgba(33, 150, 243, 0.40)', label: 'WTR' };
  }
  if (attr === 0x40 || attr === 0x46) {
    return { color: 'rgba(156, 39, 176, 0.35)', label: 'FG' };
  }
  return {
    color: 'rgba(255, 235, 59, 0.35)',
    label: attr.toString(16).toUpperCase().padStart(2, '0'),
  };
}

export class MapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D canvas context');
    this.ctx = context;
  }

  render(
    map: PxmMap,
    tileset: HTMLCanvasElement | null,
    entities: PxeEntity[],
    options: RenderOptions
  ): void {
    const baseTile = options.tileSize ?? 16;
    const scaledTile = baseTile * options.zoom;

    this.canvas.width = map.width * scaledTile;
    this.canvas.height = map.height * scaledTile;
    this.canvas.style.imageRendering = 'pixelated';

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // 0. Base fill + Tiled Stage Background
    ctx.fillStyle = '#0a0a0e';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const hideBg = options.stageMeta?.scrollType === 3 || options.stageMeta?.scrollType === 4;
    if ((options.showBackground ?? true) && options.background && !hideBg) {
      const bg = options.background;
      const bgScale = (baseTile >= 32 && bg.width < 512 ? 2 : 1) * options.zoom;
      const drawW = bg.width * bgScale;
      const drawH = bg.height * bgScale;

      if (drawW > 0 && drawH > 0) {
        for (let by = 0; by < this.canvas.height; by += drawH) {
          for (let bx = 0; bx < this.canvas.width; bx += drawW) {
            ctx.drawImage(bg, bx, by, drawW, drawH);
          }
        }
      }
    }

    const tilesPerRow = tileset ? Math.floor(tileset.width / baseTile) : 16;

    // 1. Tiles + Optional PXA Tile Types
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tileId = map.tiles[y * map.width + x];
        const destX = x * scaledTile;
        const destY = y * scaledTile;

        if (tileId !== 0) {
          if (tileset) {
            const srcX = (tileId % tilesPerRow) * baseTile;
            const srcY = Math.floor(tileId / tilesPerRow) * baseTile;
            ctx.drawImage(
              tileset,
              srcX,
              srcY,
              baseTile,
              baseTile,
              destX,
              destY,
              scaledTile,
              scaledTile
            );
          } else {
            ctx.fillStyle = '#3a4a6b';
            ctx.fillRect(destX, destY, scaledTile, scaledTile);
          }
        }

        if (options.showTileTypes && options.pxa) {
          const attr = options.pxa[tileId] ?? 0;
          const style = getPxaStyle(attr);
          if (style) {
            ctx.fillStyle = style.color;
            ctx.fillRect(destX, destY, scaledTile, scaledTile);

            if (options.zoom >= 2) {
              ctx.fillStyle = '#ffffff';
              ctx.font = `${Math.max(9, 6 * options.zoom)}px monospace`;
              ctx.textBaseline = 'bottom';
              ctx.fillText(style.label, destX + 2, destY + scaledTile - 1);
            }
          }
        }
      }
    }

    // 2. Grid
    if (options.showGrid && options.zoom >= 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= map.width; x++) {
        ctx.moveTo(x * scaledTile + 0.5, 0);
        ctx.lineTo(x * scaledTile + 0.5, this.canvas.height);
      }
      for (let y = 0; y <= map.height; y++) {
        ctx.moveTo(0, y * scaledTile + 0.5);
        ctx.lineTo(this.canvas.width, y * scaledTile + 0.5);
      }
      ctx.stroke();
    }

    // 3. Entities (Sprites, Boxes, and Names)
    const showBoxes = options.showEntityBoxes ?? true;
    const showSprites = options.showEntitySprites ?? true;
    const showNames = options.showEntityNames ?? true;

    if (showBoxes || showSprites || showNames) {
      ctx.font = `${Math.max(9, 6 * options.zoom)}px Tahoma, monospace`;
      ctx.textBaseline = 'top';

      entities.forEach((ent, index) => {
        const isSelected = index === options.selectedEntityIndex;
        const ex = ent.x * scaledTile;
        const ey = ent.y * scaledTile;

        let drewSprite = false;
        if (showSprites && options.spriteResolver) {
          drewSprite = options.spriteResolver.drawEntitySprite(
            ctx,
            ent.npcType,
            ent.x,
            ent.y,
            options.zoom,
            baseTile,
            options.stageMeta
          );
        }

        if (showBoxes || isSelected) {
          if (!drewSprite) {
            ctx.fillStyle = isSelected ? 'rgba(255, 193, 7, 0.35)' : 'rgba(0, 210, 120, 0.22)';
            ctx.fillRect(ex, ey, scaledTile, scaledTile);
          }
          ctx.strokeStyle = isSelected ? '#ffc107' : '#00e676';
          ctx.lineWidth = isSelected ? 2 : 1;
          ctx.strokeRect(ex + 0.5, ey + 0.5, scaledTile - 1, scaledTile - 1);
        }

        if (showNames && options.zoom >= 2) {
          const infoName = options.entityInfo?.get(ent.npcType)?.name;
          const label = infoName ? `${ent.npcType}:${infoName}` : String(ent.npcType);
          const textW = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
          ctx.fillRect(ex + 1, ey + 1, Math.min(textW + 4, scaledTile * 2), 11);
          ctx.fillStyle = isSelected ? '#ffeb3b' : '#ffffff';
          ctx.fillText(label, ex + 3, ey + 1);
        }
      });
    }

    // 4. Rectangle Draw Mode Preview
    if (options.rectPreview) {
      const minX = Math.max(0, Math.min(options.rectPreview.x1, options.rectPreview.x2));
      const maxX = Math.min(map.width - 1, Math.max(options.rectPreview.x1, options.rectPreview.x2));
      const minY = Math.max(0, Math.min(options.rectPreview.y1, options.rectPreview.y2));
      const maxY = Math.min(map.height - 1, Math.max(options.rectPreview.y1, options.rectPreview.y2));

      ctx.fillStyle = 'rgba(130, 177, 255, 0.25)';
      ctx.fillRect(
        minX * scaledTile,
        minY * scaledTile,
        (maxX - minX + 1) * scaledTile,
        (maxY - minY + 1) * scaledTile
      );
      ctx.strokeStyle = '#82b1ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        minX * scaledTile + 0.5,
        minY * scaledTile + 0.5,
        (maxX - minX + 1) * scaledTile - 1,
        (maxY - minY + 1) * scaledTile - 1
      );
    }

    // 5. Hovered Tile Cursor
    if (options.hoveredTile) {
      const { x, y } = options.hoveredTile;
      if (x >= 0 && x < map.width && y >= 0 && y < map.height) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          x * scaledTile + 0.5,
          y * scaledTile + 0.5,
          scaledTile - 1,
          scaledTile - 1
        );
      }
    }
  }
}
