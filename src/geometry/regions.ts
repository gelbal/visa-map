// ABOUTME: The parts of the world the map can zoom to, as longitude and latitude boxes.
// ABOUTME: Each box lists its west, south, east and north edges in degrees; the whole world needs none.
export const regions = {
  world: { label: 'World', box: null },
  europe: { label: 'Europe', box: [-12, 34, 42, 66] },
  'middle-east': { label: 'Middle East', box: [24, 12, 66, 43] },
  africa: { label: 'Africa', box: [-20, -36, 54, 38] },
  asia: { label: 'Asia', box: [60, -11, 146, 54] },
  caribbean: { label: 'Caribbean', box: [-92, 6, -57, 28] },
  americas: { label: 'Americas', box: [-130, -56, -30, 62] },
  pacific: { label: 'Pacific', box: [110, -48, 190, 20] },
} as const;

export type RegionId = keyof typeof regions;

export const regionIds = Object.keys(regions) as RegionId[];

export function isRegionId(value: string | null): value is RegionId {
  return value !== null && Object.hasOwn(regions, value);
}
