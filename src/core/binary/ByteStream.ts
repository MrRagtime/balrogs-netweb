export class ByteReader {
  private view: DataView;
  private bytes: Uint8Array;
  public offset = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }

  get length(): number {
    return this.bytes.byteLength;
  }

  get remaining(): number {
    return this.length - this.offset;
  }

  readUint8(): number {
    const val = this.view.getUint8(this.offset);
    this.offset += 1;
    return val;
  }

  readInt16(): number {
    const val = this.view.getInt16(this.offset, true);
    this.offset += 2;
    return val;
  }

  readUint16(): number {
    const val = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return val;
  }

  readInt32(): number {
    const val = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return val;
  }

  readAscii(length: number): string {
    let str = '';
    for (let i = 0; i < length; i++) {
      const code = this.readUint8();
      if (code !== 0) str += String.fromCharCode(code);
    }
    return str;
  }

  readBytes(length: number): Uint8Array {
    const slice = this.bytes.slice(this.offset, this.offset + length);
    this.offset += length;
    return slice;
  }
}

export class ByteWriter {
  private buffer: ArrayBuffer;
  private view: DataView;
  private bytes: Uint8Array;
  public offset = 0;

  constructor(size: number) {
    this.buffer = new ArrayBuffer(size);
    this.view = new DataView(this.buffer);
    this.bytes = new Uint8Array(this.buffer);
  }

  writeUint8(val: number): void {
    this.view.setUint8(this.offset, val & 0xff);
    this.offset += 1;
  }

  writeUint16(val: number): void {
    this.view.setUint16(this.offset, val & 0xffff, true);
    this.offset += 2;
  }

  writeInt32(val: number): void {
    this.view.setInt32(this.offset, val, true);
    this.offset += 4;
  }

  writeAscii(str: string, fixedLength: number): void {
    for (let i = 0; i < fixedLength; i++) {
      this.writeUint8(i < str.length ? str.charCodeAt(i) : 0);
    }
  }

  writeBytes(data: Uint8Array): void {
    this.bytes.set(data, this.offset);
    this.offset += data.byteLength;
  }

  toArrayBuffer(): ArrayBuffer {
    return this.buffer;
  }
}
