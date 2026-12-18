/**
 * Loads a Cave Story tileset or sprite sheet (.pbm, .bmp, .png) into an HTMLCanvasElement.
 * - For .pbm / .bmp files (which lack an alpha channel), pure black (#000000) is keyed transparent.
 * - For .png files, raw pixels are preserved so CS+ 2026 #FAAFFA vs #000000 expansion masks
 *   can be composited cleanly before keying sprite transparency.
 */
export async function loadTilesetImage(file: File): Promise<HTMLCanvasElement> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const lower = file.name.toLowerCase();

  // Cave Story .pbm files are standard Windows BMPs with "BM" magic bytes
  const isBmpLike = bytes[0] === 0x42 && bytes[1] === 0x4d;
  const isPng = lower.endsWith('.png');
  const mime = isBmpLike ? 'image/bmp' : isPng ? 'image/png' : 'image/bmp';

  const blob = new Blob([buffer], { type: mime });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    img.src = url;
    await img.decode();

    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);

    // Only key #000000 on BMP/PBM files immediately; PNG files are keyed after expansion compositing
    if (!isPng) {
      keyBlackTransparent(canvas);
    }

    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Converts opaque pure-black (#000000) pixels to transparent (alpha = 0).
 */
export function keyBlackTransparent(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 0) {
      data[i + 3] = 0;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}
