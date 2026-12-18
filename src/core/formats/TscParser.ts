export interface ScriptFile {
  text: string;
  isEncrypted: boolean;
}

function looksLikePlainTsc(bytes: Uint8Array): boolean {
  const sampleLen = Math.min(bytes.length, 512);
  let sample = '';
  for (let i = 0; i < sampleLen; i++) {
    sample += String.fromCharCode(bytes[i]);
  }
  const trimmed = sample.trimStart();
  if (trimmed.startsWith('#') || trimmed.startsWith('<')) return true;
  if (/#\d{4}/.test(sample) || /<[A-Z]{3}/.test(sample)) return true;
  return false;
}

export function parseScript(buffer: ArrayBuffer, filename: string): ScriptFile {
  const bytes = new Uint8Array(buffer);
  const lower = filename.toLowerCase();

  // .sjs files or unencrypted CS+ 2026 .tsc files are plain UTF-8 text
  if (lower.endsWith('.sjs') || bytes.length === 0 || looksLikePlainTsc(bytes)) {
    return {
      text: new TextDecoder('utf-8').decode(bytes),
      isEncrypted: false,
    };
  }

  // Classic Cave Story .tsc XOR cipher: key byte is at floor(length / 2)
  const key = bytes[Math.floor(bytes.length / 2)];
  const decoded = new Uint8Array(bytes.length);
  const mid = Math.floor(bytes.length / 2);

  for (let i = 0; i < bytes.length; i++) {
    decoded[i] = i === mid ? bytes[i] : (bytes[i] - key) & 0xff;
  }

  return {
    text: new TextDecoder('utf-8', { fatal: false }).decode(decoded),
    isEncrypted: true,
  };
}

export function serializeScript(script: ScriptFile): ArrayBuffer {
  const encoded = new TextEncoder().encode(script.text);
  if (!script.isEncrypted || encoded.length === 0) {
    return encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength);
  }

  const mid = Math.floor(encoded.length / 2);
  const key = encoded[mid];
  const out = new Uint8Array(encoded.length);

  for (let i = 0; i < encoded.length; i++) {
    out[i] = i === mid ? encoded[i] : (encoded[i] + key) & 0xff;
  }

  return out.buffer;
}
