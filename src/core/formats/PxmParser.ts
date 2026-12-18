import { ByteReader, ByteWriter } from '../binary/ByteStream';

export interface PxmMap {
  version: number;
  width: number;
  height: number;
  tiles: Uint8Array; // Row-major: tiles[y * width + x]
}

export function parsePxm(buffer: ArrayBuffer): PxmMap {
  const reader = new ByteReader(buffer);
  const magic = reader.readAscii(3);
  if (magic !== 'PXM') {
    throw new Error(`Invalid PXM header: expected "PXM", got "${magic}"`);
  }

  const version = reader.readUint8();
  const width = reader.readUint16();
  const height = reader.readUint16();
  const expectedTiles = width * height;

  if (reader.remaining < expectedTiles) {
    throw new Error(`Truncated PXM data: expected ${expectedTiles} bytes, got ${reader.remaining}`);
  }

  const tiles = reader.readBytes(expectedTiles);
  return { version, width, height, tiles };
}

export function serializePxm(map: PxmMap): ArrayBuffer {
  const totalSize = 8 + map.width * map.height;
  const writer = new ByteWriter(totalSize);

  writer.writeAscii('PXM', 3);
  writer.writeUint8(map.version || 0x10);
  writer.writeUint16(map.width);
  writer.writeUint16(map.height);
  writer.writeBytes(map.tiles);

  return writer.toArrayBuffer();
}

export function parsePxa(buffer: ArrayBuffer): Uint8Array {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength < 256) {
    const padded = new Uint8Array(256);
    padded.set(bytes);
    return padded;
  }
  return bytes.slice(0, 256);
}
