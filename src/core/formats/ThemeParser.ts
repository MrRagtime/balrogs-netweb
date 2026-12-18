export interface EditorTheme {
  id: string;
  label: string;
  vars: Record<string, string>;
}

export const BUILTIN_THEMES: EditorTheme[] = [
  {
    id: 'balrog',
    label: "Balrog's NetWeb (Default)",
    vars: {
      '--bg-app': '#161e26',
      '--bg-menubar': '#212d38',
      '--bg-panel': '#1b252e',
      '--bg-header': '#283744',
      '--bg-ribbon': '#1f2b36',
      '--bg-input': '#0f151b',
      '--bg-canvas': '#090d11',
      '--bg-btn': '#2d3e4d',
      '--bg-btn-hover': '#3a5063',
      '--border': '#52687a',
      '--border-subtle': '#23303b',
      '--text-main': '#e4edf2',
      '--text-muted': '#9ab0be',
      '--brand-color': '#d49b63',
      '--accent': '#9c6838',
      '--accent-border': '#d49b63',
      '--active-row': '#35536b',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2c5e43',
      '--save-border': '#48996d',
    },
  },
  {
    id: 'miserable',
    label: 'Miserable',
    vars: {
      '--bg-app': '#15121e',
      '--bg-menubar': '#241e33',
      '--bg-panel': '#1a1626',
      '--bg-header': '#2c243f',
      '--bg-ribbon': '#211b30',
      '--bg-input': '#0f0c17',
      '--bg-canvas': '#09070e',
      '--bg-btn': '#322947',
      '--bg-btn-hover': '#43375e',
      '--border': '#4c3e6b',
      '--border-subtle': '#251e36',
      '--text-main': '#ebe6f5',
      '--text-muted': '#a89ec2',
      '--brand-color': '#c792ea',
      '--accent': '#5e3f99',
      '--accent-border': '#9575cd',
      '--active-row': '#472f75',
      '--active-row-text': '#ffffff',
      '--save-bg': '#245940',
      '--save-border': '#3d8f68',
    },
  },
  {
    id: 'dogstudio',
    label: 'Dog Studio',
    vars: {
      '--bg-app': '#12181c',
      '--bg-menubar': '#1c262c',
      '--bg-panel': '#151d22',
      '--bg-header': '#223038',
      '--bg-ribbon': '#1a242b',
      '--bg-input': '#0c1114',
      '--bg-canvas': '#070a0c',
      '--bg-btn': '#263640',
      '--bg-btn-hover': '#334854',
      '--border': '#3b5361',
      '--border-subtle': '#1c272e',
      '--text-main': '#e4eff2',
      '--text-muted': '#94aeb8',
      '--brand-color': '#63b3ed',
      '--accent': '#2b6cb0',
      '--accent-border': '#4299e1',
      '--active-row': '#23558a',
      '--active-row-text': '#ffffff',
      '--save-bg': '#235943',
      '--save-border': '#38a169',
    },
  },
  {
    id: 'miza',
    label: 'Miza',
    vars: {
      '--bg-app': '#191820',
      '--bg-menubar': '#24222e',
      '--bg-panel': '#1e1c26',
      '--bg-header': '#2c2938',
      '--bg-ribbon': '#22202b',
      '--bg-input': '#111017',
      '--bg-canvas': '#0a090e',
      '--bg-btn': '#333042',
      '--bg-btn-hover': '#423e54',
      '--border': '#524c69',
      '--border-subtle': '#272433',
      '--text-main': '#eceaf2',
      '--text-muted': '#a6a1ba',
      '--brand-color': '#e0b0ff',
      '--accent': '#6b4c9a',
      '--accent-border': '#9d7cd8',
      '--active-row': '#4b366e',
      '--active-row-text': '#ffffff',
      '--save-bg': '#255c42',
      '--save-border': '#3e946b',
    },
  },
  {
    id: 'boosters',
    label: "Booster's Lab (Classic)",
    vars: {
      '--bg-app': '#d4d0c8',
      '--bg-menubar': '#ece9d8',
      '--bg-panel': '#f1efe2',
      '--bg-header': '#dcd8c8',
      '--bg-ribbon': '#e6e3d6',
      '--bg-input': '#ffffff',
      '--bg-canvas': '#1e1e1e',
      '--bg-btn': '#e3dfd2',
      '--bg-btn-hover': '#d2cec0',
      '--border': '#8e8b80',
      '--border-subtle': '#d8d4c5',
      '--text-main': '#000000',
      '--text-muted': '#4a4a4a',
      '--brand-color': '#003399',
      '--accent': '#316ac5',
      '--accent-border': '#003c74',
      '--active-row': '#316ac5',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2e7d32',
      '--save-border': '#1b5e20',
    },
  },
  {
    id: 'caveeditor',
    label: 'CaveEditor',
    vars: {
      '--bg-app': '#c0c0c0',
      '--bg-menubar': '#d4d0c8',
      '--bg-panel': '#dfdfdf',
      '--bg-header': '#c8c8c8',
      '--bg-ribbon': '#d0d0d0',
      '--bg-input': '#ffffff',
      '--bg-canvas': '#000000',
      '--bg-btn': '#d4d0c8',
      '--bg-btn-hover': '#bdb9b1',
      '--border': '#808080',
      '--border-subtle': '#b8b8b8',
      '--text-main': '#000000',
      '--text-muted': '#404040',
      '--brand-color': '#000080',
      '--accent': '#000080',
      '--accent-border': '#000040',
      '--active-row': '#000080',
      '--active-row-text': '#ffffff',
      '--save-bg': '#006400',
      '--save-border': '#004000',
    },
  },
  {
    id: 'suesworkshop',
    label: "Sue's Workshop",
    vars: {
      '--bg-app': '#dcd9d0',
      '--bg-menubar': '#ece9d8',
      '--bg-panel': '#f5f4ef',
      '--bg-header': '#d8d4c8',
      '--bg-ribbon': '#e6e3d8',
      '--bg-input': '#ffffff',
      '--bg-canvas': '#1c1c1c',
      '--bg-btn': '#e4e1d6',
      '--bg-btn-hover': '#d1cec2',
      '--border': '#8f8c82',
      '--border-subtle': '#d6d3c7',
      '--text-main': '#111111',
      '--text-muted': '#4f4f4f',
      '--brand-color': '#8b1e24',
      '--accent': '#245edb',
      '--accent-border': '#1941a5',
      '--active-row': '#245edb',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2e7d32',
      '--save-border': '#1b5e20',
    },
  },
  {
    id: 'dawg',
    label: 'Dawg',
    vars: {
      '--bg-app': '#1c1613',
      '--bg-menubar': '#2b221d',
      '--bg-panel': '#211a16',
      '--bg-header': '#362a23',
      '--bg-ribbon': '#29201b',
      '--bg-input': '#140f0d',
      '--bg-canvas': '#0c0908',
      '--bg-btn': '#3d3028',
      '--bg-btn-hover': '#4f3e34',
      '--border': '#5c493d',
      '--border-subtle': '#2b221d',
      '--text-main': '#f2e8df',
      '--text-muted': '#b8a596',
      '--brand-color': '#f6ad55',
      '--accent': '#9c4221',
      '--accent-border': '#dd6b20',
      '--active-row': '#7b341e',
      '--active-row-text': '#ffffff',
      '--save-bg': '#276749',
      '--save-border': '#38a169',
    },
  },
  {
    id: 'bubblegum',
    label: 'Bubblegum',
    vars: {
      '--bg-app': '#2b1926',
      '--bg-menubar': '#3b2234',
      '--bg-panel': '#331d2d',
      '--bg-header': '#47293f',
      '--bg-ribbon': '#3a2133',
      '--bg-input': '#1f111b',
      '--bg-canvas': '#140a11',
      '--bg-btn': '#522f48',
      '--bg-btn-hover': '#693c5c',
      '--border': '#7a486c',
      '--border-subtle': '#3d2336',
      '--text-main': '#fce8f6',
      '--text-muted': '#d4a7c7',
      '--brand-color': '#f687b3',
      '--accent': '#b83280',
      '--accent-border': '#ed64a6',
      '--active-row': '#97266d',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2f855a',
      '--save-border': '#48bb78',
    },
  },
  {
    id: 'skyisland',
    label: 'Sky Island',
    vars: {
      '--bg-app': '#162230',
      '--bg-menubar': '#1f3042',
      '--bg-panel': '#192736',
      '--bg-header': '#25394f',
      '--bg-ribbon': '#1e2e40',
      '--bg-input': '#0f1822',
      '--bg-canvas': '#090f17',
      '--bg-btn': '#2b425c',
      '--bg-btn-hover': '#375575',
      '--border': '#45688f',
      '--border-subtle': '#213347',
      '--text-main': '#e6f2ff',
      '--text-muted': '#9cb8d6',
      '--brand-color': '#63b3ed',
      '--accent': '#3182ce',
      '--accent-border': '#63b3ed',
      '--active-row': '#2b6cb0',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2f855a',
      '--save-border': '#48bb78',
    },
  },
  {
    id: 'syntheticritual',
    label: 'Synthetic Ritual',
    vars: {
      '--bg-app': '#170d12',
      '--bg-menubar': '#24131b',
      '--bg-panel': '#1c1016',
      '--bg-header': '#2e1822',
      '--bg-ribbon': '#23131a',
      '--bg-input': '#0f080b',
      '--bg-canvas': '#080406',
      '--bg-btn': '#381d29',
      '--bg-btn-hover': '#4a2636',
      '--border': '#613247',
      '--border-subtle': '#26141c',
      '--text-main': '#f5e1e8',
      '--text-muted': '#bd95a3',
      '--brand-color': '#fc8181',
      '--accent': '#9b2c2c',
      '--accent-border': '#f56565',
      '--active-row': '#742a2a',
      '--active-row-text': '#ffffff',
      '--save-bg': '#276749',
      '--save-border': '#38a169',
    },
  },
  {
    id: 'dripquest',
    label: 'Drip Quest',
    vars: {
      '--bg-app': '#0f1b24',
      '--bg-menubar': '#162733',
      '--bg-panel': '#12202b',
      '--bg-header': '#1b3040',
      '--bg-ribbon': '#152530',
      '--bg-input': '#0a1218',
      '--bg-canvas': '#050a0e',
      '--bg-btn': '#20394c',
      '--bg-btn-hover': '#2a4b63',
      '--border': '#345d7a',
      '--border-subtle': '#172936',
      '--text-main': '#e0f4ff',
      '--text-muted': '#8eb8d1',
      '--brand-color': '#4fd1c5',
      '--accent': '#0987a0',
      '--accent-border': '#0bc5ea',
      '--active-row': '#086f83',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2f855a',
      '--save-border': '#48bb78',
    },
  },
  {
    id: 'flawless',
    label: 'Flawless',
    vars: {
      '--bg-app': '#16161a',
      '--bg-menubar': '#222228',
      '--bg-panel': '#1a1a1f',
      '--bg-header': '#292930',
      '--bg-ribbon': '#202026',
      '--bg-input': '#0e0e11',
      '--bg-canvas': '#070709',
      '--bg-btn': '#303038',
      '--bg-btn-hover': '#3f3f4a',
      '--border': '#525260',
      '--border-subtle': '#24242b',
      '--text-main': '#f4f4f6',
      '--text-muted': '#a1a1aa',
      '--brand-color': '#eab308',
      '--accent': '#a16207',
      '--accent-border': '#eab308',
      '--active-row': '#854d0e',
      '--active-row-text': '#ffffff',
      '--save-bg': '#15803d',
      '--save-border': '#22c55e',
    },
  },
  {
    id: 'schoolblue',
    label: 'School Blue',
    vars: {
      '--bg-app': '#141e30',
      '--bg-menubar': '#1d2b45',
      '--bg-panel': '#172236',
      '--bg-header': '#233452',
      '--bg-ribbon': '#1b2840',
      '--bg-input': '#0d1421',
      '--bg-canvas': '#070b12',
      '--bg-btn': '#293d61',
      '--bg-btn-hover': '#354f7d',
      '--border': '#43639c',
      '--border-subtle': '#1d2b45',
      '--text-main': '#e8f0fe',
      '--text-muted': '#9bb0d4',
      '--brand-color': '#90cdf4',
      '--accent': '#2b6cb0',
      '--accent-border': '#63b3ed',
      '--active-row': '#2c5282',
      '--active-row-text': '#ffffff',
      '--save-bg': '#2f855a',
      '--save-border': '#48bb78',
    },
  },
  {
    id: 'chillday',
    label: 'Chill Day',
    vars: {
      '--bg-app': '#1d2228',
      '--bg-menubar': '#282f38',
      '--bg-panel': '#21272e',
      '--bg-header': '#303842',
      '--bg-ribbon': '#262d36',
      '--bg-input': '#14181c',
      '--bg-canvas': '#0c0e11',
      '--bg-btn': '#37414d',
      '--bg-btn-hover': '#465261',
      '--border': '#556375',
      '--border-subtle': '#293038',
      '--text-main': '#eceff4',
      '--text-muted': '#a5b1c2',
      '--brand-color': '#88c0d0',
      '--accent': '#5e81ac',
      '--accent-border': '#81a1c1',
      '--active-row': '#4c6a92',
      '--active-row-text': '#ffffff',
      '--save-bg': '#3b7a57',
      '--save-border': '#52a375',
    },
  },
];

export function applyEditorTheme(theme: EditorTheme): void {
  const root = document.documentElement;

  for (const [key, value] of Object.entries(theme.vars)) {
    root.style.setProperty(key, value);
  }
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '').trim();

  if (clean.length !== 6) return hex;

  const num = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));

  const r = clamp(((num >> 16) & 0xff) + amount);
  const g = clamp(((num >> 8) & 0xff) + amount);
  const b = clamp((num & 0xff) + amount);

  return `#${((1 << 24) + (r << 16) + (g << 8) + b)
    .toString(16)
    .slice(1)}`;
}

export function parseThemesInfo(
  id: string,
  text: string
): EditorTheme {
  const map: Record<string, string> = {};

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith('//') || line.startsWith('#')) {
      continue;
    }

    const eqIdx = line.indexOf('=');

    if (eqIdx === -1) continue;

    const k = line.slice(0, eqIdx).trim().toLowerCase();
    const v = line.slice(eqIdx + 1).trim();

    map[k] = v;
  }

  const rawName = map['name'] || map['title'] || id;
  const author = map['author'] ? ` (by ${map['author']})` : '';
  const isLight = (map['theme'] || '').toLowerCase() === 'light';

  const panelColor =
    map['panel-color'] ||
    map['bg'] ||
    (isLight ? '#dcd9d0' : '#1b252e');

  const borderColor =
    map['border-color'] ||
    map['border'] ||
    (isLight ? '#6b6b6b' : '#52687a');

  const accentColor =
    map['msgpreview-col'] ||
    map['tsc-tag-color'] ||
    map['accent'] ||
    (isLight ? '#245edb' : '#d49b63');

  const brandColor =
    map['tsc-tag-color'] ||
    map['splash-color'] ||
    accentColor;

  const textMain = isLight ? '#111111' : '#e8edf2';
  const textMuted = isLight ? '#383838' : '#a6b2bd';

  return {
    id,
    label: `${rawName}${author}`,
    vars: {
      '--bg-app': shadeHex(panelColor, isLight ? -12 : -10),
      '--bg-menubar': shadeHex(panelColor, isLight ? 10 : 8),
      '--bg-panel': panelColor,
      '--bg-header': shadeHex(panelColor, isLight ? -6 : 14),
      '--bg-ribbon': shadeHex(panelColor, isLight ? 4 : 5),
      '--bg-input': isLight ? '#ffffff' : '#0f1318',
      '--bg-canvas': '#090c10',
      '--bg-btn': shadeHex(panelColor, isLight ? 14 : 20),
      '--bg-btn-hover': shadeHex(panelColor, isLight ? -8 : 34),
      '--border': borderColor,
      '--border-subtle': shadeHex(panelColor, isLight ? -18 : -16),
      '--text-main': textMain,
      '--text-muted': textMuted,
      '--brand-color': brandColor,
      '--accent': accentColor,
      '--accent-border': borderColor,
      '--active-row': accentColor,
      '--active-row-text': '#ffffff',
      '--save-bg': '#2c5e43',
      '--save-border': '#48996d',
    },
  };
}