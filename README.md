## Balrog's NetWeb

Huzzah!! A fully local client-side, browser-based Cave Story Editor online inspired by [Misery's Magica](https://github.com/MrRagtime/miserys-magica).

Live Editor: [https://mrragtime.github.io/balrogs-netweb](https://mrragtime.github.io/balrogs-netweb)

### Features
Custom themes plus importing themes (with support for Dog Studio/Misery's Magica Themes).
Freeware, Cave Story+ (2011/Compat Mode for d-rs, and etc), & Cave Story+ 2026 (plus Expansions).

### Contributing

If you are planning to contribute a change, please open an issue in github's issue tracker so I can let you know whether it fits into the project roadmap. All merge requests are subject to code review.

## Organization

The project's source files are separated into several modules, each grouping approximately similar functional units of the editor.

* **`public/`**
  * Holds static resources used by the web application such as `favicon.svg` and `default_entityInfo.txt`.
* **`src/`**
  * Contains the main application entry point (`main.ts`), global UI theme stylesheet (`styles/magica.css`), and multi-tab workspace coordinator.
  * **`src/core/`**
    * Core editor state management, including the per-map Undo/Redo snapshot stack (`HistoryManager.ts`).
  * **`src/core/formats/`**
    * Binary and text file parsers/serializers for Cave Story assets:
      * **Maps & Tiles (`PxmParser.ts`):** Reads and writes `.pxm` map layouts (Freeware v0x10 and CS+ 2026 extended formats) and `.pxa` tile attribute tables.
      * **Entities & NPCs (`PxeParser.ts`, `NpcTblParser.ts`, `EntityInfoParser.ts`):** Parses/serializes `.pxe` entity placements, `npc.tbl` stats/display boxes, and `entityInfo.txt` sprite definitions.
      * **Stage Tables & Executables (`StageTblParser.ts`, `JsonStageTableParser.ts`, `ExeStageParser.ts`):** Loads map metadata from `stage.tbl`, Cave Story+ 2026 `Stage/Table/*/Metadata.json` + `Expansion/`, `CaveStory+.exe`, Freeware `*.exe`, `mrmap.bin`, and `csmap.bin`.
      * **Scripts (`TscParser.ts`):** Decodes and encodes encrypted `.tsc` and plain `.sjs` event scripts.
      * **Themes (`ThemeParser.ts`):** Built-in editor themes (Balrog's NetWeb, Miserable, Dog Studio, Miza, Booster's Lab, CaveEditor, Sue's Workshop, and community palettes) plus Dog Studio `themesinfo.txt` support.
  * **`src/renderer/`**
    * HTML5 Canvas rendering pipeline (`MapRenderer.ts`), tileset/sprite sheet loader with CS+ 2026 `#FAAFFA` base-asset compositing (`TilesetLoader.ts`), and NPC sprite sheet resolver (`NpcSpriteResolver.ts`).
  * **`src/ui/`**
    * Interactive editor views and layout widgets, including the tileset palette (`TilesetPalette.ts`), stage table editor (`StageTableEditor.ts`), TSC script editor (`ScriptEditorView.ts`), draggable pane splitters (`SplitResizer.ts`), and the Help/About dialogs (`AboutHelpModal.ts`).

## License

This project is licensed under the MIT License. https://mit-license.org