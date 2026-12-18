import { ByteReader, ByteWriter } from '../binary/ByteStream';

export interface PxeEntity {
  x: number;
  y: number;
  flagId: number;
  eventId: number;
  npcType: number;
  flags: number;
}

export function parsePxe(buffer: ArrayBuffer): PxeEntity[] {
  const reader = new ByteReader(buffer);
  const magic = reader.readAscii(4); // Reads "PXE\0"
  if (magic !== 'PXE') {
    throw new Error(`Invalid PXE header: expected "PXE", got "${magic}"`);
  }

  const count = reader.readInt32();
  const entities: PxeEntity[] = [];

  for (let i = 0; i < count; i++) {
    entities.push({
      x: reader.readUint16(),
      y: reader.readUint16(),
      flagId: reader.readUint16(),
      eventId: reader.readUint16(),
      npcType: reader.readUint16(),
      flags: reader.readUint16(),
    });
  }

  return entities;
}

export function serializePxe(entities: PxeEntity[]): ArrayBuffer {
  const totalSize = 8 + entities.length * 12;
  const writer = new ByteWriter(totalSize);

  writer.writeAscii('PXE', 4); // Writes 'P','X','E', 0x00
  writer.writeInt32(entities.length);

  for (const ent of entities) {
    writer.writeUint16(ent.x);
    writer.writeUint16(ent.y);
    writer.writeUint16(ent.flagId);
    writer.writeUint16(ent.eventId);
    writer.writeUint16(ent.npcType);
    writer.writeUint16(ent.flags);
  }

  return writer.toArrayBuffer();
}
