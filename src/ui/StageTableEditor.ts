import {
  StageEntry,
  parseStageTable,
  serializeStageTable,
} from '../core/formats/StageTblParser';

export interface StageEditorOptions {
  availableTilesets?: string[];
  onStagesChanged?: (stages: StageEntry[]) => void;
  onDownload: (buffer: ArrayBuffer, filename: string) => void;
}

const SCROLL_TYPES: Record<number, string> = {
  0: '0 - Fixed (No Scroll)',
  1: '1 - Move Slow',
  2: '2 - Follow Foreground',
  3: '3 - Hide Background',
  4: '4 - Hide Background (Alt)',
  5: '5 - Scroll Fast Left (Ironhead)',
  6: '6 - Scroll Left + Clouds (Outer Wall)',
  7: '7 - Scroll Left (Wind / Clouds)',
};

const BOSS_NAMES: Record<number, string> = {
  0: '0 - None',
  1: '1 - Omega',
  2: '2 - Balfrog',
  3: '3 - Monster X',
  4: '4 - Core',
  5: '5 - Ironhead',
  6: '6 - Dragon Sisters',
  7: '7 - Undead Core',
  8: '8 - Heavy Press',
  9: '9 - Ballos',
};

export class StageTableEditor {
  private container: HTMLElement;
  private stages: StageEntry[];
  private options: StageEditorOptions;
  private selectedIndex = 0;
  private filterText = '';

  constructor(
    container: HTMLElement,
    stages: StageEntry[],
    options: StageEditorOptions
  ) {
    this.container = container;
    this.stages = stages;
    this.options = options;

    if (this.stages.length === 0) {
      this.selectedIndex = -1;
    }

    this.render();
  }

  private reindex(): void {
    this.stages.forEach((s, idx) => {
      s.index = idx;
    });

    this.options.onStagesChanged?.(this.stages);
  }

  private addStage(): void {
    const nextIdx = this.stages.length;

    this.stages.push({
      index: nextIdx,
      tileset: 'Pens',
      filename: `Stage${nextIdx}`,
      scrollType: 0,
      background: 'bk0',
      npcSheet1: 'Guest',
      npcSheet2: '0',
      bossNo: 0,
      name: 'New Stage',
      jpName: '',
    });

    this.selectedIndex = nextIdx;

    this.reindex();
    this.render();
  }

  private duplicateSelected(): void {
    if (
      this.selectedIndex < 0 ||
      !this.stages[this.selectedIndex]
    ) {
      return;
    }

    const src = this.stages[this.selectedIndex];

    const copy: StageEntry = {
      ...src,
      index: this.stages.length,
      filename: `${src.filename}_copy`.slice(0, 31),
      name: `${src.name} (Copy)`.slice(0, 34),
    };

    this.stages.splice(this.selectedIndex + 1, 0, copy);
    this.selectedIndex += 1;

    this.reindex();
    this.render();
  }

  private deleteSelected(): void {
    if (
      this.selectedIndex < 0 ||
      !this.stages[this.selectedIndex]
    ) {
      return;
    }

    this.stages.splice(this.selectedIndex, 1);

    if (this.selectedIndex >= this.stages.length) {
      this.selectedIndex = this.stages.length - 1;
    }

    this.reindex();
    this.render();
  }

  public render(): void {
    const filtered = this.stages.filter((s) => {
      if (!this.filterText) return true;

      const q = this.filterText.toLowerCase();

      return (
        String(s.index).includes(q) ||
        s.filename.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.tileset.toLowerCase().includes(q)
      );
    });

    const selected =
      this.selectedIndex >= 0
        ? this.stages[this.selectedIndex]
        : null;

    const datalistOptions = (this.options.availableTilesets ?? [])
      .map((t) => `<option value="${t}"></option>`)
      .join('');

    this.container.innerHTML = `
      <div style="display:flex; flex-direction:column; height:100%; background:#1e1e1e; color:#eee;">

        <!-- Top Toolbar -->
        <div style="padding:10px 16px; background:#2d2d30; border-bottom:1px solid #333; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">

          <strong>Stage Table (${this.stages.length} stages)</strong>

          <label style="padding:4px 10px; background:#0e639c; color:#fff; border-radius:4px; cursor:pointer; font-size:13px;">
            Import stage.tbl / mrmap.bin
            <input type="file" id="stg-import" accept=".tbl,.bin" hidden />
          </label>

          <button id="stg-add" style="padding:4px 10px; background:#3c3c3c; color:#eee; border:1px solid #555; border-radius:4px; cursor:pointer;">
            + Add Stage
          </button>

          <button id="stg-dup" ${!selected ? 'disabled' : ''} style="padding:4px 10px; background:#3c3c3c; color:#eee; border:1px solid #555; border-radius:4px; cursor:pointer;">
            Duplicate
          </button>

          <button id="stg-del" ${!selected ? 'disabled' : ''} style="padding:4px 10px; background:#8e2424; color:#fff; border:none; border-radius:4px; cursor:pointer;">
            Delete
          </button>

          <div style="margin-left:auto; display:flex; gap:8px;">

            <button id="export-stage-tbl" style="padding:4px 10px; background:#2e7d32; color:#fff; border:none; border-radius:4px; cursor:pointer;">
              Save stage.tbl
            </button>

            <button id="export-mrmap-bin" style="padding:4px 10px; background:#2e7d32; color:#fff; border:none; border-radius:4px; cursor:pointer;">
              Save mrmap.bin
            </button>

          </div>
        </div>

        <!-- Main Split View -->
        <div style="flex:1; display:flex; overflow:hidden;">

          <!-- Left Stage List -->
          <div style="width:320px; border-right:1px solid #333; display:flex; flex-direction:column; background:#252526;">

            <div style="padding:8px; border-bottom:1px solid #333;">
              <input
                id="stg-search"
                type="text"
                placeholder="Filter by ID, filename, or title..."
                value="${this.filterText}"
                style="width:100%; box-sizing:border-box; padding:6px 8px; background:#1e1e1e; color:#eee; border:1px solid #444; border-radius:4px;"
              />
            </div>

            <div id="stg-list" style="flex:1; overflow-y:auto;">
              ${filtered
                .map(
                  (s) => `
                    <div
                      data-idx="${s.index}"
                      class="stg-row"
                      style="padding:8px 12px; cursor:pointer; border-bottom:1px solid #2d2d2d; background:${
                        s.index === this.selectedIndex
                          ? '#094771'
                          : 'transparent'
                      };"
                    >
                      <div style="font-size:13px; font-weight:600;">
                        <span style="color:#888; font-family:monospace;">
                          #${String(s.index).padStart(2, '0')}
                        </span>
                        ${s.filename || '(unnamed)'}
                      </div>

                      <div style="font-size:12px; color:#bbb;">
                        ${s.name || 'No Title'}
                        <span style="color:#777;">• Prt${s.tileset}</span>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>

          <!-- Right Property Inspector -->
          <div style="flex:1; padding:20px; overflow-y:auto;">
            ${
              selected
                ? `
                  <h3 style="margin-top:0;">
                    Stage #${selected.index} — ${selected.filename}
                  </h3>

                  <datalist id="tileset-stems">
                    ${datalistOptions}
                  </datalist>

                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:14px; max-width:720px;">

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>Map Filename (max 31 chars)</span>
                      <input
                        id="fld-filename"
                        type="text"
                        maxlength="31"
                        value="${selected.filename}"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      />
                    </label>

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>Display Name (max 34 chars)</span>
                      <input
                        id="fld-name"
                        type="text"
                        maxlength="34"
                        value="${selected.name}"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      />
                    </label>

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>Tileset (Prt* stem)</span>
                      <input
                        id="fld-tileset"
                        type="text"
                        maxlength="31"
                        list="tileset-stems"
                        value="${selected.tileset}"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      />
                    </label>

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>Background (bk* stem)</span>
                      <input
                        id="fld-bg"
                        type="text"
                        maxlength="31"
                        value="${selected.background}"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      />
                    </label>

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>Background Scroll Type</span>
                      <select
                        id="fld-scroll"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      >
                        ${Object.entries(SCROLL_TYPES)
                          .map(
                            ([val, label]) =>
                              `<option value="${val}" ${
                                Number(val) === selected.scrollType
                                  ? 'selected'
                                  : ''
                              }>${label}</option>`
                          )
                          .join('')}
                      </select>
                    </label>

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>Special Boss ID</span>
                      <select
                        id="fld-boss"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      >
                        ${Object.entries(BOSS_NAMES)
                          .map(
                            ([val, label]) =>
                              `<option value="${val}" ${
                                Number(val) === selected.bossNo
                                  ? 'selected'
                                  : ''
                              }>${label}</option>`
                          )
                          .join('')}
                      </select>
                    </label>

                    <label style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
                      <span>NPC Sheet 1 (Npc* stem)</span>
                      <input
                        id="fld-npc1"
                        type="text"
                        maxlength="31"
                        value="${selected.npcSheet1}"
                        style="padding:6px; background:#111; color:#eee; border:1px solid #444; border-radius:4px;"
                      />
                    </label>

                    <!-- Remaining property fields were not included in the supplied paste. -->

                  </div>
                `
                : `
                  <div style="color:#888; text-align:center; padding:40px;">
                    No stages loaded. Click Import stage.tbl / mrmap.bin or + Add Stage.
                  </div>
                `
            }
          </div>
        </div>
      </div>
    `;

    this.bindEvents(selected);
  }

  private bindEvents(selected: StageEntry | null): void {
    // ----------------------------------------------------------
    // Import Stage Table
    // ----------------------------------------------------------

    this.container
      .querySelector('#stg-import')
      ?.addEventListener('change', async (e) => {
        const file = (
          e.target as HTMLInputElement
        ).files?.[0];

        if (!file) return;

        try {
          const parsed = parseStageTable(
            await file.arrayBuffer()
          );

          this.stages.length = 0;
          this.stages.push(...parsed);

          this.selectedIndex =
            this.stages.length > 0 ? 0 : -1;

          this.options.onStagesChanged?.(this.stages);

          this.render();

        } catch (err) {
          alert(`Failed to parse ${file.name}: ${err}`);
        }
      });

    // ----------------------------------------------------------
    // Stage Management
    // ----------------------------------------------------------

    this.container
      .querySelector('#stg-add')
      ?.addEventListener('click', () => this.addStage());

    this.container
      .querySelector('#stg-dup')
      ?.addEventListener('click', () => this.duplicateSelected());

    this.container
      .querySelector('#stg-del')
      ?.addEventListener('click', () => this.deleteSelected());

    // ----------------------------------------------------------
    // Export Stage Tables
    // ----------------------------------------------------------

    this.container
      .querySelector('#export-stage-tbl')
      ?.addEventListener('click', () => {
        this.options.onDownload(
          serializeStageTable(this.stages, false),
          'stage.tbl'
        );
      });

    this.container
      .querySelector('#export-mrmap-bin')
      ?.addEventListener('click', () => {
        this.options.onDownload(
          serializeStageTable(this.stages, true),
          'mrmap.bin'
        );
      });

    // ----------------------------------------------------------
    // Search / Filter
    // ----------------------------------------------------------

    const searchInput = this.container.querySelector(
      '#stg-search'
    ) as HTMLInputElement | null;

    searchInput?.addEventListener('input', (e) => {
      this.filterText = (
        e.target as HTMLInputElement
      ).value;

      this.render();

      const nextInput = this.container.querySelector(
        '#stg-search'
      ) as HTMLInputElement | null;

      nextInput?.focus();

      nextInput?.setSelectionRange(
        this.filterText.length,
        this.filterText.length
      );
    });

    // ----------------------------------------------------------
    // Select Stage
    // ----------------------------------------------------------

    this.container.querySelectorAll('.stg-row').forEach((row) => {
      row.addEventListener('click', () => {
        this.selectedIndex = Number(
          (row as HTMLElement).dataset.idx
        );

        this.render();
      });
    });

    if (!selected) return;

    // ----------------------------------------------------------
    // Text Field Binding
    // ----------------------------------------------------------

    const bindText = (
      selector: string,
      key: keyof StageEntry
    ) => {
      this.container
        .querySelector(selector)
        ?.addEventListener('input', (e) => {
          (selected[key] as string) = (
            e.target as HTMLInputElement
          ).value;

          this.options.onStagesChanged?.(this.stages);

          const row = this.container.querySelector(
            `.stg-row[data-idx="${selected.index}"]`
          );

          if (row) {
            row.innerHTML = `
              <div style="font-size:13px; font-weight:600;">
                <span style="color:#888; font-family:monospace;">
                  #${String(selected.index).padStart(2, '0')}
                </span>
                ${selected.filename || '(unnamed)'}
              </div>

              <div style="font-size:12px; color:#bbb;">
                ${selected.name || 'No Title'}
                <span style="color:#777;">
                  • Prt${selected.tileset}
                </span>
              </div>
            `;
          }
        });
    };

    // ----------------------------------------------------------
    // Select Field Binding
    // ----------------------------------------------------------

    const bindSelect = (
      selector: string,
      key: 'scrollType' | 'bossNo'
    ) => {
      this.container
        .querySelector(selector)
        ?.addEventListener('change', (e) => {
          selected[key] = Number(
            (e.target as HTMLSelectElement).value
          );

          this.options.onStagesChanged?.(this.stages);
        });
    };

    // ----------------------------------------------------------
    // Bind All Fields
    // ----------------------------------------------------------

    bindText('#fld-filename', 'filename');
    bindText('#fld-name', 'name');
    bindText('#fld-tileset', 'tileset');
    bindText('#fld-bg', 'background');
    bindText('#fld-npc1', 'npcSheet1');
    bindText('#fld-npc2', 'npcSheet2');

    bindSelect('#fld-scroll', 'scrollType');
    bindSelect('#fld-boss', 'bossNo');
  }
}