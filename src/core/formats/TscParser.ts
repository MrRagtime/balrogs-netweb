export interface ScriptFile {
  text: string;
  isEncrypted: boolean;
}

function isPlainTsc(data: Uint8Array): boolean {
  // Strip UTF-8 BOM if present
  const start =
    data.length >= 3 && data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf ? 3 : 0;

  let full = '';
  for (let idx = start; idx < data.length; idx++) {
    full += String.fromCharCode(data[idx]);
  }
  const clean = full.trimStart();
  if (clean.length === 0) return true;
  return clean.startsWith('#') || clean.startsWith('<') || /#\d{4}|<[A-Z]{3}/.test(full);
}

export function parseScript(buf: ArrayBuffer, fileName: string): ScriptFile {
  const bytes = new Uint8Array(buf);
  const plain = fileName.toLowerCase().endsWith('.sjs') || bytes.length === 0 || isPlainTsc(bytes);

  if (plain) {
    return { text: new TextDecoder('utf-8').decode(bytes), isEncrypted: false };
  }

  const mid = Math.floor(bytes.length / 2);
  const shift = bytes[mid];
  const out = new Uint8Array(bytes.length);

  for (let idx = 0; idx < bytes.length; idx++) {
    out[idx] = idx === mid ? bytes[idx] : (bytes[idx] - shift) & 0xff;
  }

  return { text: new TextDecoder('utf-8', { fatal: false }).decode(out), isEncrypted: true };
}

export function serializeScript(content: string, shouldEncrypt: boolean): ArrayBuffer {
  const utf8 = new TextEncoder().encode(content);
  if (!shouldEncrypt || utf8.length === 0) {
    return utf8.buffer.slice(utf8.byteOffset, utf8.byteOffset + utf8.byteLength);
  }

  const mid = Math.floor(utf8.length / 2);
  const shift = utf8[mid];
  const result = new Uint8Array(utf8.length);

  for (let idx = 0; idx < utf8.length; idx++) {
    result[idx] = idx === mid ? utf8[idx] : (utf8[idx] + shift) & 0xff;
  }

  return result.buffer;
}
