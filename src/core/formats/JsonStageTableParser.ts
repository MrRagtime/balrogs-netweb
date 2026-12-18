import { StageEntry } from './StageTblParser';

export interface CsPlus2026MetadataJson {
  parts?: string;
  map?: string;
  bkType?: number;
  back?: string;
  back_water?: string;
  npc?: string;
  boss?: string;
  'boss no'?: number;
  lighting?: string;
  name?: string;
  camera?: string;
}

export interface CampaignStageGroup {
  campaignId: string;
  campaignName: string;
  stages: StageEntry[];
}

function isLanguageFolderPath(relPath: string): boolean {
  return /(?:^|\/)language(?:\/|$)/i.test(relPath);
}

export async function parseCsPlus2026Campaigns(
  metadataFiles: File[],
  expansionJsonFiles: File[]
): Promise<CampaignStageGroup[]> {
  const expansionNames = new Map<string, string>();

  for (const expFile of expansionJsonFiles) {
    const rel = (
      (expFile as File & { webkitRelativePath?: string }).webkitRelativePath ||
      expFile.name
    ).replace(/\\/g, '/');

    if (isLanguageFolderPath(rel)) continue;

    const match = rel.match(/expansion\/([^/]+)\/expansion\.json$/i);
    if (!match) continue;

    const folderId = match[1].toLowerCase();

    try {
      const parsed = JSON.parse(await expFile.text()) as {
        full_name?: string;
      };

      if (parsed.full_name) {
        expansionNames.set(folderId, parsed.full_name);
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  const rawGrouped = new Map<
    string,
    Map<number, CsPlus2026MetadataJson>
  >();

  for (const file of metadataFiles) {
    const rel = (
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name
    ).replace(/\\/g, '/');

    if (isLanguageFolderPath(rel)) continue;

    // Matches both "Stage/Table/1/Metadata.json" and direct "Table/1/Metadata.json" folder picks
    const tableMatch = rel.match(
      /(?:^|\/)table\/(\d+)\/metadata\.json$/i
    );

    if (!tableMatch) continue;

    const stageIdx = parseInt(tableMatch[1], 10);
    const expMatch = rel.match(/expansion\/([^/]+)\//i);
    const campaignId = expMatch
      ? expMatch[1].toLowerCase()
      : 'main';

    if (!rawGrouped.has(campaignId)) {
      rawGrouped.set(
        campaignId,
        new Map<number, CsPlus2026MetadataJson>()
      );
    }

    try {
      const raw = JSON.parse(
        await file.text()
      ) as CsPlus2026MetadataJson;

      rawGrouped.get(campaignId)!.set(stageIdx, raw);
    } catch (err) {
      console.warn(`Skipped ${rel}:`, err);
    }
  }

  const mainRawMap =
    rawGrouped.get('main') ??
    new Map<number, CsPlus2026MetadataJson>();

  const results: CampaignStageGroup[] = [];

  const sortedIds = Array.from(rawGrouped.keys()).sort((a, b) => {
    if (a === 'main') return -1;
    if (b === 'main') return 1;

    return a.localeCompare(b);
  });

  for (const cid of sortedIds) {
    const stageMap = rawGrouped.get(cid)!;
    const entries: StageEntry[] = [];

    for (const [stageIdx, raw] of stageMap) {
      const base =
        cid !== 'main'
          ? mainRawMap.get(stageIdx)
          : undefined;

      const merged: CsPlus2026MetadataJson = {
        ...base,
        ...raw,
      };

      entries.push({
        index: stageIdx,
        tileset: String(merged.parts ?? '0'),
        filename: String(merged.map ?? '0'),
        scrollType: Number(merged.bkType ?? 0),
        background: String(merged.back ?? 'bk0'),
        npcSheet1: String(merged.npc ?? '0'),
        npcSheet2: String(merged.boss ?? '0'),
        bossNo: Number(merged['boss no'] ?? 0),
        name: String(merged.name ?? ''),
        jpName: '',
      });
    }

    entries.sort((a, b) => a.index - b.index);

    results.push({
      campaignId: cid,
      campaignName:
        cid === 'main'
          ? 'Main Game'
          : expansionNames.get(cid) ?? cid,
      stages: entries,
    });
  }

  return results;
}