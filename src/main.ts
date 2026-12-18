import './styles/magica.css';
import { parsePxm, serializePxm, parsePxa, PxmMap } from './core/formats/PxmParser';
import { parsePxe, serializePxe, PxeEntity } from './core/formats/PxeParser';
import { parseNpcTbl, NpcTableEntry } from './core/formats/NpcTblParser';
import { parseStageTable, StageEntry } from './core/formats/StageTblParser';
import {
  parseCsPlus2026Campaigns,
  CampaignStageGroup,
} from './core/formats/JsonStageTableParser';
import { extractStagesFromExe } from './core/formats/ExeStageParser';
import { parseEntityInfo, EntityInfoEntry } from './core/formats/EntityInfoParser';
import { parseScript, ScriptFile } from './core/formats/TscParser';
import {
  BUILTIN_THEMES,
  applyEditorTheme,
  parseThemesInfo,
  EditorTheme,
} from './core/formats/ThemeParser';
import { HistoryManager } from './core/HistoryManager';
import { loadTilesetImage, keyBlackTransparent } from './renderer/TilesetLoader';
import { MapRenderer } from './renderer/MapRenderer';
import { NpcSpriteResolver } from './renderer/NpcSpriteResolver';
import { TilesetPalette } from './ui/TilesetPalette';
import { StageTableEditor } from './ui/StageTableEditor';
import { ScriptEditorView } from './ui/ScriptEditorView';
import { showAboutHelpModal } from './ui/AboutHelpModal';
import { attachHorizontalResizer } from './ui/SplitResizer';

interface OpenMapSession {
  tabId: string;
  mapKey: string;
  displayFilename: string;
  campaignId: string;
  stageIndex: number | null;
  history: HistoryManager;
  zoom: number;
  selectedTileset: string;
  scrollLeft: number;
  scrollTop: number;
}

const loadedMaps = new Map<string, PxmMap>();
const loadedEntities = new Map<string, PxeEntity[]>();
const loadedTileAttrs = new Map<string, Uint8Array>();
const loadedScripts = new Map<string, ScriptFile>();
const loadedTilesets = new Map<string, HTMLCanvasElement>();
const loadedImages = new Map<string, HTMLCanvasElement>();

let npcTable: NpcTableEntry[] = [];
let campaignGroups: CampaignStageGroup[] = [];
let entityInfo = new Map<number, EntityInfoEntry>();

const collapsedCampaigns = new Set<string>();
const openMapTabs = new Map<string, OpenMapSession>();

let activeTabId: string | null = null;
let mapFilterText = '';
let lastStageSource = 'Fallback (.pxm filenames)';

const APP_BRAND_NAME = "Balrog's NetWeb";

const availableThemes = new Map<string, EditorTheme>(
  BUILTIN_THEMES.map((t) => [t.id, t])
);

const savedThemeId = localStorage.getItem('mm-theme') || 'balrog';
const initialTheme = availableThemes.get(savedThemeId) ?? BUILTIN_THEMES[0];

applyEditorTheme(initialTheme);

fetch('./default_entityInfo.txt')
  .then((res) => (res.ok ? res.text() : ''))
  .then((txt) => {
    if (txt) entityInfo = parseEntityInfo(txt);
  })
  .catch(() => {});

document.body.innerHTML = [
  '<header class="mm-menubar">',
  `<span id="app-brand" class="mm-brand" style="display:inline-flex; align-items:center; gap:6px;"><img src="./favicon.svg" width="16" height="16" style="image-rendering:pixelated;" alt="" />${APP_BRAND_NAME}</span>`,
  '<label class="mm-btn mm-btn-primary">Open Folder<input type="file" id="folder-picker" webkitdirectory multiple hidden /></label>',
  '<label class="mm-btn">Open Files<input type="file" id="file-picker" multiple hidden /></label>',
  '<button id="unload-mod-btn" class="mm-btn" disabled>Unload Mod</button>',
  '<button id="menu-mapdata-btn" class="mm-btn">Mapdata (stage.tbl)</button>',
  '<label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; margin-left:6px;">Theme:',
  '<select id="theme-select" class="mm-select"></select>',
  '</label>',
  '<label class="mm-btn" title="Import a Dog Studio themesinfo.txt file">Import Theme<input type="file" id="theme-picker" accept=".txt" multiple hidden /></label>',
  '<span id="menu-status" style="margin-left:auto; color:var(--text-muted); font-size:11px; margin-right:8px;">No data/ folder loaded</span>',
  '<button id="menu-help-btn" class="mm-btn">Help</button>',
  '<button id="menu-about-btn" class="mm-btn">About</button>',
  '</header>',
  '<div class="mm-shell">',
  '<aside id="left-sidebar" class="mm-sidebar">',
  '<div class="mm-panel-header">Map Listing</div>',
  '<input id="map-filter" class="mm-filter-input" type="text" placeholder="Filter Maps..." />',
  '<ul id="file-list" class="mm-map-list"></ul>',
  '</aside>',
  '<div id="sidebar-resizer" class="mm-resizer"></div>',
  '<div style="flex:1; display:flex; flex-direction:column; min-width:0; min-height:0; overflow:hidden;">',
  '<div id="open-tabs-bar" class="mm-open-tabs" style="display:none;"></div>',
  '<main id="workspace" class="mm-center">',
  '<div style="padding:20px; color:var(--text-muted);">Click <strong>Open Folder</strong> or <strong>Open Files</strong> in the top menu bar to load your Cave Story mod.</div>',
  '</main>',
  '</div>',
  '</div>',
].join('');

const themeSelect = document.getElementById('theme-select') as HTMLSelectElement;
const themePicker = document.getElementById('theme-picker') as HTMLInputElement;
const folderPicker = document.getElementById('folder-picker') as HTMLInputElement;
const filePicker = document.getElementById('file-picker') as HTMLInputElement;
const unloadBtn = document.getElementById('unload-mod-btn') as HTMLButtonElement;
const menuStatus = document.getElementById('menu-status')!;
const mapFilterInput = document.getElementById('map-filter') as HTMLInputElement;
const fileListEl = document.getElementById('file-list')!;
const openTabsBar = document.getElementById('open-tabs-bar')!;
const workspaceEl = document.getElementById('workspace')!;
const menuMapdataBtn = document.getElementById('menu-mapdata-btn') as HTMLButtonElement;

attachHorizontalResizer(
  document.getElementById('sidebar-resizer')!,
  document.getElementById('left-sidebar')!,
  'left',
  150,
  480
);

function getCampaignFromPath(relPath: string): string {
  const norm = relPath.replace(/\\/g, '/');
  const match = norm.match(/(?:^|\/)expansion\/([^/]+)\//i);

  return match ? match[1].toLowerCase() : 'main';
}

function makeAssetKey(campaignId: string, filename: string): string {
  return `${campaignId}:${filename}`;
}

function splitAssetKey(key: string): {
  campaignId: string;
  filename: string;
} {
  const sep = key.indexOf(':');

  return sep !== -1
    ? { campaignId: key.slice(0, sep), filename: key.slice(sep + 1) }
    : { campaignId: 'main', filename: key };
}

function compositeExpansionImage(
  expCanvas: HTMLCanvasElement,
  baseCanvas: HTMLCanvasElement | undefined,
  isTileset: boolean
): HTMLCanvasElement {
  const w = expCanvas.width;
  const h = expCanvas.height;
  const srcCtx = expCanvas.getContext('2d')!;
  const expData = srcCtx.getImageData(0, 0, w, h);
  const data = expData.data;

  const outW = baseCanvas ? Math.max(w, baseCanvas.width) : w;
  const outH = baseCanvas ? Math.max(h, baseCanvas.height) : h;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;

  const outCtx = out.getContext('2d')!;
  outCtx.imageSmoothingEnabled = false;

  if (baseCanvas) {
    outCtx.drawImage(baseCanvas, 0, 0);
  }

  const outImg = outCtx.getImageData(0, 0, outW, outH);
  const outPx = outImg.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const oi = (y * outW + x) * 4;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (
        Math.abs(r - 250) <= 2 &&
        Math.abs(g - 175) <= 2 &&
        Math.abs(b - 250) <= 2
      ) {
        continue;
      }

      if (r === 0 && g === 0 && b === 0 && a > 0) {
        outPx[oi] = 0;
        outPx[oi + 1] = 0;
        outPx[oi + 2] = 0;
        outPx[oi + 3] = isTileset ? 255 : 0;
        continue;
      }

      if (a === 0) {
        continue;
      }

      outPx[oi] = r;
      outPx[oi + 1] = g;
      outPx[oi + 2] = b;
      outPx[oi + 3] = a;
    }
  }

  outCtx.putImageData(outImg, 0, 0);

  return out;
}

function findStageMeta(
  campaignId: string,
  baseName: string,
  stageIndex?: number | null
): StageEntry | null {
  const group = campaignGroups.find((g) => g.campaignId === campaignId);

  if (group) {
    if (stageIndex !== null && stageIndex !== undefined) {
      const byIdx = group.stages.find((s) => s.index === stageIndex);
      if (byIdx) return byIdx;
    }

    const byName = group.stages.find(
      (s) => s.filename.toLowerCase() === baseName.toLowerCase()
    );

    if (byName) return byName;
  }

  const mainGroup = campaignGroups.find((g) => g.campaignId === 'main');

  if (mainGroup) {
    return (
      mainGroup.stages.find(
        (s) => s.filename.toLowerCase() === baseName.toLowerCase()
      ) ?? null
    );
  }

  return null;
}

function resolveBestTilesetKey(
  campaignId: string,
  targetPrtStem: string
): string {
  const target = targetPrtStem.toLowerCase();
  const keys = Array.from(loadedTilesets.keys());

  const findIn = (cid: string): string | undefined => {
    const matches = keys.filter((k) => {
      const { campaignId: kCid, filename } = splitAssetKey(k);

      if (kCid !== cid) return false;

      const stem = filename
        .replace(/\.[^.]+$/, '')
        .replace(/\.\d+$/, '')
        .toLowerCase();

      return stem === target;
    });

    return matches.find((k) => /\.1\.[^.]+$/i.test(k)) ?? matches[0];
  };

  if (campaignId !== 'main') {
    const exp = findIn(campaignId);
    if (exp) return exp;
  }

  const base = findIn('main');
  if (base) return base;

    return keys.find((k) => /\.1\.[^.]+$/i.test(k)) ?? keys[0] ?? '';
}

function rebuildThemeDropdown(selectedId: string): void {
  themeSelect.innerHTML = Array.from(availableThemes.values())
    .map(
      (t) =>
        `<option value="${t.id}" ${t.id === selectedId ? 'selected' : ''}>${t.label}</option>`
    )
    .join('');
}

rebuildThemeDropdown(initialTheme.id);

themeSelect.addEventListener('change', () => {
  const chosen = availableThemes.get(themeSelect.value);

  if (!chosen) return;

  applyEditorTheme(chosen);
  localStorage.setItem('mm-theme', chosen.id);
});

let lastThemeWheelTime = 0;

themeSelect.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    e.stopPropagation();
    themeSelect.blur();

    const now = performance.now();

    if (now - lastThemeWheelTime < 60) return;
    if (e.deltaY === 0) return;

    lastThemeWheelTime = now;

    const total = themeSelect.options.length;
    if (total === 0) return;

    const step = e.deltaY > 0 ? 1 : -1;
    const nextIndex = Math.max(
      0,
      Math.min(total - 1, themeSelect.selectedIndex + step)
    );

    if (nextIndex !== themeSelect.selectedIndex) {
      themeSelect.selectedIndex = nextIndex;
      themeSelect.dispatchEvent(new Event('change'));
    }
  },
  { passive: false }
);

themePicker.addEventListener('change', async () => {
  if (!themePicker.files || themePicker.files.length === 0) return;

  let lastImportedId: string | null = null;

  for (const file of Array.from(themePicker.files)) {
    const text = await file.text();

    const relPath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;

    const folderOrStem = relPath.includes('/')
      ? relPath.split('/').slice(-2, -1)[0]
      : file.name.replace(/\.txt$/i, '');

    const themeId = `custom_${folderOrStem
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')}`;

    const customTheme = parseThemesInfo(themeId, text);

    availableThemes.set(customTheme.id, customTheme);
    lastImportedId = customTheme.id;
  }

  if (lastImportedId) {
    rebuildThemeDropdown(lastImportedId);
    themeSelect.value = lastImportedId;
    themeSelect.dispatchEvent(new Event('change'));
  }

  themePicker.value = '';
});

function renderOpenTabs(): void {
  if (openMapTabs.size === 0) {
    openTabsBar.style.display = 'none';
    openTabsBar.innerHTML = '';
    return;
  }

  openTabsBar.style.display = 'flex';
  openTabsBar.innerHTML = '';

  for (const [tabId, sess] of openMapTabs) {
    const base = sess.displayFilename.replace(/\.pxm$/i, '');
    const meta = findStageMeta(sess.campaignId, base, sess.stageIndex);
    const prefix = sess.campaignId !== 'main' ? `[${sess.campaignId}] ` : '';

    const tabTitle = meta?.name
      ? `${prefix}${base} (${meta.name})`
      : `${prefix}${sess.displayFilename}`;

    const tab = document.createElement('div');
    tab.className = `mm-map-tab${tabId === activeTabId ? ' active' : ''}`;

    const labelSpan = document.createElement('span');
    labelSpan.textContent = tabTitle;

    const closeBtn = document.createElement('span');
    closeBtn.className = 'mm-map-tab-close';
    closeBtn.textContent = '×';
    closeBtn.title = 'Close map tab';

    closeBtn.onclick = (e) => {
      e.stopPropagation();
      openMapTabs.delete(tabId);

      if (activeTabId === tabId) {
        const remainingIds = Array.from(openMapTabs.keys());
        const nextId = remainingIds[remainingIds.length - 1] ?? null;

        activeTabId = nextId;

        const nextSess = nextId ? openMapTabs.get(nextId) : null;

        if (nextSess && loadedMaps.has(nextSess.mapKey)) {
          showMapViewport(nextSess.tabId, loadedMaps.get(nextSess.mapKey)!);
        } else {
          window.onkeydown = null;
          workspaceEl.innerHTML =
            'Select a map from Map Listing on the left.';
        }
      }

      renderSidebar();
      renderOpenTabs();
    };

    tab.append(labelSpan, closeBtn);

    tab.onclick = () => {
      if (activeTabId === tabId) return;

      activeTabId = tabId;

      renderSidebar();
      renderOpenTabs();

      if (loadedMaps.has(sess.mapKey)) {
        showMapViewport(tabId, loadedMaps.get(sess.mapKey)!);
      }
    };

    openTabsBar.appendChild(tab);
  }
}

function openMapTab(
  mapKey: string,
  campaignContext?: string,
  stageIndex: number | null = null
): void {
  const map = loadedMaps.get(mapKey);

  if (!map) return;

  const {
    campaignId: mapOwnerCampaign,
    filename: displayFilename,
  } = splitAssetKey(mapKey);

  const campaignId = campaignContext ?? mapOwnerCampaign;
  const tabId = `${campaignId}:${stageIndex ?? 'raw'}:${mapKey}`;

  if (!openMapTabs.has(tabId)) {
    const baseName = displayFilename.replace(/\.pxm$/i, '');
    const stageMeta = findStageMeta(campaignId, baseName, stageIndex);

    const targetPrt = stageMeta
      ? `prt${stageMeta.tileset.toLowerCase()}`
      : `prt${baseName.toLowerCase()}`;

    const selectedTileset = resolveBestTilesetKey(campaignId, targetPrt);
    const tsCanvas = loadedTilesets.get(selectedTileset);

    const isCsPlus2026 =
      lastStageSource.startsWith('CS+ 2026') ||
      (tsCanvas !== undefined && tsCanvas.width >= 512);

    openMapTabs.set(tabId, {
      tabId,
      mapKey,
      displayFilename,
      campaignId,
      stageIndex,
      history: new HistoryManager(50),
      zoom: isCsPlus2026 ? 1 : 2,
      selectedTileset,
      scrollLeft: 0,
      scrollTop: 0,
    });
  }

  activeTabId = tabId;

  renderSidebar();
  renderOpenTabs();
  showMapViewport(tabId, map);
}

function unloadMod(): void {
  loadedMaps.clear();
  loadedEntities.clear();
  loadedTileAttrs.clear();
  loadedScripts.clear();
  loadedTilesets.clear();
  loadedImages.clear();
  openMapTabs.clear();
  collapsedCampaigns.clear();

  npcTable = [];
  campaignGroups = [];
  activeTabId = null;
  mapFilterText = '';
  lastStageSource = 'Fallback (.pxm filenames)';

  mapFilterInput.value = '';
  folderPicker.value = '';
  filePicker.value = '';
  unloadBtn.disabled = true;

  window.onkeydown = null;

  menuStatus.textContent = 'No data/ folder loaded';
  fileListEl.innerHTML = '';

  renderOpenTabs();

  workspaceEl.innerHTML =
    'Mod unloaded. Click Open Folder or Open Files to load another mod.';
}

unloadBtn.onclick = unloadMod;

function downloadBinary(buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
}

function getFaceSheet(): HTMLCanvasElement | null {
  let fallback: HTMLCanvasElement | null = null;

  for (const [key, canvas] of loadedImages) {
    const { filename } = splitAssetKey(key);

    const stem = filename
      .replace(/\.[^.]+$/, '')
      .replace(/\.\d+$/, '')
      .toLowerCase();

    if (stem === 'face') {
      if (/\.1\.[^.]+$/i.test(filename)) return canvas;
      if (!fallback) fallback = canvas;
    }
  }

  return fallback;
}

function openMapdataTab(): void {
  window.onkeydown = null;

  const availableTilesets = Array.from(
    new Set(
      Array.from(loadedTilesets.keys()).map((k) =>
        splitAssetKey(k)
          .filename.replace(/^prt/i, '')
          .replace(/\.[^.]+$/, '')
          .replace(/\.\d+$/, '')
      )
    )
  ).sort((a, b) => a.localeCompare(b));

  if (campaignGroups.length === 0) {
    campaignGroups = [
      {
        campaignId: 'main',
        campaignName: 'Main Game',
        stages: [],
      },
    ];
  }

  new StageTableEditor(workspaceEl, campaignGroups[0].stages, {
    availableTilesets,
    onStagesChanged: () => {
      renderSidebar();
      renderOpenTabs();
    },
    onDownload: (buffer, filename) => downloadBinary(buffer, filename),
  });
}

menuMapdataBtn.onclick = openMapdataTab;

document.getElementById('menu-help-btn')!.onclick = () =>
  showAboutHelpModal('help');

document.getElementById('menu-about-btn')!.onclick = () =>
  showAboutHelpModal('about');

mapFilterInput.addEventListener('input', () => {
  mapFilterText = mapFilterInput.value.toLowerCase();
  renderSidebar();
});

async function ingestFiles(
  files: FileList | File[],
  replaceExisting: boolean
): Promise<void> {
  if (!files || files.length === 0) return;

  if (replaceExisting) {
    loadedMaps.clear();
    loadedEntities.clear();
    loadedTileAttrs.clear();
    loadedScripts.clear();
    loadedTilesets.clear();
    loadedImages.clear();
    openMapTabs.clear();
    collapsedCampaigns.clear();

    npcTable = [];
    campaignGroups = [];
    activeTabId = null;
    lastStageSource = 'Fallback (.pxm filenames)';
      const openedExeOnly =
    !replaceExisting &&
    loadedMaps.size === 0 &&
    Array.from(files).some((f) => f.name.toLowerCase().endsWith('.exe'));

  if (openedExeOnly) {
    const exeName =
      Array.from(files).find((f) => f.name.toLowerCase().endsWith('.exe'))?.name ??
      'Executable';
    workspaceEl.innerHTML = [
      '<div style="padding:20px; color:var(--text-main);">',
      `<h3 style="margin:0 0 8px; color:var(--brand-color);">Loaded ${exeName}</h3>`,
      `<p style="margin:0 0 12px; color:var(--text-muted);">Stage list: <strong>${lastStageSource}</strong>. Because browsers block web apps from reading folders automatically when only an <code>.exe</code> is picked, select your game's <code>data/</code> folder below to load all maps, tilesets, backgrounds, and CS+ 2026 tables:</p>`,
      '<button id="exe-merge-data-btn" class="mm-btn mm-btn-primary">Select Game data/ Folder</button>',
      '</div>',
    ].join('');

    document.getElementById('exe-merge-data-btn')?.addEventListener('click', () => {
      const mergeFolder = document.createElement('input');
      mergeFolder.type = 'file';
      mergeFolder.webkitdirectory = true;
      mergeFolder.multiple = true;
      mergeFolder.onchange = () => {
        if (mergeFolder.files) ingestFiles(mergeFolder.files, false);
      };
      mergeFolder.click();
    });
  }
  }

  let stageTblFile: File | null = null;

  const metadataJsonFiles: File[] = [];
  const expansionJsonFiles: File[] = [];

  let csPlusExeFile: File | null = null;

  const otherExeFiles: File[] = [];

  let mrmapBinFile: File | null = null;
  let csmapBinFile: File | null = null;

  for (const file of Array.from(files)) {
    const lower = file.name.toLowerCase();

    const relPath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;

    const relLower = relPath.toLowerCase().replace(/\\/g, '/');

    if (/(?:^|\/)language(?:\/|$)/i.test(relLower)) continue;

    const campaignId = getCampaignFromPath(relPath);

    try {
      if (lower.endsWith('.pxm')) {
        const parsedMap = parsePxm(await file.arrayBuffer());

        loadedMaps.set(makeAssetKey(campaignId, file.name), parsedMap);

        const tableIdxMatch = relLower.match(
          /stage\/table\/(\d+)\/[^/]+\.pxm$/i
        );

        if (tableIdxMatch) {
          loadedMaps.set(
            makeAssetKey(campaignId, `__idx_${tableIdxMatch[1]}.pxm`),
            parsedMap
          );
        }
      } else if (lower.endsWith('.pxe')) {
        const parsedEnts = parsePxe(await file.arrayBuffer());

        loadedEntities.set(makeAssetKey(campaignId, file.name), parsedEnts);

        const tableIdxMatch = relLower.match(
          /stage\/table\/(\d+)\/[^/]+\.pxe$/i
        );

        if (tableIdxMatch) {
          loadedEntities.set(
            makeAssetKey(campaignId, `__idx_${tableIdxMatch[1]}.pxe`),
            parsedEnts
          );
        }
      } else if (lower.endsWith('.pxa')) {
        loadedTileAttrs.set(
          makeAssetKey(campaignId, file.name),
          parsePxa(await file.arrayBuffer())
        );
      } else if (lower.endsWith('.tsc') || lower.endsWith('.sjs')) {
        loadedScripts.set(
          makeAssetKey(campaignId, file.name),
          parseScript(await file.arrayBuffer(), file.name)
        );
      } else if (lower === 'npc.tbl') {
        npcTable = parseNpcTbl(await file.arrayBuffer());
      } else if (lower === 'stage.tbl') {
        stageTblFile = file;
      } else if (
        lower === 'metadata.json' &&
        relLower.includes('stage/table/')
      ) {
        metadataJsonFiles.push(file);
      } else if (
        lower === 'expansion.json' &&
        relLower.includes('expansion/')
      ) {
        expansionJsonFiles.push(file);
      } else if (lower === 'cavestory+.exe') {
        csPlusExeFile = file;
      } else if (lower.endsWith('.exe')) {
        otherExeFiles.push(file);
      } else if (lower === 'mrmap.bin') {
        mrmapBinFile = file;
      } else if (lower === 'csmap.bin') {
        csmapBinFile = file;
      } else if (lower.endsWith('entityinfo.txt')) {
        entityInfo = parseEntityInfo(await file.text());
      } else if (lower === 'themesinfo.txt') {
        const folderName = relLower.split('/').slice(-2, -1)[0] || 'custom';
        const customTheme = parseThemesInfo(folderName, await file.text());

        availableThemes.set(customTheme.id, customTheme);
        rebuildThemeDropdown(themeSelect.value);
      } else if (
        lower.endsWith('.pbm') ||
        lower.endsWith('.bmp') ||
        lower.endsWith('.png')
      ) {
        const imgCanvas = await loadTilesetImage(file);
        const assetKey = makeAssetKey(campaignId, file.name);

        if (lower.startsWith('prt')) {
          loadedTilesets.set(assetKey, imgCanvas);
        }

        loadedImages.set(assetKey, imgCanvas);
      }
    } catch (err) {
      console.warn(`Skipped ${file.name}:`, err);
    }
  }

  for (const [assetKey, canvas] of loadedImages) {
    const { campaignId: cid, filename: fname } = splitAssetKey(assetKey);

    if (
      cid === 'main' &&
      fname.toLowerCase().endsWith('.png') &&
      !loadedTilesets.has(assetKey)
    ) {
      keyBlackTransparent(canvas);
    }
  }

  for (const [assetKey, expCanvas] of Array.from(loadedImages.entries())) {
    const { campaignId: cid, filename: fname } = splitAssetKey(assetKey);

    if (cid === 'main') continue;

    const isTs = loadedTilesets.has(assetKey);
    const baseCanvas = loadedImages.get(makeAssetKey('main', fname));
    const merged = compositeExpansionImage(expCanvas, baseCanvas, isTs);

    loadedImages.set(assetKey, merged);

    if (isTs) {
      loadedTilesets.set(assetKey, merged);
    }
  }

  // Priority:
  // 1. stage.tbl
  // 2. CaveStory+.exe
  // 3. Stage/Table/*/Metadata.json (CS+ 2026)
  // 4. *.exe
  // 5. mrmap.bin
  // 6. csmap.bin
  // 7. fallback

  let resolvedStages = false;

  if (stageTblFile) {
    const stages = parseStageTable(await stageTblFile.arrayBuffer());

    campaignGroups = [
      {
        campaignId: 'main',
        campaignName: 'Main Game',
        stages,
      },
    ];

    lastStageSource = stageTblFile.name;
    resolvedStages = true;
  }

  if (!resolvedStages && csPlusExeFile) {
    const extracted = extractStagesFromExe(await csPlusExeFile.arrayBuffer());

    if (extracted) {
      campaignGroups = [
        {
          campaignId: 'main',
          campaignName: 'Main Game',
          stages: extracted.stages,
        },
      ];

      lastStageSource = `${csPlusExeFile.name} (${extracted.stages.length} stages)`;
      resolvedStages = true;
    } else if (metadataJsonFiles.length === 0) {
      lastStageSource = `${csPlusExeFile.name} (CS+ 2026 uses Stage/Table JSON — open data/ folder)`;
    }
  }

  if (!resolvedStages && metadataJsonFiles.length > 0) {
    const groups = await parseCsPlus2026Campaigns(
      metadataJsonFiles,
      expansionJsonFiles
    );

    if (groups.length > 0) {
      campaignGroups = groups;

      const total = groups.reduce((acc, g) => acc + g.stages.length, 0);

      lastStageSource = `CS+ 2026 JSON (${groups.length} campaigns, ${total} stages)`;
      resolvedStages = true;
    }
  }

  if (!resolvedStages && otherExeFiles.length > 0) {
    for (const exeFile of otherExeFiles) {
      const extracted = extractStagesFromExe(await exeFile.arrayBuffer());

      if (extracted) {
        campaignGroups = [
          {
            campaignId: 'main',
            campaignName: 'Main Game',
            stages: extracted.stages,
          },
        ];

        lastStageSource = `${exeFile.name} (${extracted.stages.length} stages)`;
        resolvedStages = true;
        break;
      }
    }
  }

  if (!resolvedStages && mrmapBinFile) {
    const stages = parseStageTable(await mrmapBinFile.arrayBuffer());

    campaignGroups = [
      {
        campaignId: 'main',
        campaignName: 'Main Game',
        stages,
      },
    ];

    lastStageSource = mrmapBinFile.name;
    resolvedStages = true;
  }

  if (!resolvedStages && csmapBinFile) {
    const stages = parseStageTable(await csmapBinFile.arrayBuffer());

    campaignGroups = [
      {
        campaignId: 'main',
        campaignName: 'Main Game',
        stages,
      },
    ];

    lastStageSource = csmapBinFile.name;
    resolvedStages = true;
  }

  unloadBtn.disabled = false;

  menuStatus.textContent = `Maps: ${loadedMaps.size} | Tilesets: ${loadedTilesets.size} | Stages: ${lastStageSource}`;

  renderSidebar();
  renderOpenTabs();

  if (
    !replaceExisting &&
    files.length === 1 &&
    files[0].name.toLowerCase().endsWith('.pxm')
  ) {
    const singleKey = makeAssetKey('main', files[0].name);

    if (loadedMaps.has(singleKey)) {
      openMapTab(singleKey, 'main', null);
    }
  }
}

folderPicker.addEventListener('change', () => {
  if (folderPicker.files) ingestFiles(folderPicker.files, true);
});

filePicker.addEventListener('change', () => {
  if (filePicker.files) {
    ingestFiles(filePicker.files, false);
    filePicker.value = '';
  }
});

function renderSidebar(): void {
  fileListEl.innerHTML = '';

  const usedMainMapKeys = new Set<string>();
  const showGroupHeaders = campaignGroups.length > 1;
  const activeSess = activeTabId ? openMapTabs.get(activeTabId) : null;

  for (const group of campaignGroups) {
    const matchingStages = group.stages.filter((stage) => {
      const label = `${stage.index} - ${stage.name || stage.filename} - ${stage.filename}`;

      return (
        !mapFilterText ||
        label.toLowerCase().includes(mapFilterText) ||
        group.campaignName.toLowerCase().includes(mapFilterText)
      );
    });

    if (matchingStages.length === 0) continue;

    if (showGroupHeaders) {
      const isCollapsed = collapsedCampaigns.has(group.campaignId);
      const headerLi = document.createElement('li');

      headerLi.className = 'mm-panel-header';
      headerLi.style.cssText =
        'cursor:pointer; display:flex; justify-content:space-between; align-items:center; user-select:none;';

      headerLi.innerHTML = `<span>${isCollapsed ? '▸' : '▾'} ${group.campaignName}</span><span style="color:var(--text-muted); font-weight:400;">${matchingStages.length}</span>`;

      headerLi.onclick = () => {
        if (collapsedCampaigns.has(group.campaignId)) {
          collapsedCampaigns.delete(group.campaignId);
        } else {
          collapsedCampaigns.add(group.campaignId);
        }

        renderSidebar();
      };

      fileListEl.appendChild(headerLi);

      if (isCollapsed) continue;
    }

    for (const stage of matchingStages) {
      const exactKey = Array.from(loadedMaps.keys()).find((k) => {
        const { campaignId: cid, filename } = splitAssetKey(k);
        const stem = filename.replace(/\.pxm$/i, '').toLowerCase();

        return (
          cid === group.campaignId &&
          (stem === stage.filename.toLowerCase() ||
            stem === `__idx_${stage.index}`)
        );
      });

      const resolvedKey =
        exactKey ??
        (group.campaignId !== 'main'
          ? Array.from(loadedMaps.keys()).find((k) => {
              const { campaignId: cid, filename } = splitAssetKey(k);
              const stem = filename.replace(/\.pxm$/i, '').toLowerCase();

              return (
                cid === 'main' &&
                (stem === stage.filename.toLowerCase() ||
                  stem === `__idx_${stage.index}`)
              );
            })
          : undefined);

      if (resolvedKey && resolvedKey.startsWith('main:')) {
        usedMainMapKeys.add(resolvedKey);
      }

      const expectedFilename = `${stage.filename}.pxm`;
      const label = `${stage.index} - ${stage.name || stage.filename} - ${stage.filename}${resolvedKey ? '' : ' (no .pxm)'}`;

      const isSelected =
        Boolean(resolvedKey) &&
        activeSess?.mapKey === resolvedKey &&
        activeSess?.campaignId === group.campaignId &&
        activeSess?.stageIndex === stage.index;

      const li = document.createElement('li');

      li.className = `mm-map-item${isSelected ? ' active' : ''}`;

      if (!resolvedKey) li.style.opacity = '0.6';

      li.textContent = label;
      li.title = label;

      li.onclick = () => {
        if (resolvedKey) {
          openMapTab(resolvedKey, group.campaignId, stage.index);
        } else {
          const sampleMaps =
            Array.from(loadedMaps.keys()).slice(0, 5).join(', ') || 'none';

          workspaceEl.innerHTML = [
            '',
            `<p>Stage metadata loaded for <strong>${stage.name || stage.filename}</strong> (<code>${expectedFilename}</code>), but the <code>.pxm</code> map file isn't loaded yet.</p>`,
            `<p style="color:var(--text-muted); font-size:11px;">Loaded .pxm keys (${loadedMaps.size} total): <code>${sampleMaps}</code></p>`,
            '',
            `<button id="prompt-open-files" class="mm-btn mm-btn-primary">Select ${expectedFilename} (from data/Stage/)</button>`,
            '<button id="prompt-open-folder" class="mm-btn">Open data/ Folder</button>',
            '',
            '',
          ].join('');

          document
            .getElementById('prompt-open-files')
            ?.addEventListener('click', () => filePicker.click());

          document
            .getElementById('prompt-open-folder')
            ?.addEventListener('click', () => folderPicker.click());
        }
      };

      fileListEl.appendChild(li);
    }
  }

  const unindexedMain = Array.from(loadedMaps.keys())
    .filter(
      (k) =>
        k.startsWith('main:') &&
        !usedMainMapKeys.has(k) &&
        !k.includes('_idx')
    )
    .sort((a, b) => a.localeCompare(b));

  for (const mapKey of unindexedMain) {
    const { filename: displayFilename } = splitAssetKey(mapKey);
    const label = displayFilename.replace(/\.pxm$/i, '');

    if (mapFilterText && !label.toLowerCase().includes(mapFilterText)) {
      continue;
    }

    const isSelected =
      activeSess?.mapKey === mapKey && activeSess?.campaignId === 'main';

    const li = document.createElement('li');

    li.className = `mm-map-item${isSelected ? ' active' : ''}`;
    li.textContent = label;
    li.title = displayFilename;
    li.onclick = () => openMapTab(mapKey, 'main', null);

    fileListEl.appendChild(li);
  }
}

function floodFill(
  map: PxmMap,
  startX: number,
  startY: number,
  newTile: number
): void {
  const targetTile = map.tiles[startY * map.width + startX];

  if (targetTile === newTile) return;

  const stack: [number, number][] = [[startX, startY]];

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;

    if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
      continue;
    }

    const idx = y * map.width + x;

    if (map.tiles[idx] !== targetTile) continue;

    map.tiles[idx] = newTile;

    stack.push(
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1]
    );
  }
}

function replaceAllTiles(
  map: PxmMap,
  targetTile: number,
  newTile: number
): void {
  if (targetTile === newTile) return;

  for (let i = 0; i < map.tiles.length; i++) {
    if (map.tiles[i] === targetTile) {
      map.tiles[i] = newTile;
    }
  }
}

function showMapViewport(tabId: string, map: PxmMap): void {
  const session = openMapTabs.get(tabId)!;
  const filename = session.displayFilename;
  const campaignId = session.campaignId;
  const baseName = filename.replace(/\.pxm$/i, '');

  const pxeKey = makeAssetKey(campaignId, `${baseName}.pxe`);

  if (!loadedEntities.has(pxeKey)) {
    const mainPxeKey = makeAssetKey('main', `${baseName}.pxe`);

    if (loadedEntities.has(mainPxeKey)) {
      loadedEntities.set(
        pxeKey,
        structuredClone(loadedEntities.get(mainPxeKey)!)
      );
    } else {
      loadedEntities.set(pxeKey, []);
    }
  }

  const entities = loadedEntities.get(pxeKey)!;

  const tilesetKeys = Array.from(loadedTilesets.keys()).sort((a, b) => {
    const aParsed = splitAssetKey(a);
    const bParsed = splitAssetKey(b);

    const aOwn = aParsed.campaignId === campaignId ? 0 : 1;
    const bOwn = bParsed.campaignId === campaignId ? 0 : 1;

    if (aOwn !== bOwn) return aOwn - bOwn;

    return aParsed.filename.localeCompare(bParsed.filename);
  });

  const stageMeta = findStageMeta(campaignId, baseName, session.stageIndex);
  const history = session.history;

  const spriteResolver = new NpcSpriteResolver(
    loadedImages,
    npcTable,
    entityInfo,
    campaignId
  );

  let editorTab: 'tile' | 'entity' = 'tile';
  let drawTool: 'draw' | 'fill' | 'replace' | 'rect' = 'draw';

  let showTileTypes = false;
  let showGrid = true;
  let showEntityBoxes = true;
  let showEntitySprites = true;
  let showEntityNames = false;
  let showBackground = true;

  let hoveredTile: { x: number; y: number } | null = null;
  let rectStart: { x: number; y: number } | null = null;
  let selectedEntityIndex: number | null = null;
  let isPainting = false;

  const matchingScriptKey =
    Array.from(loadedScripts.keys()).find((k) => {
      const { campaignId: cid, filename: fname } = splitAssetKey(k);

      return (
        cid === campaignId &&
        fname.replace(/\.(tsc|sjs)$/i, '').toLowerCase() ===
          baseName.toLowerCase()
      );
    }) ??
    Array.from(loadedScripts.keys()).find((k) => {
      const { campaignId: cid, filename: fname } = splitAssetKey(k);

      return (
        cid === 'main' &&
        fname.replace(/\.(tsc|sjs)$/i, '').toLowerCase() ===
          baseName.toLowerCase()
      );
    });

  workspaceEl.innerHTML = '';

  const ribbon = document.createElement('div');
  ribbon.className = 'mm-ribbon';

  ribbon.innerHTML = [
    '<div class="mm-ribbon-group">',
    '<div class="mm-ribbon-label">Editor</div>',
    '<div class="mm-ribbon-controls">',
    '<button id="tab-tile" class="mm-mode-btn active">Tile</button>',
    '<button id="tab-entity" class="mm-mode-btn">Entity</button>',
    `<button id="tab-script" class="mm-mode-btn" ${!matchingScriptKey ? 'disabled' : ''}>Script</button>`,
    '<button id="tab-mapdata" class="mm-mode-btn">Mapdata</button>',
    '</div>',
    '</div>',
    '<div class="mm-ribbon-group">',
    '<div class="mm-ribbon-label">Tile: 1</div>',
    '<div class="mm-ribbon-controls">',
    '<button id="erase-tile-btn" class="mm-btn">Erase (0)</button>',
    '</div>',
    '</div>',
    '<div class="mm-ribbon-group">',
    '<div class="mm-ribbon-label">Draw modes</div>',
    '<div class="mm-ribbon-controls">',
    '<label><input type="radio" name="draw-tool" value="draw" checked /> Draw</label>',
    '<label><input type="radio" name="draw-tool" value="fill" /> Fill</label>',
    '<label><input type="radio" name="draw-tool" value="replace" /> Replace</label>',
    '<label><input type="radio" name="draw-tool" value="rect" /> Rectangle</label>',
    '</div>',
    '</div>',
    '<div class="mm-ribbon-group">',
    '<div class="mm-ribbon-label">Misc</div>',
    '<div class="mm-ribbon-controls">',
    '<label><input type="checkbox" id="chk-pxa" /> Show Tile Types</label>',
    '<label><input type="checkbox" id="chk-boxes" checked /> Show Entity Boxes</label>',
    '<label><input type="checkbox" id="chk-grid" checked /> Show Grid</label>',
    '<label><input type="checkbox" id="chk-sprites" checked /> Show Entity Sprites</label>',
    '<label><input type="checkbox" id="chk-bg" checked /> Show Background</label>',
    '<label><input type="checkbox" id="chk-names" /> Show Entity Names</label>',
    '</div>',
    '</div>',
    '<div class="mm-ribbon-group">',
    '<div class="mm-ribbon-label">Tileset & Zoom</div>',
    '<div class="mm-ribbon-controls">',
    `<select id="tileset-select" class="mm-select">${tilesetKeys
      .map((k) => {
        const parsed = splitAssetKey(k);

        const label =
          parsed.campaignId !== 'main'
            ? `[${parsed.campaignId}] ${parsed.filename}`
            : parsed.filename;

        return `<option value="${k}" ${k === session.selectedTileset ? 'selected' : ''}>${label}</option>`;
      })
      .join('')}</select>`,
    `<select id="zoom-select" class="mm-select">
      <option value="1" ${session.zoom === 1 ? 'selected' : ''}>1x</option>
      <option value="2" ${session.zoom === 2 ? 'selected' : ''}>2x</option>
      <option value="3" ${session.zoom === 3 ? 'selected' : ''}>3x</option>
      <option value="4" ${session.zoom === 4 ? 'selected' : ''}>4x</option>
    </select>`,
    '</div>',
    '</div>',
    '<div class="mm-ribbon-group">',
    '<div class="mm-ribbon-label">History & Save</div>',
    '<div class="mm-ribbon-controls">',
    '<button id="undo-btn" class="mm-btn" disabled>Undo</button>',
    '<button id="redo-btn" class="mm-btn" disabled>Redo</button>',
    '<button id="save-pxm" class="mm-btn">Save .pxm</button>',
    '<button id="save-pxe" class="mm-btn">Save .pxe</button>',
    '</div>',
    '</div>',
  ].join('');

  const split = document.createElement('div');
  split.className = 'mm-viewport-split';

  const initialTsDisplay = session.selectedTileset
    ? splitAssetKey(session.selectedTileset).filename
    : 'Tileset';

  const dockPalette = document.createElement('aside');
  dockPalette.id = 'dock-palette';
  dockPalette.className = 'mm-dock-palette';

  dockPalette.innerHTML = [
    `<div class="mm-tab-strip"><div id="palette-tab-name" class="mm-tab">${initialTsDisplay}</div></div>`,
    '<div class="mm-palette-content">',
    '<canvas id="palette-canvas"></canvas>',
    '<div class="mm-active-tile-preview">',
    '<canvas id="active-tile-preview" width="32" height="32"></canvas>',
    '<span id="selected-tile-label">Tile: 1</span>',
    '</div>',
    '</div>',
  ].join('');

  const paletteResizer = document.createElement('div');
  paletteResizer.className = 'mm-resizer';

  const mapScroll = document.createElement('div');
  mapScroll.className = 'mm-canvas-scroll';

  const canvas = document.createElement('canvas');
  canvas.id = 'map-canvas';

  mapScroll.appendChild(canvas);

  const inspectorResizer = document.createElement('div');
  inspectorResizer.className = 'mm-resizer';
  inspectorResizer.style.display = 'none';

  const entityInspector = document.createElement('aside');
  entityInspector.className = 'mm-inspector';
  entityInspector.style.display = 'none';

  split.append(
    dockPalette,
    paletteResizer,
    mapScroll,
    inspectorResizer,
    entityInspector
  );

  const statusbar = document.createElement('footer');
  statusbar.className = 'mm-statusbar';

  statusbar.innerHTML = [
    `<span>${stageMeta ? `${stageMeta.index} - ${stageMeta.name} (${filename})` : filename} — ${map.width}×${map.height}</span>`,
    '<span id="coords-label">Tile: (-, -)</span>',
  ].join('');

  workspaceEl.append(ribbon, split, statusbar);

  const paletteCanvas = document.getElementById(
    'palette-canvas'
  ) as HTMLCanvasElement;

  const previewCanvas = document.getElementById(
    'active-tile-preview'
  ) as HTMLCanvasElement;

  const tileLabel = document.getElementById('selected-tile-label')!;
  const paletteTabName = document.getElementById('palette-tab-name')!;
  const coordsLabel = document.getElementById('coords-label')!;

  const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement;
  const redoBtn = document.getElementById('redo-btn') as HTMLButtonElement;

  attachHorizontalResizer(paletteResizer, dockPalette, 'left', 120, 560);
  attachHorizontalResizer(inspectorResizer, entityInspector, 'right', 160, 500);

  mapScroll.addEventListener('scroll', () => {
    session.scrollLeft = mapScroll.scrollLeft;
    session.scrollTop = mapScroll.scrollTop;
  });

  let isPanning = false;
  let panStartX = 0;
  let panStartY = 0;
  let panScrollLeft = 0;
  let panScrollTop = 0;

  mapScroll.addEventListener('mousedown', (e) => {
    if (e.button === 1) {
      e.preventDefault();

      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panScrollLeft = mapScroll.scrollLeft;
      panScrollTop = mapScroll.scrollTop;

      mapScroll.style.cursor = 'grabbing';
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!isPanning) return;

    mapScroll.scrollLeft = panScrollLeft - (e.clientX - panStartX);
    mapScroll.scrollTop = panScrollTop - (e.clientY - panStartY);
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 1 && isPanning) {
      isPanning = false;
      mapScroll.style.cursor = 'default';
    }
  });

  const renderer = new MapRenderer(canvas);

    const getTileSize = (): number => {
    const ts = loadedTilesets.get(session.selectedTileset);
    if (!ts) return 16;
    const fname = splitAssetKey(session.selectedTileset).filename;
    if (/\.0\.[^.]+$/i.test(fname)) return 16;
    if (/\.1\.[^.]+$/i.test(fname)) return 32;
    return ts.width >= 512 || ts.height >= 512 ? 32 : 16;
  };


  const updateActiveTilePreview = (tileId: number): void => {
    tileLabel.textContent = `Tile: ${tileId}`;

    const pctx = previewCanvas.getContext('2d')!;

    pctx.imageSmoothingEnabled = false;
    pctx.fillStyle = '#0c0c10';
    pctx.fillRect(0, 0, 32, 32);

    const ts = loadedTilesets.get(session.selectedTileset);

    if (ts && tileId > 0) {
      const baseTile = getTileSize();
      const cols = Math.floor(ts.width / baseTile);
      const sx = (tileId % cols) * baseTile;
      const sy = Math.floor(tileId / cols) * baseTile;

      pctx.drawImage(ts, sx, sy, baseTile, baseTile, 0, 0, 32, 32);
    }
  };

  const palette = new TilesetPalette(paletteCanvas, (tileId) => {
    updateActiveTilePreview(tileId);
  });

  const getActivePxa = (): Uint8Array | null => {
    const tsFilename = splitAssetKey(session.selectedTileset).filename;

    const tsStem = tsFilename
      .replace(/^prt/i, '')
      .replace(/\.[^.]+$/, '')
      .replace(/\.\d+$/, '')
      .toLowerCase();

    for (const targetCid of [campaignId, 'main']) {
      for (const [pxaKey, pxaData] of loadedTileAttrs) {
        const {
          campaignId: pCid,
          filename: pxaName,
        } = splitAssetKey(pxaKey);

        if (pCid !== targetCid) continue;

        const pxaStem = pxaName.replace(/\.pxa$/i, '').toLowerCase();

        if (
          pxaStem === tsStem ||
          pxaStem === baseName.toLowerCase()
        ) {
          return pxaData;
        }
      }
    }

    return null;
  };

  const getActiveBackground = (): HTMLCanvasElement | null => {
    if (!stageMeta?.background || stageMeta.background === '0') {
      return null;
    }

    const target = stageMeta.background.toLowerCase();

    for (const targetCid of [campaignId, 'main']) {
      let fallback: HTMLCanvasElement | null = null;

      for (const [imgKey, imgCanvas] of loadedImages) {
        const {
          campaignId: iCid,
          filename: imgName,
        } = splitAssetKey(imgKey);

        if (iCid !== targetCid) continue;

        const stem = imgName
          .replace(/\.[^.]+$/, '')
          .replace(/\.\d+$/, '')
          .toLowerCase();

        if (stem === target) {
          if (/\.1\.[^.]+$/i.test(imgName)) return imgCanvas;
          if (!fallback) fallback = imgCanvas;
        }
      }

      if (fallback) return fallback;
    }

    return null;
  };

  const updateHistoryButtons = (): void => {
    undoBtn.disabled = !history.canUndo();
    redoBtn.disabled = !history.canRedo();
  };

  const redraw = (): void => {
    const tileset = loadedTilesets.get(session.selectedTileset) ?? null;
    const tileSize = getTileSize();

    const rectPreview =
      rectStart && hoveredTile
        ? {
            x1: rectStart.x,
            y1: rectStart.y,
            x2: hoveredTile.x,
            y2: hoveredTile.y,
          }
        : null;

    renderer.render(map, tileset, entities, {
      zoom: session.zoom,
      showGrid,
      showTileTypes,
      showBackground,
      showEntityBoxes,
      showEntitySprites,
      showEntityNames,
      background: getActiveBackground(),
      pxa: getActivePxa(),
      tileSize,
      hoveredTile,
      rectPreview,
      selectedEntityIndex,
      spriteResolver,
      entityInfo,
      stageMeta,
    });
  };

  const refreshPalette = (): void => {
    paletteTabName.textContent = session.selectedTileset
      ? splitAssetKey(session.selectedTileset).filename
      : 'Tileset';

    palette.render(
      loadedTilesets.get(session.selectedTileset) ?? null,
      getTileSize()
    );

    updateActiveTilePreview(palette.getSelectedTile());
  };

  const renderEntityInspector = (): void => {
    if (
      selectedEntityIndex === null ||
      !entities[selectedEntityIndex]
    ) {
      entityInspector.innerHTML =
        '<div class="mm-panel-header">Entity Properties</div>' +
        '<p>Click an entity on the map to edit it, or click an empty tile to place a new entity.</p>';

      return;
    }

    const ent = entities[selectedEntityIndex];
    const tblInfo = npcTable[ent.npcType];
    const infoEntry = entityInfo.get(ent.npcType);

    entityInspector.innerHTML = [
      `<div class="mm-panel-header" style="margin:-10px -10px 8px;">Entity #${selectedEntityIndex}</div>`,
      `<div style="font-weight:700; color:var(--brand-color); margin-bottom:4px;">${infoEntry?.name ?? `NPC #${ent.npcType}`}</div>`,
      tblInfo
        ? `<div style="font-size:10px; color:#8bc34a; margin-bottom:8px;">HP: ${tblInfo.health} | DMG: ${tblInfo.damage} | Surf: ${tblInfo.tileset}</div>`
        : '',
      '<label>NPC Type ID:',
      `<input id="ent-type" class="mm-input" type="number" value="${ent.npcType}" style="width:100%;" />`,
      '</label>',
      '<label>Event ID:',
      `<input id="ent-event" class="mm-input" type="number" value="${ent.eventId}" style="width:100%;" />`,
      '</label>',
      '<label>Flag ID:',
      `<input id="ent-flagid" class="mm-input" type="number" value="${ent.flagId}" style="width:100%;" />`,
      '</label>',
      '<label>Flags (Decimal):',
      `<input id="ent-flags" class="mm-input" type="number" value="${ent.flags}" style="width:100%;" />`,
      '</label>',
      '<div style="display:flex; gap:8px;">',
      `<label style="flex:1;">X: <input id="ent-x" class="mm-input" type="number" value="${ent.x}" style="width:100%;" /></label>`,
      `<label style="flex:1;">Y: <input id="ent-y" class="mm-input" type="number" value="${ent.y}" style="width:100%;" /></label>`,
      '</div>',
      '<button id="delete-ent-btn" class="mm-btn">Delete Entity</button>',
    ].join('');

    let recordedEdit = false;

    const bindNum = (id: string, key: keyof PxeEntity) => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        if (!recordedEdit) {
          history.push(map.tiles, entities);
          updateHistoryButtons();
          recordedEdit = true;
        }

        ent[key] = Number((e.target as HTMLInputElement).value) || 0;

        if (key === 'npcType') renderEntityInspector();

        redraw();
      });
    };

    bindNum('ent-type', 'npcType');
    bindNum('ent-event', 'eventId');
    bindNum('ent-flagid', 'flagId');
    bindNum('ent-flags', 'flags');
    bindNum('ent-x', 'x');
    bindNum('ent-y', 'y');

    document
      .getElementById('delete-ent-btn')
      ?.addEventListener('click', () => {
        history.push(map.tiles, entities);
        updateHistoryButtons();

        entities.splice(selectedEntityIndex!, 1);
        selectedEntityIndex = null;

        renderEntityInspector();
        redraw();
      });
  };

  const applySnapshot = (snap: {
    tiles: Uint8Array;
    entities: PxeEntity[];
  }): void => {
    map.tiles.set(snap.tiles);

    entities.length = 0;
    entities.push(...snap.entities);

    selectedEntityIndex = null;

    renderEntityInspector();
    updateHistoryButtons();
    redraw();
  };

  const performUndo = (): void => {
    const prev = history.undo(map.tiles, entities);

    if (prev) applySnapshot(prev);
  };

  const performRedo = (): void => {
    const next = history.redo(map.tiles, entities);

    if (next) applySnapshot(next);
  };

  undoBtn.onclick = performUndo;
  redoBtn.onclick = performRedo;

  updateHistoryButtons();

  window.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();

      e.shiftKey ? performRedo() : performUndo();
    } else if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === 'y'
    ) {
      e.preventDefault();
      performRedo();
    }
  };

  const getTileCoords = (e: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    const scaledTile = getTileSize() * session.zoom;

    return {
      x: Math.floor((e.clientX - rect.left) / scaledTile),
      y: Math.floor((e.clientY - rect.top) / scaledTile),
    };
  };

  const paintAt = (x: number, y: number): void => {
    if (
      x < 0 ||
      x >= map.width ||
      y < 0 ||
      y >= map.height
    ) {
      return;
    }

    map.tiles[y * map.width + x] = palette.getSelectedTile();

    redraw();
  };

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('mousedown', (e) => {
    const { x, y } = getTileCoords(e);

    if (
      x < 0 ||
      x >= map.width ||
      y < 0 ||
      y >= map.height
    ) {
      return;
    }

    if (editorTab === 'tile') {
      if (e.button === 2) {
        const sampled = map.tiles[y * map.width + x];

        palette.setSelectedTile(
          sampled,
          loadedTilesets.get(session.selectedTileset) ?? null,
          getTileSize()
        );

        updateActiveTilePreview(sampled);

        return;
      }

      if (e.button === 0) {
        const brush = palette.getSelectedTile();

        history.push(map.tiles, entities);
        updateHistoryButtons();

        if (drawTool === 'draw') {
          isPainting = true;
          paintAt(x, y);
        } else if (drawTool === 'fill') {
          floodFill(map, x, y, brush);
          redraw();
        } else if (drawTool === 'replace') {
          replaceAllTiles(map, map.tiles[y * map.width + x], brush);
          redraw();
        } else if (drawTool === 'rect') {
          rectStart = { x, y };
          redraw();
        }
      }
    } else if (editorTab === 'entity' && e.button === 0) {
      const hitIdx = entities.findIndex(
        (ent) => ent.x === x && ent.y === y
      );

      if (hitIdx !== -1) {
        selectedEntityIndex = hitIdx;
      } else {
        history.push(map.tiles, entities);
        updateHistoryButtons();

        entities.push({
          x,
          y,
          flagId: 0,
          eventId: 0,
          npcType: 0,
          flags: 0,
        });

        selectedEntityIndex = entities.length - 1;
      }

      renderEntityInspector();
      redraw();
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const { x, y } = getTileCoords(e);

    hoveredTile = { x, y };

    coordsLabel.textContent = `Tile: (${x}, ${y}) | Entities: ${entities.length}`;

    if (
      isPainting &&
      editorTab === 'tile' &&
      drawTool === 'draw'
    ) {
      paintAt(x, y);
    } else {
      redraw();
    }
  });

  window.addEventListener('mouseup', () => {
    if (
      rectStart &&
      hoveredTile &&
      editorTab === 'tile' &&
      drawTool === 'rect'
    ) {
      const minX = Math.max(0, Math.min(rectStart.x, hoveredTile.x));
      const maxX = Math.min(map.width - 1, Math.max(rectStart.x, hoveredTile.x));
      const minY = Math.max(0, Math.min(rectStart.y, hoveredTile.y));
      const maxY = Math.min(map.height - 1, Math.max(rectStart.y, hoveredTile.y));

      const brush = palette.getSelectedTile();

      for (let ry = minY; ry <= maxY; ry++) {
        for (let rx = minX; rx <= maxX; rx++) {
          map.tiles[ry * map.width + rx] = brush;
        }
      }

      rectStart = null;

      redraw();
    }

    isPainting = false;
  });

  const tabTile = document.getElementById('tab-tile')!;
  const tabEntity = document.getElementById('tab-entity')!;
  const tabScript = document.getElementById('tab-script')!;
  const tabMapdata = document.getElementById('tab-mapdata')!;

  tabTile.onclick = () => {
    editorTab = 'tile';

    tabTile.classList.add('active');
    tabEntity.classList.remove('active');

    dockPalette.style.display = 'flex';
    paletteResizer.style.display = 'flex';

    entityInspector.style.display = 'none';
    inspectorResizer.style.display = 'none';
  };

  tabEntity.onclick = () => {
    editorTab = 'entity';

    tabEntity.classList.add('active');
    tabTile.classList.remove('active');

    dockPalette.style.display = 'none';
    paletteResizer.style.display = 'none';

    entityInspector.style.display = 'block';
    inspectorResizer.style.display = 'flex';

    renderEntityInspector();
  };

  tabScript.onclick = () => {
    if (!matchingScriptKey) return;

    const script = loadedScripts.get(matchingScriptKey)!;
    const scriptFilename = splitAssetKey(matchingScriptKey).filename;

    window.onkeydown = null;

    new ScriptEditorView(
      workspaceEl,
      scriptFilename,
      script,
      getFaceSheet(),
      downloadBinary
    );
  };

  tabMapdata.onclick = openMapdataTab;

  document
  .querySelectorAll('input[name="draw-tool"]')
  .forEach((el) => {
    const radio = el as HTMLInputElement;
    radio.addEventListener('change', () => {
      if (radio.checked) {
        drawTool = radio.value as 'draw' | 'fill' | 'replace' | 'rect';
      }
    });
  });

  document.getElementById('erase-tile-btn')!.onclick = () => {
    palette.setSelectedTile(
      0,
      loadedTilesets.get(session.selectedTileset) ?? null,
      getTileSize()
    );

    updateActiveTilePreview(0);
  };

  document
    .getElementById('tileset-select')
    ?.addEventListener('change', (e) => {
      session.selectedTileset = (e.target as HTMLSelectElement).value;

      refreshPalette();
      redraw();
    });

  document
    .getElementById('zoom-select')
    ?.addEventListener('change', (e) => {
      session.zoom = Number((e.target as HTMLSelectElement).value);
      redraw();
    });

  document.getElementById('chk-pxa')?.addEventListener('change', (e) => {
    showTileTypes = (e.target as HTMLInputElement).checked;
    redraw();
  });

  document.getElementById('chk-grid')?.addEventListener('change', (e) => {
    showGrid = (e.target as HTMLInputElement).checked;
    redraw();
  });

  document.getElementById('chk-bg')?.addEventListener('change', (e) => {
    showBackground = (e.target as HTMLInputElement).checked;
    redraw();
  });

  document.getElementById('chk-boxes')?.addEventListener('change', (e) => {
    showEntityBoxes = (e.target as HTMLInputElement).checked;
    redraw();
  });

  document.getElementById('chk-sprites')?.addEventListener('change', (e) => {
    showEntitySprites = (e.target as HTMLInputElement).checked;
    redraw();
  });

  document.getElementById('chk-names')?.addEventListener('change', (e) => {
    showEntityNames = (e.target as HTMLInputElement).checked;
    redraw();
  });

  document.getElementById('save-pxm')!.onclick = () =>
    downloadBinary(serializePxm(map), filename);

  document.getElementById('save-pxe')!.onclick = () =>
    downloadBinary(serializePxe(entities), `${baseName}.pxe`);

  refreshPalette();
  redraw();

  mapScroll.scrollLeft = session.scrollLeft;
  mapScroll.scrollTop = session.scrollTop;
}