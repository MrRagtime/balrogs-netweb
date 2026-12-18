import { ScriptFile, serializeScript } from '../core/formats/TscParser';

export interface TscCommandDoc {
  code: string;
  name: string;
  args: string;
  desc: string;
}

const COMMON_TSC_COMMANDS: TscCommandDoc[] = [
  { code: '<MSG', name: 'Message', args: '', desc: 'Display a message.' },
  { code: '<MS2', name: 'Message (alternate)', args: '', desc: 'Display an alternate message.' },
  { code: '<MS3', name: 'Message (alternate)', args: '', desc: 'Display another message variant.' },
  { code: '<NOD', name: 'Next', args: '', desc: 'Wait for the player to advance the message.' },
  { code: '<CLR', name: 'Clear', args: '', desc: 'Clear the current message box.' },
  { code: '<CLO', name: 'Close', args: '', desc: 'Close the current message box.' },
  { code: '<FAC', name: 'Face', args: 'XXXX', desc: 'Set the displayed character portrait.' },
  { code: '<WAI', name: 'Wait', args: 'XXXX', desc: 'Wait for a specified number of frames.' },
  { code: '<END', name: 'End Event', args: '', desc: 'End the current event.' },
  { code: '<EVE', name: 'Event', args: 'XXXX', desc: 'Start another event.' },
];

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[char];
  });
}

function highlightTsc(text: string): string {
  const escaped = escapeHtml(text);

  return escaped
    .replace(
      /(^#\d{4}.*$)/gm,
      '<span style="color:#ffd54f; font-weight:700;">$1</span>'
    )
    .replace(
      /(&lt;[A-Z0-9+-]{3})([0-9:]*)/g,
      '<span style="color:#4dd0e1;">$1</span><span style="color:#81c784;">$2</span>'
    );
}

export class ScriptEditorView {
  private container: HTMLElement;
  private filename: string;
  private script: ScriptFile;
  private faceSheet: HTMLCanvasElement | null;
  private onDownload: (buffer: ArrayBuffer, filename: string) => void;

  private selectedCmd: TscCommandDoc = COMMON_TSC_COMMANDS[0];
  private filterCmd = '';

  constructor(
    container: HTMLElement,
    filename: string,
    script: ScriptFile,
    faceSheet: HTMLCanvasElement | null,
    onDownload: (buffer: ArrayBuffer, filename: string) => void
  ) {
    this.container = container;
    this.filename = filename;
    this.script = script;
    this.faceSheet = faceSheet;
    this.onDownload = onDownload;

    this.render();
  }

  private drawPortrait(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d')!;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#181424';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (this.faceSheet) {
      // Misery portrait sits at row 2, col 1
      // (48x48 in 1x Face.pbm, 96x96 in 2x).
      const scale = this.faceSheet.width >= 576 ? 2 : 1;

      const sx = 48 * scale;
      const sy = 96 * scale;
      const sw = 48 * scale;
      const sh = 48 * scale;

      if (
        sx + sw <= this.faceSheet.width &&
        sy + sh <= this.faceSheet.height
      ) {
        ctx.drawImage(
          this.faceSheet,
          sx,
          sy,
          sw,
          sh,
          0,
          0,
          canvas.width,
          canvas.height
        );

        return;
      }
    }

    // Minimal stylized Misery silhouette fallback if Face.pbm isn't loaded.
    ctx.fillStyle = '#6c5ce7';
    ctx.fillRect(14, 16, 36, 36);

    ctx.fillStyle = '#ffeaa7';
    ctx.fillRect(22, 26, 8, 6);
    ctx.fillRect(36, 26, 8, 6);
  }

  public render(): void {
    const filtered = COMMON_TSC_COMMANDS.filter((c) => {
      if (!this.filterCmd) return true;

      const q = this.filterCmd.toLowerCase();

      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q)
      );
    });

    this.container.innerHTML = [
      '<div style="display:flex; height:100%; background:#121216; color:#e2e2e8; overflow:hidden;">',

      // Left Script Editor Column.
      '<div style="flex:1; display:flex; flex-direction:column; border-right:1px solid #3c3c4a; overflow:hidden;">',

      '<div style="padding:8px 12px; background:#1c1c24; border-bottom:1px solid #3c3c4a; display:flex; align-items:center; gap:12px;">',

      '<canvas id="tsc-portrait" width="64" height="64" style="border:1px solid #555; background:#111; flex-shrink:0;"></canvas>',

      '<div style="flex:1;">',

      `<div style="font-weight:700; font-size:13px; color:#b794f4;">${this.filename} <span style="font-weight:400; color:#999; font-size:11px;">(${this.script.isEncrypted ? 'Encrypted .tsc' : 'Plain .sjs'})</span></div>`,

      '<div style="font-size:11px; color:#aaa; margin-top:4px;">Events (#XXXX) highlight in gold; TSC commands (&lt;XXX) highlight in cyan.</div>',

      '<div style="margin-top:6px; display:flex; gap:6px;">',

      `<button id="tsc-save-btn" class="mm-btn mm-btn-save">Save ${this.filename}</button>`,
      '<button id="tsc-insert-btn" class="mm-btn">Insert Selected Command</button>',

      '</div>',
      '</div>',
      '</div>',

      // Highlighted Editor Stack.
      '<div style="position:relative; flex:1; background:#0c0c10; overflow:hidden;">',

      '<pre id="tsc-highlight" aria-hidden="true" style="position:absolute; inset:0; margin:0; padding:12px; font-family:Consolas, monospace; font-size:13px; line-height:1.45; white-space:pre-wrap; word-wrap:break-word; overflow:auto; pointer-events:none; color:#e0e0e0;"></pre>',

      '<textarea id="tsc-textarea" spellcheck="false" style="position:absolute; inset:0; width:100%; height:100%; box-sizing:border-box; margin:0; padding:12px; font-family:Consolas, monospace; font-size:13px; line-height:1.45; background:transparent; color:transparent; caret-color:#ffffff; border:none; outline:none; resize:none; overflow:auto; white-space:pre-wrap; word-wrap:break-word;"></textarea>',

      '</div>',
      '</div>',

      // Right TSC Command Reference Sidebar.
      '<aside style="width:270px; background:#18181e; display:flex; flex-direction:column; flex-shrink:0;">',

      '<div style="padding:8px; background:#22222c; border-bottom:1px solid #3c3c4a;">',

      `<div style="font-weight:700; color:#ffd54f; font-size:12px;">Command ${this.selectedCmd.code}</div>`,

      `<div style="font-size:11px; color:#4dd0e1; font-family:monospace; margin:2px 0;">${this.selectedCmd.code}${this.selectedCmd.args}</div>`,

      `<div style="font-size:11px; color:#ccc; min-height:28px;">${this.selectedCmd.desc}</div>`,

      '</div>',

      `<input id="tsc-cmd-search" class="mm-filter-input" type="text" placeholder="Filter TSC commands..." value="${escapeHtml(this.filterCmd)}" />`,

      '<div style="flex:1; overflow-y:auto;">',

      filtered
        .map(
          (cmd) =>
            `<div data-code="${cmd.code}" class="tsc-cmd-row" style="padding:4px 8px; cursor:pointer; border-bottom:1px solid #22222a; font-size:11px; display:flex; justify-content:space-between; background:${
              cmd.code === this.selectedCmd.code
                ? '#333378'
                : 'transparent'
            };">` +
            `<span style="color:#4dd0e1; font-family:monospace; font-weight:600;">${cmd.code}</span>` +
            `<span style="color:#ccc;">${cmd.name}</span>` +
            '</div>'
        )
        .join(''),

      '</div>',
      '</aside>',
      '</div>',
    ].join('');

    const portrait = this.container.querySelector(
      '#tsc-portrait'
    ) as HTMLCanvasElement;

    this.drawPortrait(portrait);

    const textarea = this.container.querySelector(
      '#tsc-textarea'
    ) as HTMLTextAreaElement;

    const highlight = this.container.querySelector(
      '#tsc-highlight'
    ) as HTMLPreElement;

    textarea.value = this.script.text;
    highlight.innerHTML = highlightTsc(this.script.text) + '\n';

    textarea.addEventListener('input', () => {
      this.script.text = textarea.value;
      highlight.innerHTML = highlightTsc(textarea.value) + '\n';
    });

    textarea.addEventListener('scroll', () => {
      highlight.scrollTop = textarea.scrollTop;
      highlight.scrollLeft = textarea.scrollLeft;
    });

    this.container
      .querySelector('#tsc-save-btn')
      ?.addEventListener('click', () => {
        this.onDownload(
          serializeScript(this.script.text, this.script.isEncrypted),
          this.filename
        );
      });

    this.container
      .querySelector('#tsc-insert-btn')
      ?.addEventListener('click', () => {
        const insertStr = `${this.selectedCmd.code}${this.selectedCmd.args}`;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;

        textarea.value =
          textarea.value.slice(0, start) +
          insertStr +
          textarea.value.slice(end);

        this.script.text = textarea.value;
        highlight.innerHTML = highlightTsc(textarea.value) + '\n';

        textarea.focus();

        textarea.setSelectionRange(
          start + insertStr.length,
          start + insertStr.length
        );
      });

    const cmdSearch = this.container.querySelector(
      '#tsc-cmd-search'
    ) as HTMLInputElement;

    cmdSearch?.addEventListener('input', (e) => {
      this.filterCmd = (e.target as HTMLInputElement).value;

      this.render();

      const next = this.container.querySelector(
        '#tsc-cmd-search'
      ) as HTMLInputElement;

      next?.focus();
      next?.setSelectionRange(
        this.filterCmd.length,
        this.filterCmd.length
      );
    });

    this.container.querySelectorAll('.tsc-cmd-row').forEach((row) => {
      row.addEventListener('click', () => {
        const code = (row as HTMLElement).dataset.code;

        const found = COMMON_TSC_COMMANDS.find(
          (c) => c.code === code
        );

        if (found) {
          this.selectedCmd = found;
          this.render();
        }
      });
    });
  }
}
