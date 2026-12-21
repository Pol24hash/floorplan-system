// Floor plan geometry (pixels of the original image). Edit here only if the office layout changes.
export const W = 1595, H = 521, CW = 38, CH = 12;

const rng = (a, b) => { const o = []; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) o.push(i); return o; };
// block(x, y, rows): rows of seat numbers, null = gap. Each seat becomes a box.
const block = (x, y, rows) =>
  rows.flatMap((row, ri) => row.map((n, ci) => n == null ? null : { id: String(n), x: x + ci * CW, y: y + ri * CH }).filter(Boolean));

export const SEATS = [
  ...block(150, 41, [rng(122, 127)]), ...block(113, 64, [[121]]),
  ...block(417, 53, [rng(128, 135), rng(143, 136)]), ...block(417, 89, [rng(144, 151), rng(159, 152)]),
  ...block(113, 138, [rng(114, 120), rng(113, 107)]),
  ...block(113, 173, [[100, 101, 102, 103, 104, 105, 106], [99, 98, null, 97, 96, 95, 94]]),
  ...block(75, 209, [rng(86, 93), rng(85, 78)]), ...block(75, 245, [rng(70, 77), rng(69, 62)]),
  ...block(75, 281, [rng(54, 61), rng(53, 46)]), ...block(37, 317, [[34], [33], [32]]),
  ...block(151, 352, [rng(45, 40), [null, 35, 36, 37, 38, 39]]),
  ...block(75, 377, [[27, 26], [28, 25], [29, 24], [30, 23], [31, 21]]),
  ...block(189, 425, [[17, 18, 19, 20], [16, 15, 14, 13]]),
  ...block(379, 461, [[2, 1]]), ...block(189, 473, [[6, 5, 4, 3]]), ...block(189, 485, [rng(7, 12)]),
  ...block(835, 53, [rng(160, 166), rng(173, 167)]),
  ...block(835, 89, [[174, 175, 176, 178, 179, 180, 181], rng(188, 182)]),
  ...block(1101, 17, [rng(189, 194)]), ...block(1139, 53, [rng(199, 195), rng(200, 204)]),
  ...block(1139, 126, [rng(205, 212)]), ...block(1177, 162, [rng(213, 216)]),
  ...block(1177, 186, [rng(217, 222), rng(228, 223)]), ...block(1177, 222, [rng(238, 233), rng(239, 244)]),
  ...block(1177, 258, [rng(250, 245), rng(251, 256)]), ...block(1177, 294, [rng(261, 257), rng(262, 266)]),
  ...block(1443, 185, [[229], [230], [231], [232]]),
  ...block(1177, 378, [rng(267, 272), [279, 278, 2777, 276, 275, 274, 273]]),
  ...block(1177, 414, [rng(280, 285), [292, 291, 290, 289, 287, 286]]),
].map((s) => ({ ...s, w: CW, h: CH }));

// [label, x, y, w, h, options]  v = vertical text, pos = 't' | 'b' (default centered)
export const ROOMS = [
  ['PM OFFICE', 0, 64, 113, 48], ["TL'S OFFICE", 1329, 17, 114, 58], ["PM'S OFFICE", 1443, 137, 114, 35],
  ['EE ROOM', 1025, 148, 75, 60], ['LOBBY', 455, 282, 152, 70], ['CLINIC', 455, 352, 152, 48],
  ['ENTRANCE', 417, 282, 38, 70, { v: 1 }], ['ENTRANCE', 607, 282, 38, 70, { v: 1 }],
  ['HALLWAY', 645, 282, 342, 70], ['ELEVATOR', 683, 268, 152, 14], ['ELEVATOR', 835, 268, 76, 14],
  ['ELEVATOR', 683, 352, 152, 14], ['ELEVATOR', 835, 352, 76, 14],
  ['HALLWAY', 987, 293, 76, 35], ['SERVER B', 987, 328, 76, 35], ['SERVER A', 1025, 376, 62, 48],
  ['HALLWAY', 987, 424, 114, 24], ['HALLWAY', 455, 436, 228, 24],
  ['UTILITY STORAGE', 683, 376, 190, 48], ['ADMIN STORAGE', 873, 376, 114, 48], ['PANTRY', 683, 424, 304, 84],
  ['HALLWAY', 1101, 138, 38, 370, { v: 1 }], ['OFFICE', 1405, 329, 76, 35], ['OFFICE', 1139, 460, 38, 48],
  ['TRAINING ROOM', 37, 365, 150, 83, { pos: 't' }], ['HR / Recruitment', 151, 461, 304, 48, { pos: 'b' }],
];
export const LINES = [[758, 5, 758, 148], [758, 148, 1025, 148]];
