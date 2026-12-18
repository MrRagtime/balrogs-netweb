export interface PxmMap {
  width: number;
  height: number;
  tiles: Uint8Array;
}

/**
 * Parses both classic Cave Story PXM (v0x10, 1 byte/tile) and
 * Cave Story+ 2026 extended PXM formats (v0x11/v0x20+, 2 bytes/tile, or multi-layer).
 */
export function parsePxm(buffer: ArrayBuffer): PxmMap {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  if (bytes.length < 8) {
    throw new Error('PXM file too small');
  }

  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
  if (magic !== 'PXM') {
    throw new Error(`Invalid PXM magic: "${magic}"`);
  }

  const version = bytes[3];
  const width = view.getUint16(4, true);
  const height = view.getUint16(6, true);
  const tileCount = width * height;

  if (width === 0 || height === 0 || tileCount > 1_000_000) {
    throw new Error(`Invalid PXM dimensions: ${width}x${height}`);
  }

  // Case 1: Classic 8-byte header + 1 byte per tile (Freeware & standard CS+)
  if (bytes.length === 8 + tileCount) {
    return {
      width,
      height,
      tiles: bytes.slice(8, 8 + tileCount),
    };
  }

  // Case 2: 8-byte header + 2 bytes per tile (16-bit tile indices in CS+ 2026)
  if (bytes.length === 8 + tileCount * 2) {
    const tiles = new Uint8Array(tileCount);
    for (let i = 0; i < tileCount; i++) {
      tiles[i] = view.getUint16(8 + i * 2, true) & 0xff;
    }
    return { width, height, tiles };
  }

  // Case 3: Extended CS+ 2026 header (e.g., 12 or 16 bytes with layer count)
    for (const headerSize of [12, 16, 10, 8] ) {
    const remaining = bytes.length - headerSize;
    if (remaining <= 0) continue;

    // Exact multiple of 1-byte tile layers (e.g., foreground + background layers)
    if (remaining % tileCount === 0) {
      return {
        width,
        height,
        tiles: bytes.slice(headerSize, headerSize + tileCount),
      };
    }

    // Exact multiple of 2-byte tile layers
    if (remaining % (tileCount * 2) === 0) {
      const tiles = new Uint8Array(tileCount);
      for (let i = 0; i < tileCount; i++) {
        tiles[i] = view.getUint16(headerSize + i * 2, true) & 0xff;
      }
      return { width, height, tiles };
    }
  }

  // Fallback: if file has at least 8 + tileCount bytes, read primary layer after 8-byte header
  if (bytes.length >= 8 + tileCount) {
    console.warn(`PXM v0x${version.toString(16)} non-standard length (${bytes.length}), reading primary layer`);
    return {
      width,
      height,
      tiles: bytes.slice(8, 8 + tileCount),
    };
  }

  throw new Error(
    `Unsupported PXM layout (v0x${version.toString(16)}, ${width}x${height}, ${bytes.length} bytes)`
  );
}

export function serializePxm(map: PxmMap): ArrayBuffer {
  const totalBytes = 8 + map.width * map.height;
  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  bytes[0] = 0x50; // 'P'
  bytes[1] = 0x58; // 'X'
  bytes[2] = 0x4d; // 'M'
  bytes[3] = 0x10; // version 0x10
  view.setUint16(4, map.width, true);
  view.setUint16(6, map.height, true);
  bytes.set(map.tiles.subarray(0, map.width * map.height), 8);

  return buffer;
}

export function parsePxa(buffer: ArrayBuffer): Uint8Array {
  return new Uint8Array(buffer);
}