export interface BoundingBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface NpcTableEntry {
  id: number;
  flags: number;
  health: number;
  tileset: number;
  deathSound: number;
  hurtSound: number;
  deathSmoke: number;
  xp: number;
  damage: number;
  hitbox: BoundingBox;
  displayBox: BoundingBox;
}

export function parseNpcTbl(buffer: ArrayBuffer): NpcTableEntry[] {
  const ENTRY_SIZE = 24;
  if (buffer.byteLength % ENTRY_SIZE !== 0) {
    throw new Error(`Invalid npc.tbl size (${buffer.byteLength} bytes): not divisible by ${ENTRY_SIZE}`);
  }

  const count = buffer.byteLength / ENTRY_SIZE;
  const view = new DataView(buffer);

  const offFlags = 0;
  const offHealth = count * 2;
  const offTileset = count * 4;
  const offDeathSound = count * 5;
  const offHurtSound = count * 6;
  const offDeathSmoke = count * 7;
  const offXp = count * 8;
  const offDamage = count * 12;
  const offHitbox = count * 16;
  const offDisplayBox = count * 20;

  const entries: NpcTableEntry[] = [];

  for (let i = 0; i < count; i++) {
    entries.push({
      id: i,
      flags: view.getUint16(offFlags + i * 2, true),
      health: view.getUint16(offHealth + i * 2, true),
      tileset: view.getUint8(offTileset + i),
      deathSound: view.getUint8(offDeathSound + i),
      hurtSound: view.getUint8(offHurtSound + i),
      deathSmoke: view.getUint8(offDeathSmoke + i),
      xp: view.getInt32(offXp + i * 4, true),
      damage: view.getInt32(offDamage + i * 4, true),
      hitbox: {
        left: view.getUint8(offHitbox + i * 4),
        top: view.getUint8(offHitbox + i * 4 + 1),
        right: view.getUint8(offHitbox + i * 4 + 2),
        bottom: view.getUint8(offHitbox + i * 4 + 3),
      },
      displayBox: {
        left: view.getUint8(offDisplayBox + i * 4),
        top: view.getUint8(offDisplayBox + i * 4 + 1),
        right: view.getUint8(offDisplayBox + i * 4 + 2),
        bottom: view.getUint8(offDisplayBox + i * 4 + 3),
      },
    });
  }

  return entries;
}

export function serializeNpcTbl(entries: NpcTableEntry[]): ArrayBuffer {
  const count = entries.length;
  const buffer = new ArrayBuffer(count * 24);
  const view = new DataView(buffer);

  const offFlags = 0;
  const offHealth = count * 2;
  const offTileset = count * 4;
  const offDeathSound = count * 5;
  const offHurtSound = count * 6;
  const offDeathSmoke = count * 7;
  const offXp = count * 8;
  const offDamage = count * 12;
  const offHitbox = count * 16;
  const offDisplayBox = count * 20;

  for (let i = 0; i < count; i++) {
    const e = entries[i];
    view.setUint16(offFlags + i * 2, e.flags, true);
    view.setUint16(offHealth + i * 2, e.health, true);
    view.setUint8(offTileset + i, e.tileset);
    view.setUint8(offDeathSound + i, e.deathSound);
    view.setUint8(offHurtSound + i, e.hurtSound);
    view.setUint8(offDeathSmoke + i, e.deathSmoke);
    view.setInt32(offXp + i * 4, e.xp, true);
    view.setInt32(offDamage + i * 4, e.damage, true);

    view.setUint8(offHitbox + i * 4, e.hitbox.left);
    view.setUint8(offHitbox + i * 4 + 1, e.hitbox.top);
    view.setUint8(offHitbox + i * 4 + 2, e.hitbox.right);
    view.setUint8(offHitbox + i * 4 + 3, e.hitbox.bottom);

    view.setUint8(offDisplayBox + i * 4, e.displayBox.left);
    view.setUint8(offDisplayBox + i * 4 + 1, e.displayBox.top);
    view.setUint8(offDisplayBox + i * 4 + 2, e.displayBox.right);
    view.setUint8(offDisplayBox + i * 4 + 3, e.displayBox.bottom);
  }

  return buffer;
}
