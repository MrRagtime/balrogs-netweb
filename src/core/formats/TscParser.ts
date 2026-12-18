export interface ScriptFile {
  text: string;
  isEncrypted: boolean;
}

/**
 * Decodes a .tsc (ciphered) or .sjs (plain-text) buffer.
 */
export function parseScript(buffer: ArrayBuffer, filename: string): ScriptFile {
  const raw = new Uint8Array(buffer);
  const isSjs = filename.toLowerCase().endsWith('.sjs');

  if (raw.length === 0) {
    return { text: '', isEncrypted: !isSjs };
  }

  const decoded = new Uint8Array(raw.length);

  if (isSjs) {
    decoded.set(raw);
  } else {
    const keyIndex = Math.floor(raw.length / 2);
    const cipher = raw[keyIndex];

    for (let i = 0; i < raw.length; i++) {
      if (i === keyIndex) {
        decoded[i] = raw[i]; // Key byte itself is stored unshifted
      } else {
        decoded[i] = (raw[i] - cipher) & 0xff;
      }
    }
  }

  // 'windows-1252' preserves 1-to-1 single-byte mapping for standard CS scripts;
  // swap to 'shift-jis' if editing Japanese scripts.
  const decoder = new TextDecoder('windows-1252');
  return {
    text: decoder.decode(decoded),
    isEncrypted: !isSjs,
  };
}

/**
 * Encodes script text back to .tsc (ciphered) or .sjs (plain-text) bytes.
 */
export function serializeScript(text: string, encrypt: boolean): ArrayBuffer {
  const raw = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    raw[i] = text.charCodeAt(i) & 0xff;
  }

  if (!encrypt || raw.length === 0) {
    return raw.buffer;
  }

  const encoded = new Uint8Array(raw.length);
  const keyIndex = Math.floor(raw.length / 2);
  const cipher = raw[keyIndex];

  for (let i = 0; i < raw.length; i++) {
    if (i === keyIndex) {
      encoded[i] = cipher;
    } else {
      encoded[i] = (raw[i] + cipher) & 0xff;
    }
  }

  return encoded.buffer;
}
