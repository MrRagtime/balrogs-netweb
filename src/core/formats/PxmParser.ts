export interface PxmMap {
  width: number;
  height: number;
  tiles: Uint8Array;
}

/**
 * Parses:
 * - Standard Cave Story PXM ("PXM\x10", 8-byte header + width*height 1-byte tiles)
 * - Cave Story+ 2026 XPXM ("XPXM", 10-byte header: [0..3]="XPXM", [4..5]=ver/layers, [6..7]=width, [8..9]=height, [10..]=uint16 tiles)
 */
export function parsePxm(buffer: ArrayBuffer): PxmMap {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  if (bytes.byteLength < 8) {
    throw new Error('PXM file too small');
  }

  const magic3 = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
  const magic4 = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

  if (magic4 === 'XPXM') {
    if (bytes.byteLength < 10) {
      throw new Error('XPXM header too small');
    }

    // Primary CS+ 2026 XPXM layout: width at offset 6 (uint16), height at offset 8 (uint16), uint16 tiles at offset 10
    const w6 = view.getUint16(6, true);
    const h8 = view.getUint16(8, true);
    const rem10 = bytes.byteLength - 10;

    if (w6 > 0 && h8 > 0 && w6 <= 4096 && h8 <= 4096 && rem10 > 0) {
      const tileCount = w6 * h8;

      // 16-bit tiles (1 or more layers, e.g., 906 = 10 + 28*16*2, 1802 = 10 + 28*16*2*2)
      if (rem10 % (tileCount * 2) === 0) {
        const layerCount = rem10 / (tileCount * 2);
        const tiles = new Uint8Array(tileCount);

        // Layer 0 (base / back layer)
        for (let i = 0; i < tileCount; i++) {
          tiles[i] = view.getUint16(10 + i * 2, true) & 0xff;
        }

        // If the XPXM map has additional foreground layers (layer 1+), overlay non-zero tiles
        for (let layer = 1; layer < layerCount; layer++) {
          const layerOffset = 10 + layer * tileCount * 2;
          for (let i = 0; i < tileCount; i++) {
            const fgTile = view.getUint16(layerOffset + i * 2, true) & 0xff;
            if (fgTile !== 0) {
              tiles[i] = fgTile;
            }
          }
        }

        return { width: w6, height: h8, tiles };
      }

      // 8-bit tiles (1 or more layers)
      if (rem10 % tileCount === 0) {
        return {
          width: w6,
          height: h8,
          tiles: bytes.slice(10, 10 + tileCount),
        };
      }
    }

    // Secondary fallback candidates in case another XPXM variant uses offset 4/6 or 8/10
    const altCandidates = [
      { w: view.getUint16(8, true), h: view.getUint16(10, true), offset: 12 },
      { w: view.getUint16(4, true), h: view.getUint16(6, true), offset: 10 },
      { w: view.getUint16(4, true), h: view.getUint16(6, true), offset: 12 },
    ];

    for (const c of altCandidates) {
      if (c.w <= 0 || c.h <= 0 || c.w > 4096 || c.h > 4096) continue;
      const tileCount = c.w * c.h;
      const rem = bytes.byteLength - c.offset;
      if (rem <= 0) continue;

      if (rem % (tileCount * 2) === 0) {
        const tiles = new Uint8Array(tileCount);
        for (let i = 0; i < tileCount; i++) {
          tiles[i] = view.getUint16(c.offset + i * 2, true) & 0xff;
        }
        return { width: c.w, height: c.h, tiles };
      }

      if (rem % tileCount === 0) {
        return {
          width: c.w,
          height: c.h,
          tiles: bytes.slice(c.offset, c.offset + tileCount),
        };
      }
    }

    throw new Error(`Unsupported XPXM layout (${bytes.byteLength} bytes, w6=${w6}, h8=${h8})`);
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

  if (bytes.byteLength === 8 + tileCount) {
    return {
      width,
      height,
      tiles: bytes.slice(8, 8 + tileCount),
    };
  }

  if (bytes.byteLength === 8 + tileCount * 2) {
    const tiles = new Uint8Array(tileCount);
    for (let i = 0; i < tileCount; i++) {
      tiles[i] = view.getUint16(8 + i * 2, true) & 0xff;
    }
    return { width, height, tiles };
  }

  for (const headerSize of new Array(12, 16, 10, 8)) {
    const remaining = bytes.byteLength - headerSize;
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

  if (bytes.byteLength >= 8 + tileCount) {
    return {
      width,
      height,
      tiles: bytes.slice(8, 8 + tileCount),
    };
  }

  throw new Error(
    `Unsupported PXM layout (v0x${version.toString(16)}, ${width}x${height}, ${bytes.byteLength} bytes)`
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

export function parsePxa(buffer: ArrayBuffer): Uint8Array {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 512) {
    const view = new DataView(buffer);
    const out = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      out[i] = view.getUint16(i * 2, true) & 0xff;
    }
    return out;
  }
  return bytes;
}
