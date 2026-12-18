import {
  StageEntry,
  parseStageTable,
  serializeStageTable,
} from '../core/formats/StageTblParser';

import {
  parseCsPlus2026Campaigns,
} from '../core/formats/JsonStageTableParser';

export interface StageTableEditorCallbacks {
  availableTilesets: string[];
  onStagesChanged: () => void;
  onDownload: (buffer: ArrayBuffer, filename: string) => void;
}

export class StageTableEditor {
  private container: HTMLElement;
  private stages: StageEntry[];
  private callbacks: StageTableEditorCallbacks;
  private selectedIndex = 0;

  constructor(
    container: HTMLElement,
    stages: StageEntry[],
    callbacks: StageTableEditorCallbacks
  ) {
    this.container = container;
    this.stages = stages;
    this.callbacks = callbacks;

    this.render();
  }

  private render(): void {
    if (
      this.stages.length > 0 &&
      this.selectedIndex >= this.stages.length
    ) {
      this.selectedIndex = this.stages.length - 1;
    }

    this.container.innerHTML = [
      '<div class="mm-ribbon" style="gap:10px; align-items:center;">',
      '<div class="mm-ribbon-group">',
      '<div class="mm-ribbon-title">Stage Table (Mapdata)</div>',
      '<div style="display:flex; gap:6px; align-items:center;">',
      '<label class="mm-btn">Load stage.tbl / mrmap.bin<input type="file" id="tbl-file-picker" accept=".tbl,.bin" hidden /></label>',
      '<label class="mm-btn" title="Import a CS+ 2026 Stage/Table folder containing numbered Metadata.json subfolders">Import CS+26 Table Folder<input type="file" id="tbl-json-folder-picker" webkitdirectory multiple hidden /></label>',
      '<button id="tbl-add-btn" class="mm-btn mm-btn-primary">+ Add Stage</button>',
      '<button id="tbl-del-btn" class="mm-btn" style="background:#8e2424; color:#fff;">Delete Stage</button>',
      '<button id="tbl-save-btn" class="mm-btn mm-btn-save">Save stage.tbl</button>',
      '</div>',
      '</div>',
      `<span style="margin-left:auto; color:var(--text-muted); font-size:11px;">Total Stages: ${this.stages.length}</span>`,
      '</div>',
      '<div class="mm-viewport-split">',
      '<div style="flex:1; overflow:auto; background:var(--bg-app);">',
      '<table class="mm-data-table">',
      '<thead><tr>',
      '<th>#</th><th>Map Name</th><th>Filename</th><th>Tileset</th><th>Background</th><th>Scroll</th><th>NPC 1</th><th>NPC 2</th><th>Boss</th>',
      '</tr></thead>',
      '<tbody id="tbl-rows"></tbody>',
      '</table>',
      '</div>',
      '<aside id="tbl-inspector" class="mm-inspector" style="width:280px;"></aside>',
      '</div>',
    ].join('');

    const tbody = document.getElementById('tbl-rows')!;

    tbody.innerHTML = this.stages
      .map((s, idx) => {
        const active =
          idx === this.selectedIndex
            ? ' class="active"'
            : '';

        return `<tr data-idx="${idx}"${active}>
          <td>${s.index}</td>
          <td>${s.name || '(Unnamed)'}</td>
          <td>${s.filename}</td>
          <td>${s.tileset}</td>
          <td>${s.background}</td>
          <td>${s.scrollType}</td>
          <td>${s.npcSheet1}</td>
          <td>${s.npcSheet2}</td>
          <td>${s.bossNo}</td>
        </tr>`;
      })
      .join('');

    tbody.querySelectorAll('tr').forEach((row) => {
      row.addEventListener('click', () => {
        this.selectedIndex = Number(
          (row as HTMLElement).dataset.idx
        );

        this.render();
      });
    });

    const fileInput = document.getElementById(
      'tbl-file-picker'
    ) as HTMLInputElement;

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;

      const parsed = parseStageTable(
        await file.arrayBuffer()
      );

      this.stages.length = 0;
      this.stages.push(...parsed);
      this.selectedIndex = 0;

      this.callbacks.onStagesChanged();
      this.render();
    });

    const jsonFolderPicker = document.getElementById(
      'tbl-json-folder-picker'
    ) as HTMLInputElement;

    jsonFolderPicker.addEventListener('change', async () => {
      if (
        !jsonFolderPicker.files ||
        jsonFolderPicker.files.length === 0
      ) {
        return;
      }

      const metaFiles: File[] = [];
      const expFiles: File[] = [];

      for (const file of Array.from(jsonFolderPicker.files)) {
        const lower = file.name.toLowerCase();

        const rel = (
          (file as File & { webkitRelativePath?: string })
            .webkitRelativePath || file.name
        )
          .toLowerCase()
          .replace(/\\/g, '/');

        if (/(?:^|\/)language(?:\/|$)/i.test(rel)) {
          continue;
        }

        if (
          lower === 'metadata.json' &&
          /(?:^|\/)table\/\d+\/metadata\.json$/i.test(rel)
        ) {
          metaFiles.push(file);
        } else if (lower === 'expansion.json') {
          expFiles.push(file);
        }
      }

      if (metaFiles.length > 0) {
        const groups = await parseCsPlus2026Campaigns(
          metaFiles,
          expFiles
        );

        if (groups.length > 0) {
          this.stages.length = 0;
          this.stages.push(...groups[0].stages);
          this.selectedIndex = 0;

          this.callbacks.onStagesChanged();
          this.render();
        }
      }

      jsonFolderPicker.value = '';
    });

    document.getElementById('tbl-add-btn')!.onclick = () => {
      const nextIdx = this.stages.length;

      this.stages.push({
        index: nextIdx,
        tileset: '0',
        filename: `Map${nextIdx}`,
        scrollType: 0,
        background: 'bk0',
        npcSheet1: '0',
        npcSheet2: '0',
        bossNo: 0,
        name: `New Stage ${nextIdx}`,
        jpName: '',
      });

      this.selectedIndex = nextIdx;

      this.callbacks.onStagesChanged();
      this.render();
    };

    document.getElementById('tbl-del-btn')!.onclick = () => {
      if (this.stages.length === 0) return;

      this.stages.splice(this.selectedIndex, 1);
      this.stages.forEach((s, i) => (s.index = i));

      this.selectedIndex = Math.max(
        0,
        this.selectedIndex - 1
      );

      this.callbacks.onStagesChanged();
      this.render();
    };

    document.getElementById('tbl-save-btn')!.onclick = () => {
      const buf = serializeStageTable(this.stages);
      this.callbacks.onDownload(buf, 'stage.tbl');
    };

    this.renderInspector();
  }

  private renderInspector(): void {
    const inspector = document.getElementById('tbl-inspector')!;
    const stage = this.stages[this.selectedIndex];

    if (!stage) {
      inspector.innerHTML =
        '<div class="mm-panel-header" style="margin:-10px -10px 8px;">Stage Properties</div>' +
        '<p style="color:var(--text-muted); font-size:11px;">No stage selected.</p>';

      return;
    }

    const datalist =
      this.callbacks.availableTilesets.length > 0
        ? `<datalist id="tileset-suggestions">${this.callbacks.availableTilesets
            .map((t) => `<option value="${t}"></option>`)
            .join('')}</datalist>`
        : '';

    inspector.innerHTML = [
      `<div class="mm-panel-header" style="margin:-10px -10px 8px;">Stage #${stage.index} Properties</div>`,
      datalist,
      '<label style="display:block; margin-bottom:6px;">Display Map Name:',
      `<input id="st-name" class="mm-input" type="text" value="${stage.name}" style="width:100%;" />`,
      '</label>',
      '<label style="display:block; margin-bottom:6px;">Map Filename (no .pxm):',
      `<input id="st-file" class="mm-input" type="text" value="${stage.filename}" style="width:100%;" />`,
      '</label>',
      '<label style="display:block; margin-bottom:6px;">Tileset (Prt*):',
      `<input id="st-tileset" class="mm-input" list="tileset-suggestions" type="text" value="${stage.tileset}" style="width:100%;" />`,
      '</label>',
      '<label style="display:block; margin-bottom:6px;">Background (bk*):',
      `<input id="st-bg" class="mm-input" type="text" value="${stage.background}" style="width:100%;" />`,
      '</label>',
      '<label style="display:block; margin-bottom:6px;">Scroll Type:',
      '<select id="st-scroll" class="mm-select" style="width:100%;">',
      `<option value="0" ${stage.scrollType === 0 ? 'selected' : ''}>0 - Fixed</option>`,
      `<option value="1" ${stage.scrollType === 1 ? 'selected' : ''}>1 - Move Slow</option>`,
      `<option value="2" ${stage.scrollType === 2 ? 'selected' : ''}>2 - Follow Foreground</option>`,
      `<option value="3" ${stage.scrollType === 3 ? 'selected' : ''}>3 - Hide</option>`,
      `<option value="4" ${stage.scrollType === 4 ? 'selected' : ''}>4 - Scroll Fast Left</option>`,
      `<option value="5" ${stage.scrollType === 5 ? 'selected' : ''}>5 - Scroll Clouds</option>`,
      `<option value="6" ${stage.scrollType === 6 ? 'selected' : ''}>6 - Scroll Clouds (2)</option>`,
      `<option value="7" ${stage.scrollType === 7 ? 'selected' : ''}>7 - Ironhead Boss</option>`,
      '</select>',
      '</label>',
      '<div style="display:flex; gap:6px; margin-bottom:6px;">',
      `<label style="flex:1;">NPC Sheet 1: <input id="st-npc1" class="mm-input" type="text" value="${stage.npcSheet1}" style="width:100%;" /></label>`,
      `<label style="flex:1;">NPC Sheet 2: <input id="st-npc2" class="mm-input" type="text" value="${stage.npcSheet2}" style="width:100%;" /></label>`,
      '</div>',
      '<label style="display:block; margin-bottom:6px;">Boss ID:',
      `<input id="st-boss" class="mm-input" type="number" value="${stage.bossNo}" style="width:100%;" />`,
      '</label>',
    ].join('');

    const bindStr = (
      id: string,
      key: keyof StageEntry
    ) => {
      document.getElementById(id)?.addEventListener(
        'input',
        (e) => {
          (stage[key] as string) = (
            e.target as HTMLInputElement
          ).value;

          this.callbacks.onStagesChanged();

          const activeRow = document.querySelector(
            '#tbl-rows tr.active'
          );

          if (activeRow) {
            activeRow.innerHTML = `<td>${stage.index}</td><td>${stage.name || '(Unnamed)'}</td><td>${stage.filename}</td><td>${stage.tileset}</td><td>${stage.background}</td><td>${stage.scrollType}</td><td>${stage.npcSheet1}</td><td>${stage.npcSheet2}</td><td>${stage.bossNo}</td>`;
          }
        }
      );
    };

    bindStr('st-name', 'name');
    bindStr('st-file', 'filename');
    bindStr('st-tileset', 'tileset');
    bindStr('st-bg', 'background');
    bindStr('st-npc1', 'npcSheet1');
    bindStr('st-npc2', 'npcSheet2');

    document.getElementById('st-scroll')?.addEventListener(
      'change',
      (e) => {
        stage.scrollType = Number(
          (e.target as HTMLSelectElement).value
        );

        this.callbacks.onStagesChanged();
      }
    );

    document.getElementById('st-boss')?.addEventListener(
      'input',
      (e) => {
        stage.bossNo =
          Number((e.target as HTMLInputElement).value) || 0;

        this.callbacks.onStagesChanged();
      }
    );
  }
}