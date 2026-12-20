import unitsManifest from './units.json';
import sequenceAndSeriesData from './problems.json';
import type { UnitDataset, UnitManifestItem } from '../types/trainer';

/**
 * Multi-unit registry.
 * To add a new unit (e.g. Differential Calculus, Linear Algebra):
 *   1. Drop the exported JSON file in `src/data/<unit-slug>.json` matching `UnitDataset`.
 *   2. Add its summary entry to `src/data/units.json`.
 *   3. Import and register it in `UNIT_DATASETS` below (1 line).
 */
export const UNIT_MANIFEST: UnitManifestItem[] = unitsManifest as UnitManifestItem[];

const UNIT_DATASETS: Record<string, UnitDataset> = {
  'sequence-and-series': sequenceAndSeriesData as UnitDataset,
};

export function getUnitDataset(unitId: string): UnitDataset {
  return UNIT_DATASETS[unitId] ?? sequenceAndSeriesData as UnitDataset;
}

export function getDefaultUnitId(): string {
  return UNIT_MANIFEST[0]?.id ?? 'sequence-and-series';
}
