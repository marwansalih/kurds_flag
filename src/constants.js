// @ts-check
// App-wide constants (issue #15, step 2). Checked by TypeScript in strict mode (tsconfig.strict.json).

/** Flag colours, used when drawing frames. */
export const C = { red: '#ED2024', white: '#FFFFFF', green: '#278E43', gold: '#FEBD11' };

/** Size of the square picture and preview, in pixels. */
export const S = 1080;
/** Length of one animation loop, in seconds. */
export const PERIOD = 2;
/** Longest part of a video that is used, in seconds. */
export const MAXVID = 60;
export const TAU = Math.PI * 2;
/** The public address, used in share messages and the Story. */
export const SITE = 'https://marwansalih.github.io/kurds_flag/';

/** Frame styles, in the order of the frame picker. */
export const STYLES = ['flagday', 'newroz', 'ring', 'rings', 'arc', 'sun', 'wave', 'flag', 'sash', 'corner'];
/** Frames for special days, marked in the picker. */
export const SPECIAL = new Set(['flagday', 'newroz']);
/** Adjustment defaults: what "Reset adjustments" returns to. */
export const DEF = { zoom: 1, ox: 0, oy: 0, size: 10, alpha: 100 };

const MB = 1048576;
/** Upload limits (issue #3). Larger photos are drawn once into a photoSide canvas. */
export const LIM = { photoBytes: 40 * MB, photoPixels: 50e6, photoSide: 2160, videoBytes: 500 * MB, videoSeconds: 600 };
