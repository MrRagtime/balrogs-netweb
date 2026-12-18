import { StageEntry } from './StageTblParser';

const EXE_RECORD_200 = 200;
const EXE_RECORD_229 = 229;

function readNullAscii(
  bytes: Uint8Array,
  offset: number,
  maxLen: number
): string {
  if (offset < 0 || offset >= bytes.length) return '';

  let out = '';
  const limit = Math.min(maxLen, bytes.length - offset);

  for (let i = 0; i < limit; i++) {
    const c = bytes[offset + i];

    if (c === 0) break;

    if (c >= 32 && c <= 126) {
      out += String.fromCharCode(c);
    } else {
      return '';
    }
  }

  return out;
}

function writeNullAscii(
  bytes: Uint8Array,
  offset: number,
  str: string,
  maxLen: number
): void {
  for (let i = 0; i < maxLen; i++) {
    bytes[offset + i] = i < str.length ? str.charCodeAt(i) & 0xff : 0;
  }
}

function isValid200(
  bytes: Uint8Array,
  view: DataView,
  pos: number
): boolean {
  if (pos < 0 || pos + EXE_RECORD_200 > bytes.length) return false;

  const tileset = readNullAscii(bytes, pos + 0x00, 32);
  const filename = readNullAscii(bytes, pos + 0x20, 32);
  const scrollType = view.getUint32(pos + 0x40, true);
  const background = readNullAscii(bytes, pos + 0x44, 32);
  const npc1 = readNullAscii(bytes, pos + 0x64, 32);
  const npc2 = readNullAscii(bytes, pos + 0x84, 32);
  const bossNo = bytes[pos + 0xa4];

  if (!tileset || !filename || !background || !npc1 || !npc2) {
    return false;
  }

  if (scrollType > 15 || bossNo > 20) return false;

  if (
    bytes[pos + tileset.length] !== 0 ||
    bytes[pos + 0x20 + filename.length] !== 0
  ) {
    return false;
  }

  return true;
}

function isValid229(bytes: Uint8Array, pos: number): boolean {
  if (pos < 0 || pos + EXE_RECORD_229 > bytes.length) return false;

  const tileset = readNullAscii(bytes, pos + 0x00, 32);
  const filename = readNullAscii(bytes, pos + 0x20, 32);
  const scrollType = bytes[pos + 0x40];
  const background = readNullAscii(bytes, pos + 0x41, 32);
  const npc1 = readNullAscii(bytes, pos + 0x61, 32);
  const npc2 = readNullAscii(bytes, pos + 0x81, 32);
  const bossNo = bytes[pos + 0xa1];

  if (!tileset || !filename || !background || !npc1 || !npc2) {
    return false;
  }

  if (scrollType > 15 || bossNo > 20) return false;

  if (
    bytes[pos + tileset.length] !== 0 ||
    bytes[pos + 0x20 + filename.length] !== 0
  ) {
    return false;
  }

  return true;
}

function buildVaToFileOffset(
  bytes: Uint8Array,
  view: DataView
): (va: bigint) => number {
  if (bytes.length < 0x100 || view.getUint16(0, true) !== 0x5a4d) {
    return () => -1;
  }

  const peOff = view.getUint32(0x3c, true);

  if (
    peOff + 0x18 >= bytes.length ||
    view.getUint32(peOff, true) !== 0x00004550
  ) {
    return () => -1;
  }

  const numSections = view.getUint16(peOff + 6, true);
  const optHeaderSize = view.getUint16(peOff + 20, true);
  const optOff = peOff + 24;
  const magic = view.getUint16(optOff, true);

  const imageBase =
    magic === 0x20b
      ? view.getBigUint64(optOff + 24, true)
      : BigInt(view.getUint32(optOff + 28, true));

  const sections: {
    vStart: bigint;
    vEnd: bigint;
    rawPtr: number;
  }[] = [];

  let secOff = optOff + optHeaderSize;

  for (
    let i = 0;
    i < numSections && secOff + 40 <= bytes.length;
    i++, secOff += 40
  ) {
    const vSize = BigInt(view.getUint32(secOff + 8, true));
    const vAddr = BigInt(view.getUint32(secOff + 12, true));
    const rawSize = BigInt(view.getUint32(secOff + 16, true));
    const rawPtr = view.getUint32(secOff + 20, true);

    const span = vSize > rawSize ? vSize : rawSize;

    sections.push({
      vStart: imageBase + vAddr,
      vEnd: imageBase + vAddr + span,
      rawPtr,
    });
  }

  return (va: bigint) => {
    for (const s of sections) {
      if (va >= s.vStart && va < s.vEnd) {
        return Number(va - s.vStart) + s.rawPtr;
      }
    }

    return -1;
  };
}

export interface ExeStageExtractResult {
  stages: StageEntry[];
  tableOffset: number;
}

export function extractStagesFromExe(
  buffer: ArrayBuffer
): ExeStageExtractResult | null {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // 1. Scan for 200-byte inline STAGE_DATA table
  // (Freeware Doukutsu.exe & inline CS+ builds)
  for (
    let i = 0;
    i <= bytes.length - EXE_RECORD_200 * 3;
    i += 4
  ) {
    if (
      isValid200(bytes, view, i) &&
      isValid200(bytes, view, i + EXE_RECORD_200)
    ) {
      const stages: StageEntry[] = [];
      let pos = i;

      while (isValid200(bytes, view, pos)) {
        stages.push({
          index: stages.length,
          tileset: readNullAscii(bytes, pos + 0x00, 32),
          filename: readNullAscii(bytes, pos + 0x20, 32),
          scrollType: view.getUint32(pos + 0x40, true),
          background: readNullAscii(bytes, pos + 0x44, 32),
          npcSheet1: readNullAscii(bytes, pos + 0x64, 32),
          npcSheet2: readNullAscii(bytes, pos + 0x84, 32),
          bossNo: bytes[pos + 0xa4],
          name: readNullAscii(bytes, pos + 0xa5, 35),
          jpName: '',
        });

        pos += EXE_RECORD_200;
      }

      if (stages.length >= 3) {
        return {
          stages,
          tableOffset: i,
        };
      }
    }
  }

  // 2. Scan for 229-byte inline STAGE_DATA table
  // (CS+ builds with stage.tbl layout)
  for (
    let i = 0;
    i <= bytes.length - EXE_RECORD_229 * 3;
    i += 1
  ) {
    if (
      isValid229(bytes, i) &&
      isValid229(bytes, i + EXE_RECORD_229)
    ) {
      const stages: StageEntry[] = [];
      let pos = i;

      while (isValid229(bytes, pos)) {
        stages.push({
          index: stages.length,
          tileset: readNullAscii(bytes, pos + 0x00, 32),
          filename: readNullAscii(bytes, pos + 0x20, 32),
          scrollType: bytes[pos + 0x40],
          background: readNullAscii(bytes, pos + 0x41, 32),
          npcSheet1: readNullAscii(bytes, pos + 0x61, 32),
          npcSheet2: readNullAscii(bytes, pos + 0x81, 32),
          bossNo: bytes[pos + 0xa1],
          jpName: readNullAscii(bytes, pos + 0xa2, 32),
          name: readNullAscii(bytes, pos + 0xc2, 35),
        });

        pos += EXE_RECORD_229;
      }

      if (stages.length >= 3) {
        return {
          stages,
          tableOffset: i,
        };
      }
    }
  }

  const vaToOffset = buildVaToFileOffset(bytes, view);

  // 3. Scan for 32-bit pointer-based STAGE_DATA struct
  // (x86 CaveStory+.exe)
  //
  // Layout:
  // [ptr tileset(4), ptr filename(4), int scrollType(4),
  //  ptr bg(4), ptr npc1(4), ptr npc2(4), int bossNo(4),
  //  ptr name(4)] = 32 bytes

  const STRIDE_32 = 32;

  const readPtrStr32 = (off: number): string | null => {
    if (off < 0 || off + 4 > bytes.length) return null;

    const rawVa = view.getUint32(off, true);

    if (rawVa === 0) return '';

    const fileOff = vaToOffset(BigInt(rawVa));

    if (fileOff < 0) return null;

    return readNullAscii(bytes, fileOff, 48);
  };

  for (
    let i = 0;
    i <= bytes.length - STRIDE_32 * 4;
    i += 4
  ) {
    const t0 = readPtrStr32(i);
    const f0 = readPtrStr32(i + 4);
    const bg0 = readPtrStr32(i + 12);

    const t1 = readPtrStr32(i + STRIDE_32);
    const f1 = readPtrStr32(i + STRIDE_32 + 4);
    const bg1 = readPtrStr32(i + STRIDE_32 + 12);

    if (
      t0 !== null &&
      f0 !== null &&
      bg0 !== null &&
      t1 &&
      f1 &&
      bg1 &&
      (t0 === '0' || t0 === '') &&
      (f0 === '0' || f0 === '')
    ) {
      const stages: StageEntry[] = [];
      let pos = i;

      while (pos + STRIDE_32 <= bytes.length) {
        const tileset = readPtrStr32(pos);
        const filename = readPtrStr32(pos + 4);
        const scrollType = view.getUint32(pos + 8, true);
        const background = readPtrStr32(pos + 12);
        const npcSheet1 = readPtrStr32(pos + 16);
        const npcSheet2 = readPtrStr32(pos + 20);
        const bossNo = view.getUint32(pos + 24, true);
        const name = readPtrStr32(pos + 28);

        if (
          tileset === null ||
          filename === null ||
          background === null ||
          (!tileset && !filename) ||
          scrollType > 15 ||
          bossNo > 20
        ) {
          break;
        }

        stages.push({
          index: stages.length,
          tileset: tileset || '0',
          filename: filename || '0',
          scrollType,
          background: background || 'bk0',
          npcSheet1: npcSheet1 || '0',
          npcSheet2: npcSheet2 || '0',
          bossNo,
          name: name ?? '',
          jpName: '',
        });

        pos += STRIDE_32;
      }

      if (stages.length >= 3) {
        return {
          stages,
          tableOffset: i,
        };
      }
    }
  }

  // 4. Scan for 64-bit pointer-based STAGE_DATA struct
  // (x64 CaveStory+.exe)

  const STRIDE_64 = 64;

  const readPtrStr64 = (off: number): string | null => {
    if (off < 0 || off + 8 > bytes.length) return null;

    const rawVa = view.getBigUint64(off, true);

    if (rawVa === 0n) return '';

    const fileOff = vaToOffset(rawVa);

    if (fileOff < 0) return null;

    return readNullAscii(bytes, fileOff, 48);
  };

  for (
    let i = 0;
    i <= bytes.length - STRIDE_64 * 4;
    i += 8
  ) {
    const t0 = readPtrStr64(i);
    const f0 = readPtrStr64(i + 8);
    const bg0 = readPtrStr64(i + 24);

    const t1 = readPtrStr64(i + STRIDE_64);
    const f1 = readPtrStr64(i + STRIDE_64 + 8);
    const bg1 = readPtrStr64(i + STRIDE_64 + 24);

    if (
      t0 !== null &&
      f0 !== null &&
      bg0 !== null &&
      t1 &&
      f1 &&
      bg1 &&
      (t0 === '0' || t0 === '') &&
      (f0 === '0' || f0 === '')
    ) {
      const stages: StageEntry[] = [];
      let pos = i;

      while (pos + STRIDE_64 <= bytes.length) {
        const tileset = readPtrStr64(pos);
        const filename = readPtrStr64(pos + 8);
        const scrollType = view.getUint32(pos + 16, true);
        const background = readPtrStr64(pos + 24);
        const npcSheet1 = readPtrStr64(pos + 32);
        const npcSheet2 = readPtrStr64(pos + 40);
        const bossNo = view.getUint32(pos + 48, true);
        const name = readPtrStr64(pos + 56);

        if (
          tileset === null ||
          filename === null ||
          background === null ||
          (!tileset && !filename) ||
          scrollType > 15 ||
          bossNo > 20
        ) {
          break;
        }

        stages.push({
          index: stages.length,
          tileset: tileset || '0',
          filename: filename || '0',
          scrollType,
          background: background || 'bk0',
          npcSheet1: npcSheet1 || '0',
          npcSheet2: npcSheet2 || '0',
          bossNo,
          name: name ?? '',
          jpName: '',
        });

        pos += STRIDE_64;
      }

      if (stages.length >= 3) {
        return {
          stages,
          tableOffset: i,
        };
      }
    }
  }

  return null;
}

export function patchStagesIntoExe(
  originalExe: ArrayBuffer,
  tableOffset: number,
  maxRecords: number,
  stages: StageEntry[]
): ArrayBuffer {
  const copy = originalExe.slice(0);
  const bytes = new Uint8Array(copy);
  const view = new DataView(copy);

  const count = Math.min(maxRecords, stages.length);

  for (let i = 0; i < count; i++) {
    const s = stages[i];
    const pos = tableOffset + i * EXE_RECORD_200;

    writeNullAscii(bytes, pos + 0x00, s.tileset, 32);
    writeNullAscii(bytes, pos + 0x20, s.filename, 32);
    view.setUint32(pos + 0x40, s.scrollType, true);
    writeNullAscii(bytes, pos + 0x44, s.background, 32);
    writeNullAscii(bytes, pos + 0x64, s.npcSheet1, 32);
    writeNullAscii(bytes, pos + 0x84, s.npcSheet2, 32);

    bytes[pos + 0xa4] = s.bossNo & 0xff;

    writeNullAscii(bytes, pos + 0xa5, s.name, 35);
  }

  return copy;
}