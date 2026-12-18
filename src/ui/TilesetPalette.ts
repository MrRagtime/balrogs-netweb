export class TilesetPalette {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private selectedTileId = 1;
  private onSelect: (tileId: number) => void;

  constructor(canvas: HTMLCanvasElement, onSelect: (tileId: number) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onSelect = onSelect;
  }

  getSelectedTile(): number {
    return this.selectedTileId;
  }

  setSelectedTile(tileId: number, tileset: HTMLCanvasElement | null, tileSize: number): void {
    this.selectedTileId = tileId;
    this.render(tileset, tileSize);
  }

  render(tileset: HTMLCanvasElement | null, tileSize: number): void {
    if (!tileset) {
      this.canvas.width = 256;
      this.canvas.height = 128;
      this.ctx.fillStyle = '#111';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    const scale = tileSize === 16 ? 1.5 : 0.75; // Fit ~256px palette width
    const displayTile = tileSize * scale;
    const cols = Math.floor(tileset.width / tileSize);

    this.canvas.width = tileset.width * scale;
    this.canvas.height = tileset.height * scale;
    this.canvas.style.imageRendering = 'pixelated';

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0d0d12';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(tileset, 0, 0, this.canvas.width, this.canvas.height);

    // Highlight selected tile
    const selX = (this.selectedTileId % cols) * displayTile;
    const selY = Math.floor(this.selectedTileId / cols) * displayTile;
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(selX + 1, selY + 1, displayTile - 2, displayTile - 2);

    this.canvas.onclick = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const tx = Math.floor((e.clientX - rect.left) / displayTile);
      const ty = Math.floor((e.clientY - rect.top) / displayTile);
      const id = ty * cols + tx;
      if (id >= 0 && id < 256) {
        this.selectedTileId = id;
        this.onSelect(id);
        this.render(tileset, tileSize);
      }
    };
  }
}
