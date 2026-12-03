// Senja Circuit — shared constants. One place for every number the other
// modules agree on: canvas size, race length, track width and physics tuning.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOTAL_LAPS = 3;

// Half the drivable asphalt width, in world pixels. The car is off-track
// (grass) when its distance to the centreline exceeds this plus a margin.
export const TRACK_HALF_WIDTH = 62;
export const CAR_LENGTH = 34;
export const CAR_WIDTH = 18;

// Physics tuning (arcade, not a simulator).
export const PHYS = {
  engineAccel: 380, // px/s^2 while the throttle is held
  brakeAccel: 620, // px/s^2 while braking
  reverseMax: 170, // px/s backwards
  roadMaxSpeed: 470, // px/s on asphalt
  grassMaxSpeed: 190, // px/s on grass
  drag: 0.32, // 1/s, rolling + air drag on the forward speed
  grassDrag: 1.15, // extra 1/s drag on grass
  gripRoad: 9.0, // 1/s, how fast sideways velocity is killed on asphalt
  gripGrass: 5.0, // 1/s, sideways grip on grass
  gripHandbrake: 2.2, // 1/s, sideways grip while the handbrake is held
  steerRate: 3.1, // rad/s of heading change at full lock and full speed
  steerLowSpeedBoost: 1.6, // extra turn authority when crawling
};

// Displayed speed: world px/s mapped to a plausible km/h number.
export const PX_TO_KMH = 0.46;

// Palette: a dusk ("senja") meeting — warm asphalt, deep green grass,
// orange player car against a teal rival.
export const COLORS = {
  grassA: '#2f6b2d',
  grassB: '#2a6128',
  asphalt: '#3b4048',
  asphaltEdge: '#e8e4d8',
  centreLine: '#f2c14e',
  kerbRed: '#d8443c',
  kerbWhite: '#f4f1e6',
  runoff: '#c9a86a',
  player: '#ff7a1a',
  playerDark: '#c85a08',
  rival: '#17b6d8',
  rivalDark: '#0d7d99',
  hudPanel: 'rgba(12, 16, 12, 0.72)',
  hudText: '#f5f2e8',
  hudAccent: '#ffb03a',
  checkDark: '#141414',
  checkLight: '#f8f8f8',
};
