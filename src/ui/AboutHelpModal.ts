interface HelpTopic {
  id: string;
  label: string;
  icon: 'doc' | 'folder';
  html: string;
}

const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'welcome',
    label: 'Modding Help',
    icon: 'folder',
    html: [
      '<h1 style="margin:0 0 12px; font-size:24px; color:var(--brand-color);">Modding Help</h1>',
      '<p style="color:var(--text-muted); margin-bottom:18px;">Select a topic on the left to start learning about the magical world of Cave Story modding.</p>',
      '<h3 style="margin:14px 0 8px; color:var(--text-main);">Hidden Controls:</h3>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">Map Editor:</h4>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li><strong>Middle-click + drag</strong> allows you to pan the map around smoothly</li>',
      '<li><strong>Right-click</strong> a tile on the map to sample it (eyedropper)</li>',
      '<li><strong>Drag <code>⋮</code> dividers</strong> to resize the Map Listing, Tileset Palette, and Entity Inspector panes</li>',
      '<li><strong>Ctrl + Z / Ctrl + Y</strong> to Undo and Redo tile or entity edits</li>',
      '</ul>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">Entity Editor:</h4>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li><strong>Click</strong> an existing entity to inspect and edit its NPC Type, Event ID, Flag ID, and Flags</li>',
      '<li><strong>Click</strong> an empty tile in Entity mode to place a new entity</li>',
      '<li>Use <strong>Delete Entity</strong> in the inspector to remove selected entities</li>',
      '</ul>',
    ].join(''),
  },
  {
    id: 'anp',
    label: 'anp.txt',
    icon: 'doc',
    html: [
      '<h2 style="margin:0 0 10px; color:var(--brand-color);">ANP Animation States (&lt;ANP)</h2>',
      '<p style="color:var(--text-muted); margin-bottom:10px;">Used with <code>&lt;ANPXXXX:YYYY:ZZZZ</code> to set Entity <code>XXXX</code> to animation state <code>YYYY</code> and direction <code>ZZZZ</code>.</p>',
      '<table style="width:100%; border-collapse:collapse; font-size:11px;">',
      '<thead><tr style="background:var(--bg-header); text-align:left;"><th style="padding:4px 6px; border:1px solid var(--border);">NPC ID</th><th style="padding:4px 6px; border:1px solid var(--border);">Entity</th><th style="padding:4px 6px; border:1px solid var(--border);">Common States (YYYY)</th></tr></thead>',
      '<tbody>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0000</td><td style="padding:4px 6px; border:1px solid var(--border);">Null / Action Trigger</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Idle</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0004</td><td style="padding:4px 6px; border:1px solid var(--border);">Smoke / Dust</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Puff, 1: Trail</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0012</td><td style="padding:4px 6px; border:1px solid var(--border);">Balrog (Cutscene)</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Stand, 10: Surprised, 20: Jump, 30: Fly, 50: Hurt</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0019</td><td style="padding:4px 6px; border:1px solid var(--border);">Balrog (Burst)</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Idle, 10: Burst Down</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0020</td><td style="padding:4px 6px; border:1px solid var(--border);">Computer / Terminal</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Off, 1: Blinking Screen</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0040</td><td style="padding:4px 6px; border:1px solid var(--border);">Santa</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Stand, 1: Walk, 3: Cower</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0042</td><td style="padding:4px 6px; border:1px solid var(--border);">Sue</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Stand, 3: Walk, 8: Struggling, 10: Hurt</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0065</td><td style="padding:4px 6px; border:1px solid var(--border);">Bat (Black)</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Hang, 1: Fly</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0074</td><td style="padding:4px 6px; border:1px solid var(--border);">Jack</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Stand, 8: Walk</td></tr>',
      '<tr><td style="padding:4px 6px; border:1px solid var(--border);">0075</td><td style="padding:4px 6px; border:1px solid var(--border);">Kanpachi</td><td style="padding:4px 6px; border:1px solid var(--border);">0: Stand, 10: Fishing</td></tr>',
      '</tbody></table>',
    ].join(''),
  },
  {
    id: 'themes',
    label: 'Themes',
    icon: 'doc',
    html: [
      '<h2 style="margin:0 0 10px; color:var(--brand-color);">Custom Themes (themesinfo.txt)</h2>',
      '<p style="color:var(--text-muted); margin-bottom:10px;">Balrog\'s NetWeb supports Dog Studio &amp; Misery\'s Magica <code>themesinfo.txt</code> theme files. You can load them either by clicking <strong>Import Theme</strong> in the top bar or automatically when opening a folder that contains <code>themesinfo.txt</code>.</p>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">How to Import a Theme</h4>',
      '<ol style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li>Create a plain text file named <code>themesinfo.txt</code> (or <code>mytheme.txt</code>).</li>',
      '<li>Click <strong>Import Theme</strong> in the top menu bar and select your file.</li>',
      '<li>Your custom theme will be added to the <strong>Theme</strong> dropdown and applied immediately!</li>',
      '</ol>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">Example themesinfo.txt Format</h4>',
      '<pre style="background:var(--bg-app); border:1px solid var(--border); padding:10px; border-radius:3px; font-size:11px; line-height:1.45; overflow-x:auto; color:var(--text-main);">' +
        'name=chill day\n' +
        'author=:P\n' +
        'description=I AM A ARCHITECT\n' +
        'theme=light\n\n' +
        'panel-color=#83a767\n' +
        'splash-color=#30203d\n' +
        'border-color=#505050\n' +
        'map-outline=#ff00ff\n' +
        'tsc-tag-color=#0000ff\n' +
        'tsc-tag-background=#f0f0f0\n\n' +
        'msgpreview-col=#3D74AB\n' +
        'msgpreview-background=#5E6173\n' +
        'msgpreview-border=#9F7E6E' +
      '</pre>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">Supported Keys</h4>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li><code>name</code>, <code>author</code>, <code>description</code> — Display name and credits shown in the theme picker</li>',
      '<li><code>theme=light</code> or <code>theme=dark</code> — Sets light (dark text) or dark (light text) UI contrast</li>',
      '<li><code>panel-color</code> — Main panel, toolbar, and sidebar background color</li>',
      '<li><code>border-color</code> — Panel and button border outlines</li>',
      '<li><code>tsc-tag-color</code> &amp; <code>msgpreview-col</code> — Brand title and active selection highlight color</li>',
      '</ul>',
    ].join(''),
  },
  {
    id: 'lyger',
    label: "Lyger's Refs",
    icon: 'folder',
    html: [
      '<h2 style="margin:0 0 10px; color:var(--brand-color);">Lyger\'s Modding Reference</h2>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">Directions (ZZZZ)</h4>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.5;">',
      '<li><code>0000</code> — Left</li>',
      '<li><code>0001</code> — Up</li>',
      '<li><code>0002</code> — Right</li>',
      '<li><code>0003</code> — Down</li>',
      '<li><code>0004</code> — Center / Player Direction</li>',
      '</ul>',
      '<h4 style="margin:10px 0 4px; color:var(--brand-color);">Entity Flags (Bitmask)</h4>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.5;">',
      '<li><code>0x0001 (1)</code> — Solid (Bouncy / Pushable)</li>',
      '<li><code>0x0002 (2)</code> — Ignore Tile 44 (No NPC wall)</li>',
      '<li><code>0x0004 (4)</code> — Invulnerable (Tink sound)</li>',
      '<li><code>0x0008 (8)</code> — Ignore Solid Tiles</li>',
      '<li><code>0x0010 (16)</code> — Bouncy Top</li>',
      '<li><code>0x0020 (32)</code> — Shootable</li>',
      '<li><code>0x0040 (64)</code> — Solid (Hard)</li>',
      '<li><code>0x0100 (256)</code> — Run Event on Contact</li>',
      '<li><code>0x0800 (2048)</code> — Appear only if Flag ID is set</li>',
      '<li><code>0x2000 (8192)</code> — Call Event on Interaction (Down key)</li>',
      '<li><code>0x4000 (16384)</code> — Disappear when Flag ID is set</li>',
      '</ul>',
    ].join(''),
  },
  {
    id: 'using',
    label: "Using Balrog's",
    icon: 'folder',
    html: [
      '<h2 style="margin:0 0 10px; color:var(--brand-color);">Using Balrog\'s NetWeb</h2>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li><strong>Open Folder:</strong> Select your Cave Story <code>data/</code> folder (or full game root folder) to load all maps, tilesets, backgrounds, NPC sheets, scripts, and stage tables.</li>',
      '<li><strong>Open Files:</strong> Load or add individual <code>.pxm</code>, <code>.pxe</code>, <code>.tsc</code>, <code>.exe</code>, or <code>stage.tbl</code> files without clearing your current session.</li>',
      '<li><strong>Multi-Map Tabs:</strong> Open multiple maps from the left Map Listing and switch between them at the top of the workspace. Each tab keeps its own Undo/Redo stack and scroll position.</li>',
      '<li><strong>CS+ 2026 Expansions:</strong> Automatically groups Main Game and each Expansion folder into collapsible sections, compositing #FAAFFA / #000000 masks over base .1.png Remastered assets.</li>',
      '<li><strong>Themes:</strong> Switch between 15 built-in themes (or roll your mouse wheel over the Theme dropdown) and import custom themesinfo.txt files via Import Theme.</li>',
      '</ul>',
    ].join(''),
  },
  {
    id: 'tsc',
    label: 'TSC',
    icon: 'folder',
    html: [
      '<h2 style="margin:0 0 10px; color:var(--brand-color);">Text Script (TSC) Quick Guide</h2>',
      '<p>Every TSC script is organized into 4-digit event headers (#0100) and 3-character commands (&lt;MSG, &lt;TRA, &lt;END).</p>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li><code>#0090–#0094</code> — Standard Door / Map Entrance events</li>',
      '<li><code>&lt;PRI</code> / <code>&lt;KEY</code> — Lock player controls before dialogue or cutscenes</li>',
      '<li><code>&lt;FRE</code> — Always call before <code>&lt;END</code> so the player isn\'t softlocked!</li>',
      '<li><code>&lt;MSG ... &lt;NOD ... &lt;CLO</code> — Open message box, wait for key press, close box</li>',
      '<li><code>&lt;TRAxxxx:yyyy:zzzz:wwww</code> — Warp to Map XXXX, run Event YYYY, spawn at (ZZZZ, WWWW)</li>',
      '<li><code>&lt;FL+xxxx</code> / <code>&lt;FLJxxxx:yyyy</code> — Set global flag XXXX / Jump to event YYYY if flag is set</li>',
      '</ul>',
    ].join(''),
  },
  {
    id: 'general',
    label: 'General',
    icon: 'folder',
    html: [
      '<h2 style="margin:0 0 10px; color:var(--brand-color);">General Cave Story Specs</h2>',
      '<ul style="margin:0 0 12px; padding-left:20px; line-height:1.6;">',
      '<li><strong>Screen Resolution:</strong> 320×240 (1× Freeware) / 640×480 (2× Cave Story+)</li>',
      '<li><strong>Tile Size:</strong> 16×16 pixels (1×) / 32×32 pixels (2×)</li>',
      '<li><strong>Screen Size in Tiles:</strong> 20×15 tiles (minimum map size: 21×16)</li>',
      '<li><strong>Max Entities per Map:</strong> 256 (plus ~256 dynamic runtime NPCs)</li>',
      '<li><strong>Max Flags:</strong> 8,000 global flags (0000–7999)</li>',
      '<li><strong>Stage Table Priority:</strong> stage.tbl → CaveStory+.exe → Stage/Table//Metadata.json → Freeware .exe → mrmap.bin → csmap.bin</li>',
      '</ul>',
    ].join(''),
  },
];

export function showAboutHelpModal(
  initialTab: 'about' | 'help' = 'about'
): void {
  document.getElementById('mm-modal-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'mm-modal-overlay';

  overlay.style.cssText =
    'position:fixed; inset:0; background:rgba(0,0,0,0.65); display:flex; align-items:center; justify-content:center; z-index:9999;';

  if (initialTab === 'about') {
    const box = document.createElement('div');

    box.style.cssText =
      'width:480px; max-width:92vw; background:var(--bg-panel); color:var(--text-main); border:1px solid var(--border); border-radius:3px; display:flex; flex-direction:column; box-shadow:0 8px 28px rgba(0,0,0,0.65);';

    box.innerHTML = [
      '<h3 style="margin:0 0 8px; color:var(--brand-color); font-size:15px; display:flex; align-items:center; justify-content:center; gap:8px;"><img src="./favicon.svg" width="192" height="192" style="image-rendering:pixelated;" alt="" />Balrog\'s NetWeb</h3>',
      '<div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:var(--bg-header); border-bottom:1px solid var(--border); font-weight:bold;">',
      '<span>About — Balrog\'s NetWeb</span>',
      '<button id="mm-modal-close" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:18px;">×</button>',
      '</div>',
      '<div style="padding:24px; text-align:center;">',
      '<h2 style="margin:0 0 8px; color:var(--brand-color);">Balrog\'s NetWeb</h2>',
      '<p style="font-size:12px; color:var(--text-muted); margin:0 0 14px;">A browser-based Cave Story level, entity, stage table, and TSC script editor built for Freeware and Cave Story+ / CS+ 2026 mods.</p>',
      '<p style="font-size:12px; margin:0 0 14px;">Runs 100% locally in your browser—your mod files never leave your computer.</p>',
      '<p style="font-size:11px; color:var(--text-muted);">Inspired by Noxid\'s Booster\'s Lab, Misery\'s Magica, Dog Studio, Miza, CaveEditor, and Sue\'s Workshop.</p>',
      '</div>',
      '<div style="padding:10px 14px; border-top:1px solid var(--border); display:flex; justify-content:flex-end;">',
      '<button id="mm-modal-ok" style="padding:5px 20px; cursor:pointer;">OK</button>',
      '</div>',
    ].join('');

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const close = () => overlay.remove();

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    document.getElementById('mm-modal-close')?.addEventListener('click', close);
    document.getElementById('mm-modal-ok')?.addEventListener('click', close);

    return;
  }

  let activeTopicId = 'welcome';

  const box = document.createElement('div');

  box.style.cssText =
    'width:760px; max-width:94vw; height:520px; max-height:88vh; background:var(--bg-panel); color:var(--text-main); border:1px solid var(--border); border-radius:3px; display:flex; flex-direction:column; box-shadow:0 10px 32px rgba(0,0,0,0.75);';

  const renderHelpBody = () => {
    const current =
      HELP_TOPICS.find((t) => t.id === activeTopicId) ?? HELP_TOPICS[0];

    box.innerHTML = [
      '<div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:var(--bg-header); border-bottom:1px solid var(--border); font-weight:bold;">',
      '<span>HALP — Modding Help</span>',
      '<button id="mm-modal-close" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:18px;">×</button>',
      '</div>',
      '<div style="display:flex; flex:1; min-height:0;">',
      '<div style="width:180px; flex-shrink:0; overflow-y:auto; border-right:1px solid var(--border); padding:8px 0;">',
      HELP_TOPICS.filter((t) => t.id !== 'welcome')
        .map((t) => {
          const isSelected = t.id === activeTopicId;
          const badge = t.icon === 'doc' ? '📄' : '📁';

          return `<div class="help-topic-row" data-id="${t.id}" style="padding:5px 10px; cursor:pointer; font-size:12px; display:flex; align-items:center; gap:6px; background:${isSelected ? 'var(--active-row)' : 'transparent'}; color:${isSelected ? 'var(--active-row-text)' : 'var(--text-main)'};">${badge} <span>${t.label}</span></div>`;
        })
        .join(''),
      '</div>',
      `<div style="flex:1; padding:18px 22px; overflow-y:auto; background:var(--bg-canvas); font-size:13px; line-height:1.55; user-select:text;">${current.html}</div>`,
      '</div>',
    ].join('');

    box.querySelector('#mm-modal-close')?.addEventListener('click', () => {
      overlay.remove();
    });

    box.querySelectorAll('.help-topic-row').forEach((el) => {
      el.addEventListener('click', () => {
        activeTopicId = (el as HTMLElement).dataset.id || 'welcome';
        renderHelpBody();
      });
    });
  };

  renderHelpBody();

  overlay.appendChild(box);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.remove();
    }
  });
}