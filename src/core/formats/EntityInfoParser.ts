import { SpriteRect } from '../../renderer/NpcSpriteResolver';

export interface EntityInfoEntry {
  id: number;
  name: string;
  description: string;
  rect?: SpriteRect;     // Stored in 1x game coordinates
  sheetName?: string;    // e.g. "NpcSym", "NpcPriest", "PrtHell", "MyChar"
  tileset?: number;
}

/**
 * Parses Booster's Lab / Misery's Magica tab-delimited entityInfo.txt:
 * #num \t short1 \t short2 \t long \t left:top:right:bottom \t desc \t category
 */
export function parseEntityInfo(text: string): Map<number, EntityInfoEntry> {
  const result = new Map<number, EntityInfoEntry>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//') || !line.startsWith('#')) continue;

    const cols = rawLine.split('\t');
    if (cols.length < 5) continue;

    const id = parseInt(cols[0].replace(/^#/, '').trim(), 10);
    if (Number.isNaN(id)) continue;

    const short1 = (cols[1] ?? '').trim();
    const short2 = (cols[2] ?? '').trim();
    const longName = (cols[3] ?? '').trim();
    const rectStr = (cols[4] ?? '').trim();
    const description = (cols[5] ?? '').trim();
    const category = (cols[6] ?? '').trim();

    // Parse 2x "left:top:right:bottom" -> 1x { x, y, w, h }
    let rect: SpriteRect | undefined;
    const parts = rectStr.split(':').map(Number);
    if (parts.length === 4 && parts.every((n) => !Number.isNaN(n))) {
      const [l2, t2, r2, b2] = parts;
      const w2 = r2 - l2;
      const h2 = b2 - t2;
      if (w2 > 0 && h2 > 0) {
        rect = {
          x: l2 / 2,
          y: t2 / 2,
          w: w2 / 2,
          h: h2 / 2,
        };
      }
    }

    // Extract explicit sheet tag like "NPC:NpcPriest", "STAGE:PrtHell", "DATA:MyChar"
    let sheetName: string | undefined;
    const sheetMatch = category.match(/\b(?:NPC|STAGE|DATA):([^\s;]+)/i);
    if (sheetMatch && sheetMatch[1] && sheetMatch[1].toLowerCase() !== 'npc0') {
      sheetName = sheetMatch[1];
    }

    const displayName =
      longName || [short1, short2].filter(Boolean).join(' ') || `NPC #${id}`;

    result.set(id, {
      id,
      name: displayName,
      description,
      rect,
      sheetName,
    });
  }

  return result;
}
