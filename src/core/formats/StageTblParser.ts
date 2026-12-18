import { ByteReader, ByteWriter } from '../binary/ByteStream';

export interface StageEntry {
  index: number;
  tileset: string;
  filename: string;
  scrollType: number;
  background: string;
  npcSheet1: string;
  npcSheet2: string;
  bossNo: number;
  name: string;
  jpName: string;
}

const RECORD_SIZE = 229;

export function parseStageTable(buffer: ArrayBuffer): StageEntry[] {
  const reader = new ByteReader(buffer);
  let count: number;

  if (buffer.byteLength % RECORD_SIZE === 4) {
    // mrmap.bin format: 4-byte uint32 record count header followed by records
    count = reader.readInt32();
  } else if (buffer.byteLength % RECORD_SIZE === 0) {
    // stage.tbl format: raw array of 229-byte records
    count = buffer.byteLength / RECORD_SIZE;
  } else {
    throw new Error(
      `Invalid stage table size (${buffer.byteLength} bytes): expected multiple of ${RECORD_SIZE} (+ optional 4-byte header)`
    );
  }

  const stages: StageEntry[] = [];

  for (let i = 0; i < count; i++) {
    const tileset = reader.readAscii(32);
    const filename = reader.readAscii(32);
    const scrollType = reader.readUint8();
    const background = reader.readAscii(32);
    const npcSheet1 = reader.readAscii(32);
    const npcSheet2 = reader.readAscii(32);
    const bossNo = reader.readUint8();
    const jpName = reader.readAscii(32);
    const name = reader.readAscii(35);

    stages.push({
      index: i,
      tileset,
      filename,
      scrollType,
      background,
      npcSheet1,
      npcSheet2,
      bossNo,
      name,
      jpName,
    });
  }

  return stages;
}

export function serializeStageTable(
  stages: StageEntry[],
  includeCountHeader = false
): ArrayBuffer {
  const headerSize = includeCountHeader ? 4 : 0;
  const writer = new ByteWriter(headerSize + stages.length * RECORD_SIZE);

  if (includeCountHeader) {
    writer.writeInt32(stages.length);
  }

  for (const stage of stages) {
    writer.writeAscii(stage.tileset, 32);
    writer.writeAscii(stage.filename, 32);
    writer.writeUint8(stage.scrollType);
    writer.writeAscii(stage.background, 32);
    writer.writeAscii(stage.npcSheet1, 32);
    writer.writeAscii(stage.npcSheet2, 32);
    writer.writeUint8(stage.bossNo);
    writer.writeAscii(stage.jpName, 32);
    writer.writeAscii(stage.name, 35);
  }

  return writer.toArrayBuffer();
}
