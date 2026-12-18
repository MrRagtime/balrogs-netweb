export interface PxmMap {
  width: number;
  height: number;
  tiles: Uint8Array;
}

/**
 * Parses:
 * - Standard Cave Story PXM ("PXM\x10", 8-byte header + width*height bytes)
 * - Cave Story+ 2026 Extended PXM ("XPXM", 12/16-byte header + width*height bytes or uint16 tiles)
 */
export function parsePxm(buffer: ArrayBuffer): PxmMap {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  if (bytes.length < 8) {
    throw new Error('PXM file too small');
  }

  const magic3 = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
  const magic4 = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

  // Cave Story+ 2026 "XPXM" format
  if (magic4 === 'XPXM') {
    // Try standard XPXM header layouts:
    // Layout A: [0..3]="XPXM", [4..7]=version/flags (uint32), [8..9]=width (uint16), [10..11]=height (uint16), [12..]=tiles
    // Layout B: [0..3]="XPXM", [4..5]=width (uint16), [6..7]=height (uint16), [8..11]=layerCount/flags (uint32), [12..]=tiles
    // Layout C: [0..3]="XPXM", [4..7]=version (uint32), [8..11]=width (uint32), [12..15]=height (uint32), [16..]=tiles
    const candidates: Array<{ w: number; h: number; offset: number }> = [
      { w: view.getUint16(8, true), h: view.getUint16(10, true), offset: 12 },
      { w: view.getUint16(4, true), h: view.getUint16(6, true), offset: 12 },
      { w: view.getUint16(4, true), h: view.getUint16(6, true), offset: 8 },
      ...(bytes.length >= 16
        ? [{ w: view.getUint32(8, true), h: view.getUint32(12, true), offset: 16 }]
        : []),
    ];

    for (const c of candidates) {
      if (c.w <= 0 || c.h <= 0 || c.w > 4096 || c.h > 4096) continue;
      const tileCount = c.w * c.h;
      const rem = bytes.length - c.offset;
      if (rem <= 0) continue;

      // Exact match for 1-byte tiles (or multiple 1-byte layers)
      if (rem % tileCount === 0) {
        return {
          width: c.w,
          height: c.h,
          tiles: bytes.slice(c.offset, c.offset + tileCount),
        };
      }

      // Exact match for 2-byte (uint16) tiles (or multiple 2-byte layers)
      if (rem % (tileCount * 2) === 0) {
        const tiles = new Uint8Array(tileCount);
        for (let i = 0; i < tileCount; i++) {
          tiles[i] = view.getUint16(c.offset + i * 2, true) & 0xff;
        }
        return { width: c.w, height: c.h, tiles };
      }
    }

    // Fallback for XPXM with trailing metadata bytes after tile data
    for (const c of candidates) {
      if (c.w <= 0 || c.h <= 0 || c.w > 4096 || c.h > 4096) continue;
      const tileCount = c.w * c.h;
      if (bytes.length >= c.offset + tileCount) {
        return {
          width: c.w,
          height: c.h,
          tiles: bytes.slice(c.offset, c.offset + tileCount),
        };
      }
    }

    throw new Error(`Unsupported XPXM layout (${bytes.length} bytes)`);
  }

  if (magic3 !== 'PXM') {
    throw new Error(`Invalid PXM magic: "${magic4}"`);
  }

  const version = bytes[3];
  const width = view.getUint16(4, true);
  const height = view.getUint16(6, true);
  const tileCount = width * height;

  if (width === 0 || height === 0 || tileCount > 1_000_000) {
    throw new Error(`Invalid PXM dimensions: ${width}x${height}`);
  }

  if (bytes.length === 8 + tileCount) {
    return {
      width,
      height,
      tiles: bytes.slice(8, 8 + tileCount),
    };
  }

  if (bytes.length === 8 + tileCount * 2) {
    const tiles = new Uint8Array(tileCount);
    for (let i = 0; i < tileCount; i++) {
      tiles[i] = view.getUint16(8 + i * 2, true) & 0xff;
    }
    return { width, height, tiles };
  }

  for (const headerSize of new Array(12, 16, 10, 8)) {
    const remaining = bytes.length - headerSize;
    if (remaining <= 0) continue;

    if (remaining % tileCount === 0) {
      return {
        width,
        height,
        tiles: bytes.slice(headerSize, headerSize + tileCount),
      };
    }

    if (remaining % (tileCount * 2) === 0) {
      const tiles = new Uint8Array(tileCount);
      for (let i = 0; i < tileCount; i++) {
        tiles[i] = view.getUint16(headerSize + i * 2, true) & 0xff;
      }
      return { width, height, tiles };
    }
  }

  if (bytes.length >= 8 + tileCount) {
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

  bytes[0] = 0x50;
  bytes[1] = 0x58;
  bytes[2] = 0x4d;
  bytes[3] = 0x10;
  view.setUint16(4, map.width, true);
  view.setUint16(6, map.height, true);
  bytes.set(map.tiles.subarray(0, map.width * map.height), 8);

  return buffer;
}

/**
 * Parses both 256-byte (1 byte/tile) and CS+ 2026 512-byte (2 bytes/tile) PXA files.
 */
export function parsePxa(buffer: ArrayBuffer): Uint8Array {
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 512) {
    const view = new DataView(buffer);
    const out = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      out[i] = view.getUint16(i * 2, true) & 0xff;
    }
    return out;
  }
  return bytes;
}
