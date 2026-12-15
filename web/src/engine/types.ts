export type Facing4 = "SE" | "SW" | "NW" | "NE";
export type LightingMood = "morning" | "afternoon" | "golden" | "dusk";
export type SeasonId = "spring" | "summer" | "fall" | "winter";
export type WeatherKind = "sunny" | "breeze" | "rain";
export type SceneId = "studio" | "town" | "shrine" | "expo";
export type FestivalAtmosphereId = "none" | "sakura_night" | "summer_fireworks" | "tsukimi_moon" | "winter_lanterns";
export type Point2 = [number, number];

export interface OccluderSpec {
  id: string;
  file: string;
  x: number;
  y: number;
  w: number;
  h: number;
  zY: number;
}

export interface UpgradeSpec {
  id: string;
  upgradeId?: string;
  file: string;
  x: number;
  y: number;
  w: number;
  h: number;
  zY: number;
}

export interface SeatSpec {
  id: string;
  employee: string;
  x: number;
  y: number;
  facing: Facing4;
}

export type StationAction =
  | "projects"
  | "story"
  | "upgrades"
  | "team"
  | "world_map"
  | "town_coffee"
  | "town_shop"
  | "town_shrine"
  | "shrine_omikuji"
  | "shrine_koi"
  | "shrine_bench"
  | "expo_booth"
  | "expo_stall"
  | "expo_stage";

export interface StationSpec {
  id: string;
  label: string;
  icon: "code" | "plan" | "coffee" | "deck" | "game";
  x: number;
  y: number;
  action: StationAction;
}

export interface NpcPatrolSpec {
  id: string;
  name: string;
  role: string;
  points: Point2[];
  barks: string[];
}

export interface AmbientSpec {
  waterZones: { x: number; y: number; w: number; h: number }[];
  lanterns: { x: number; y: number }[];
  steam: { x: number; y: number }[];
  monitors: { x: number; y: number; w: number; h: number }[];
  petalZone: { x: number; y: number; w: number; h: number };
}

export interface CatSpotSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  requiresUpgrade?: boolean;
}

export interface DioramaManifest {
  id: string;
  title: string;
  scene?: SceneId;
  tier: 1 | 2;
  width: number;
  height: number;
  basePlate: string;
  spawn: { x: number; y: number };
  founderSeat?: { x: number; y: number; facing: Facing4 };
  doorwayWaypoint?: Point2;
  catSpot?: CatSpotSpec;
  lunchSpots?: { x: number; y: number; facing: Facing4 }[];
  walkablePolygons: Point2[][];
  seats: SeatSpec[];
  stations: StationSpec[];
  npcPatrols: NpcPatrolSpec[];
  ambient: AmbientSpec;
  occluders: OccluderSpec[];
  upgrades: UpgradeSpec[];
}
