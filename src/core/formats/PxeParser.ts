export interface PxeEntity {
  x: number;
  y: number;
  flagId: number;
  eventId: number;
  npcType: number;
  flags: number;
}

export function parsePxe(buffer: ArrayBuffer): PxeEntity[] {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  if (bytes.byteLength < 8) {
    return [];
  }

  const magic3 = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
  const magic4 = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

  if (magic3 !== 'PXE' && magic4 !== 'XPXE') {
    console.warn(`Non-standard PXE header: "${magic4}", skipping entities`);
    return [];
  }

  const count = view.getUint32(4, true);
  const remaining = bytes.byteLength - 8;
  const stride = count > 0 && remaining === count * 16 ? 16 : 12;
  const entities: PxeEntity[] = [];

  for (let i = 0; i < count; i++) {
    const base = 8 + i * stride;
    if (base + 12 > bytes.byteLength) break;

    entities.push({
      x: view.getUint16(base, true),
      y: view.getUint16(base + 2, true),
      flagId: view.getUint16(base + 4, true),
      eventId: view.getUint16(base + 6, true),
      npcType: view.getUint16(base + 8, true),
      flags: view.getUint16(base + 10, true),
    });
  }

  return entities;
}

export function serializePxe(entities: PxeEntity[]): ArrayBuffer {
  const totalBytes = 8 + entities.length * 12;
  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  bytes[0] = 0x50; // 'P'
  bytes[1] = 0x58; // 'X'
  bytes[2] = 0x45; // 'E'
  bytes[3] = 0x00;
  view.setUint32(4, entities.length, true);

  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const base = 8 + i * 12;
    view.setUint16(base, ent.x, true);
    view.setUint16(base + 2, ent.y, true);
    view.setUint16(base + 4, ent.flagId, true);
    view.setUint16(base + 6, ent.eventId, true);
    view.setUint16(base + 8, ent.npcType, true);
    view.setUint16(base + 10, ent.flags, true);
  }

  return buffer;
}
