import type { Seat } from "../game/types";

export type Vec3 = [number, number, number];

export type SeatConfig = {
  handStart: Vec3;
  handStep: Vec3;
  handRotation: number;
  drawnPosition: Vec3;
  flowerStart: Vec3;
  flowerStep: Vec3;
  flowerRotation: number;
  meldStart: Vec3;
  meldStep: Vec3;
  meldRotation: number;
  concealedStart: Vec3;
  concealedStep: Vec3;
  discardOrigin: Vec3;
  discardColStep: Vec3;
  discardRowStep: Vec3;
  discardRotation: number;
  labelPosition: Vec3;
  labelRotation: number;
  markerPosition: Vec3;
};

export const TILE_WIDTH = 0.42;
export const TILE_HEIGHT = 0.13;
export const TILE_DEPTH = 0.62;
const HAND_TILE_SPACING = 0.41;
const DISCARD_COL_SPACING = 0.38;
const DISCARD_ROW_SPACING = 0.52;

export const seatConfig: Record<Seat, SeatConfig> = {
  east: {
    handStart: [-3.1, 0.17, 3.18],
    handStep: [HAND_TILE_SPACING, 0, 0],
    handRotation: 0,
    drawnPosition: [3.6, 0.17, 3.18],
    flowerStart: [-3.7, 0.17, 2.28],
    flowerStep: [0.4, 0, 0],
    flowerRotation: 0,
    meldStart: [-1.8, 0.17, 2.28],
    meldStep: [0.43, 0, 0],
    meldRotation: 0,
    concealedStart: [1.2, 0.17, 2.28],
    concealedStep: [0.43, 0, 0],
    discardOrigin: [-1.35, 0.17, 1.14],
    discardColStep: [DISCARD_COL_SPACING, 0, 0],
    discardRowStep: [0, 0, DISCARD_ROW_SPACING],
    discardRotation: 0,
    labelPosition: [0, 0.11, 3.92],
    labelRotation: 0,
    markerPosition: [0, 0.08, 3.02],
  },
  south: {
    handStart: [3.18, 0.17, -2.46],
    handStep: [0, 0, HAND_TILE_SPACING],
    handRotation: Math.PI / 2,
    drawnPosition: [3.83, 0.17, 3.02],
    flowerStart: [3.03, 0.17, -2.76],
    flowerStep: [0, 0, 0.38],
    flowerRotation: Math.PI / 2,
    meldStart: [3.03, 0.17, -1.6],
    meldStep: [0, 0, 0.41],
    meldRotation: Math.PI / 2,
    concealedStart: [3.03, 0.17, 1.06],
    concealedStep: [0, 0, 0.41],
    discardOrigin: [1.72, 0.17, -1.16],
    discardColStep: [0, 0, DISCARD_COL_SPACING],
    discardRowStep: [DISCARD_ROW_SPACING, 0, 0],
    discardRotation: Math.PI / 2,
    labelPosition: [4.72, 0.11, 0],
    labelRotation: Math.PI / 2,
    markerPosition: [3.38, 0.08, 0],
  },
  west: {
    handStart: [2.46, 0.17, -2.76],
    handStep: [-HAND_TILE_SPACING, 0, 0],
    handRotation: Math.PI,
    drawnPosition: [-3.02, 0.17, -3.04],
    flowerStart: [3.7, 0.17, -2.28],
    flowerStep: [-0.4, 0, 0],
    flowerRotation: Math.PI,
    meldStart: [1.8, 0.17, -2.28],
    meldStep: [-0.43, 0, 0],
    meldRotation: Math.PI,
    concealedStart: [-1.2, 0.17, -2.28],
    concealedStep: [-0.43, 0, 0],
    discardOrigin: [1.35, 0.17, -1.14],
    discardColStep: [-DISCARD_COL_SPACING, 0, 0],
    discardRowStep: [0, 0, -DISCARD_ROW_SPACING],
    discardRotation: Math.PI,
    labelPosition: [0, 0.11, -3.92],
    labelRotation: Math.PI,
    markerPosition: [0, 0.08, -3.02],
  },
  north: {
    handStart: [-3.18, 0.17, 2.46],
    handStep: [0, 0, -HAND_TILE_SPACING],
    handRotation: -Math.PI / 2,
    drawnPosition: [-3.83, 0.17, -3.02],
    flowerStart: [-3.03, 0.17, 2.76],
    flowerStep: [0, 0, -0.38],
    flowerRotation: -Math.PI / 2,
    meldStart: [-3.03, 0.17, 1.6],
    meldStep: [0, 0, -0.41],
    meldRotation: -Math.PI / 2,
    concealedStart: [-3.03, 0.17, -1.06],
    concealedStep: [0, 0, -0.41],
    discardOrigin: [-1.72, 0.17, 1.16],
    discardColStep: [0, 0, -DISCARD_COL_SPACING],
    discardRowStep: [-DISCARD_ROW_SPACING, 0, 0],
    discardRotation: -Math.PI / 2,
    labelPosition: [-4.72, 0.11, 0],
    labelRotation: -Math.PI / 2,
    markerPosition: [-3.38, 0.08, 0],
  },
};
