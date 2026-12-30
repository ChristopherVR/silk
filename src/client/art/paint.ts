import { placeAt } from '../../sim/voyage.ts';
import { assetUrl } from '../files.ts';
import { inGame, plates } from './illustrations.ts';
import type { Ctx } from './ink.ts';

/** Standalone painted pieces. Bounds are in source pixels, the last three numbers are
 * the width, height limit and base of the sprite in world units. Physics stays in the plan. */
type Piece = [name: string, x: number, y: number, right: number, bottom: number, width: number, height: number, base: number];
const expressions = (who: string, x: number[], top: number, w: number, h: number, offset = 512): Piece[] =>
  [0, 1, 2, 3, 4, 5].map((i) => {
    const l = x[i % 3]!, t = top + (i < 3 ? 0 : offset);
    return [who + '_head_' + i, l, t, l + w, t + h, w, h, 0];
  });
// Each greeting shares its feet and scale with the resting drawing above it.
function friend(id: string, l: number, t: number, r: number, b: number, height: number, step = 512): Piece[] {
  return [0, 1].map(i => ['friend:' + id + ':' + i, l, t + step * i, r, b + step * i, 192, height, 2]);
}

const burst = (id: string): Piece[] => [0, 1, 2, 3, 4, 5].map(i => {
  const x = (i % 3) * 512, y = i < 3 ? 0 : 512;
  return [id + i, x, y, x + 512, y + 512, 154, 154, 0];
});
export const sheets: Record<string, Piece[]> = {
  wainscot: [
    ['pipework', 10, 10, 905, 290, 886, 296, 5],
    ['potrack', 911, 0, 1809, 290, 886, 296, 5],
    ['toytrain', 10, 297, 905, 567, 886, 296, 5],
    ['mooncloth', 911, 297, 1809, 567, 886, 296, 5],
    ['cogs', 10, 575, 905, 854, 886, 296, 5],
    ['gauges', 911, 575, 1809, 854, 886, 296, 5],
  ],
  cottondust: burst('dust_'),
  impact: burst('hit_'),
  haberdashery: [
    ['fastener', 52, 13, 460, 499, 84, 100, 0],
    ['ferrule', 565, 54, 968, 457, 38, 38, 0],
    ['darn', 1067, 35, 1509, 490, 90, 93, 0],
    ['knit', 138, 516, 364, 1016, 96, 245, 0],
    ['muddy', 518, 628, 1004, 921, 44, 27, 0],
    ['amber', 1074, 551, 1494, 996, 96, 101, 2],
  ],
  seamstress: expressions('seamstress', [0, 512, 1024], 0, 512, 512),
  pursefaces: expressions('penny', [0, 512, 1024], 0, 512, 512),
  specsfaces: expressions('specs', [0, 512, 1024], 0, 512, 512),
  ironfaces: expressions('iron', [0, 512, 1024], 0, 512, 512),
  springtime: [
    ['heartkey', 63, 22, 496, 485, 135, 144, 0],
    ['daylight', 578, 2, 958, 488, 255, 327, 3],
    ['flywheel', 1040, 18, 1498, 476, 202, 202, 0],
    ['springlight', 15, 512, 496, 1010, 278, 287, 0],
    ['cover', 512, 553, 1024, 974, 228, 188, 0],
    ['striped', 1043, 492, 1516, 1012, 245, 269, 0],
  ],
  courtdress: [
    ['drape', 11, 14, 501, 506, 396, 398, 0],
    ['drawerfront', 518, 132, 1015, 410, 558, 312, 0],
    ['chandelier', 1135, 0, 1410, 508, 88, 164, -121],
    ['silk', 98, 551, 415, 980, 74, 100, 0],
    ['coins', 513, 595, 1002, 958, 110, 82, 17],
    ['slipper', 1053, 567, 1510, 968, 45, 40, 0],
  ],
  seamstresskit: [
    ['frock', 2, 16, 509, 515, 170, 168, 0],
    ['coat_sleeve', 518, 81, 1015, 444, 94, 68, 0],
    ['button_boot', 1093, 80, 1492, 478, 52, 52, 0],
    ['relaxed', 8, 660, 501, 873, 54, 24, 0],
    ['finger', 528, 653, 1005, 874, 63, 29, 0],
    ['wave', 1035, 578, 1515, 903, 58, 39, 0],
  ],
  furnishings: [
    ['worktable', 13, 101, 500, 476, 275, 212, 1],
    ['oakdoor', 578, 3, 958, 489, 255, 327, 3],
    ['threadcase', 1096, 5, 1466, 506, 240, 325, 1],
    ['casement', 17, 517, 495, 1008, 278, 286, 0],
    ['readingchair', 549, 514, 964, 1007, 180, 214, 5],
    ['stationery', 1043, 551, 1517, 955, 145, 124, 0],
  ],
  pilferer: [0, 1, 2, 3, 4, 5].map((i) => {
    const x = (i % 3) * 512, y = i < 3 ? 0 : 512;
    return ['flutter_' + i, x, y, x + 512, y + 512, 190, 190, 0];
  }),
  darning: [
    ['rightsock:0', 133, 43, 514, 592, 112, 145, 2],
    ['rightsock:1', 762, 43, 1143, 592, 112, 145, 2],
    ['friend:pair:0', 16, 675, 591, 1223, 177, 160, 2],
    ['friend:pair:1', 645, 675, 1220, 1223, 177, 160, 2],
  ],
  drawerfriends: [
    ...friend('iron', 71, 13, 514, 490, 164, 514),
    ...friend('penny', 564, 21, 1007, 490, 141, 514),
    ...friend('lather', 1075, 1, 1505, 489, 151, 514),
  ],
  pantryfriends: [
    ...friend('dolly', 119, 2, 472, 499, 158, 510),
    ...friend('crumb', 559, 18, 940, 497, 132),
    ...friend('cosy', 1036, 14, 1495, 497, 152),
  ],
  atticfriends: [
    ...friend('tuppence', 154, 0, 413, 502, 173),
    ...friend('colette', 588, 7, 916, 496, 155),
    ...friend('wick', 1078, 1, 1410, 492, 162),
  ],
  harbourfriends: [
    ...friend('flurry', 70, 16, 452, 498, 148),
    ...friend('salt', 566, 11, 973, 501, 155),
    ...friend('cork', 1109, 5, 1501, 501, 164),
  ],
  gardenfriends: [
    ...friend('bulb', 108, 6, 474, 491, 139),
    ...friend('nod', 552, 39, 972, 491, 148),
    ...friend('specs', 1068, 6, 1493, 491, 173),
  ],
  bobbinheads: expressions('bobbin', [59, 552, 1045], 25, 418, 460, 514),
  thimbleheads: expressions('thimble', [33, 545, 1057], 12, 448, 460),
  zipheads: expressions('zip', [80, 573, 1065], 1, 368, 493, 517),
  patchheads: expressions('patch', [0, 512, 1024], 50, 512, 412),
  velvetmoods: expressions('baron', [2, 514, 1026], 9, 508, 482),
  baroneyes: expressions('brow', [2, 514, 1026], 9, 508, 482),
  bellow: [
    ['whiskers', 8, 196, 512, 371, 131, 45, 0],
    ['clenched', 561, 191, 985, 418, 72, 38, 0],
    ['fangs', 1081, 57, 1469, 491, 64, 72, 0],
    ['gasp', 172, 634, 358, 960, 23, 39, 0],
    ['laugh', 541, 594, 990, 982, 71, 61, 0],
    ['calling', 1081, 656, 1457, 909, 58, 39, 0],
  ],
  tubmoods: expressions('mangle', [13, 525, 1037], 12, 486, 487),
  steamlooks: expressions('kettle', [19, 531, 1043], 39, 476, 444),
  jestermoods: expressions('jack', [33, 538, 1044], 10, 442, 474, 515),
  mothlooks: expressions('mothking', [44, 524, 1004], 22, 478, 469),
  machinelooks: expressions('stitcher', [6, 518, 1030], 65, 502, 381),
  reprieve: [
    ['rest_baron', 54, 11, 593, 587, 258, 258, 0],
    ['rest_mangle', 669, 46, 1199, 581, 239, 237, 0],
    ['rest_kettle', 71, 613, 596, 1242, 265, 289, 0],
    ['rest_jack', 680, 611, 1183, 1235, 225, 267, 0],
  ],
  lament: [
    ['rest_mothking', 0, 124, 917, 799, 378, 248, 0],
    ['rest_stitcher', 932, 156, 1760, 759, 309, 198, 0],
  ],
  courttools: [
    ['tool_baron', 36, 154, 611, 348, 232, 76, 0],
    ['tool_mangle', 644, 135, 1219, 358, 212, 80, 0],
    ['tool_kettle', 18, 528, 612, 707, 214, 65, 0],
    ['tool_jack', 635, 525, 1235, 700, 205, 64, 0],
    ['tool_stitcher', 35, 854, 611, 1137, 211, 88, 0],
    ['tool_mothking', 634, 872, 1228, 1113, 252, 84, 0],
  ],
  courtwardrobe: [
    ['toque', 23, 65, 498, 455, 151, 109, 0],
    ['bail', 524, 87, 991, 438, 235, 158, 0],
    ['wringer', 1015, 54, 1526, 462, 256, 148, 0],
    ['winder', 44, 548, 410, 974, 85, 94, 0],
    ['mantle', 468, 530, 1044, 985, 184, 141, 0],
    ['treadle', 1071, 522, 1472, 984, 96, 94, 0],
  ],
  finery: [
    ['bicorne', 1, 53, 426, 355, 230, 116, 0],
    ['capsicum', 449, 10, 808, 409, 156, 172, 0],
    ['diver', 835, 6, 1242, 413, 235, 203, 0],
    ['peony', 3, 461, 409, 796, 66, 56, 0],
    ['nightcap', 409, 439, 831, 802, 174, 128, 0],
    ['topper', 835, 430, 1250, 794, 164, 107, 0],
    ['fez', 1, 842, 411, 1246, 65, 57, 0],
    ['helm', 453, 835, 794, 1246, 153, 132, 0],
    ['goggles', 816, 930, 1254, 1169, 126, 63, 0],
  ],
  distance: [
    ['below_globe', 2, 2, 415, 414, 0, 0, 0],
    ['below_spice', 420, 2, 833, 414, 0, 0, 0],
    ['below_reef', 838, 2, 1252, 414, 0, 0, 0],
    ['below_jungle', 2, 420, 415, 832, 0, 0, 0],
    ['below_moon', 420, 420, 833, 832, 0, 0, 0],
    ['below_jar', 838, 420, 1252, 832, 0, 0, 0],
    ['below_quilt', 2, 838, 415, 1252, 0, 0, 0],
    ['atlas_cloth', 420, 838, 833, 1252, 0, 0, 0],
    ['curtain', 838, 838, 1252, 1252, 0, 0, 0],
  ],
  curiosities: [
    ['icicles', 42, 6, 392, 416, 143, 166, 20],
    ['jar', 471, 1, 789, 411, 130, 156, 15],
    ['cactus', 865, 0, 1218, 410, 145, 176, 15],
    ['coral', 3, 423, 418, 824, 152, 152, 13],
    ['castle', 427, 412, 829, 816, 159, 170, 18],
    ['pot', 831, 411, 1254, 822, 171, 179, 12],
    ['cloud', 0, 828, 426, 1247, 170, 171, 14],
    ['papertree', 478, 817, 757, 1250, 122, 188, 14],
    ['footlight', 846, 824, 1220, 1251, 104, 110, 6],
  ],
  portals: [
    ['gate_globe', 9, 1, 415, 405, 202, 212, 14],
    ['gate_spice', 428, 0, 820, 405, 201, 216, 14],
    ['gate_reef', 842, 0, 1244, 403, 201, 211, 14],
    ['gate_jungle', 19, 405, 413, 815, 203, 217, 15],
    ['gate_moon', 419, 406, 830, 816, 205, 214, 15],
    ['gate_sill', 840, 403, 1239, 815, 204, 218, 16],
    ['gate_theatre', 3, 815, 415, 1249, 209, 225, 15],
    ['gate_outside', 423, 817, 830, 1249, 201, 219, 15],
    ['gate_jar', 837, 815, 1239, 1247, 194, 214, 14],
  ],
  market: [
    ['pressiron', 1, 38, 410, 380, 186, 146, 3],
    ['clasp', 421, 4, 820, 384, 123, 117, 1],
    ['bonnet', 830, 55, 1254, 351, 110, 78, 0],
    ['binding', 53, 409, 361, 853, 103, 147, 1],
    ['stamp', 424, 407, 829, 832, 196, 201, 12],
    ['icicle', 934, 397, 1158, 840, 97, 190, 0],
    ['plinth', 0, 944, 413, 1158, 103, 52, 22],
    ['plunger', 419, 930, 820, 1191, 100, 60, 17],
    ['satchel', 823, 846, 1254, 1235, 86, 78, 16],
  ],
  patches: [
    ['patch_drawer', 1, 1, 416, 416, 160, 160, 22],
    ['patch_laundry', 419, 1, 834, 416, 160, 160, 22],
    ['patch_pantry', 837, 1, 1252, 416, 160, 160, 22],
    ['patch_attic', 1, 419, 416, 834, 160, 160, 22],
    ['patch_machine', 419, 419, 834, 834, 160, 160, 22],
    ['patch_floor', 837, 419, 1252, 834, 160, 160, 22],
    ['patch_musicbox', 1, 837, 416, 1252, 160, 160, 22],
    ['patch_sill', 419, 837, 834, 1252, 160, 160, 22],
    ['patch_shears', 837, 837, 1252, 1252, 160, 160, 22],
  ],
  beneath: [
    ['below_drawer', 2, 2, 415, 415, 0, 0, 0],
    ['below_laundry', 420, 2, 833, 415, 0, 0, 0],
    ['below_pantry', 838, 2, 1252, 415, 0, 0, 0],
    ['below_attic', 2, 420, 415, 833, 0, 0, 0],
    ['below_machine', 420, 420, 833, 833, 0, 0, 0],
    ['below_floor', 838, 420, 1252, 833, 0, 0, 0],
    ['below_musicbox', 2, 838, 415, 1252, 0, 0, 0],
    ['below_sill', 420, 838, 833, 1252, 0, 0, 0],
    ['below_box', 838, 838, 1252, 1252, 0, 0, 0],
  ],
  dials: [
    ['ring_stitcher', 19, 8, 607, 602, 1440, 1440, 0],
    ['ring_mothking', 643, 8, 1238, 599, 1440, 1440, 0],
    ['ring_prima', 16, 616, 609, 1216, 1440, 1440, 0],
    ['ring_vane', 641, 615, 1239, 1213, 1440, 1440, 0],
  ],
  courts: [
    ['ring_baron', 24, 26, 599, 605, 1440, 1440, 0],
    ['ring_mangle', 646, 15, 1230, 605, 1440, 1440, 0],
    ['ring_kettle', 19, 626, 605, 1222, 1440, 1440, 0],
    ['ring_jack', 645, 627, 1229, 1219, 1440, 1440, 0],
  ],
  keepsakes: [
    ['booth', 40, 5, 362, 417, 175, 224, 20],
    ['cases', 426, 13, 813, 414, 168, 166, 28],
    ['rocker', 844, 14, 1239, 410, 179, 177, 19],
    ['parcels', 35, 427, 385, 818, 143, 150, 26],
    ['biscuits', 429, 425, 769, 815, 154, 164, 22],
    ['teapot', 835, 426, 1244, 801, 179, 166, 18],
    ['gauge', 26, 827, 391, 1229, 155, 163, 20],
    ['oilcan', 441, 835, 813, 1227, 141, 157, 18],
    ['pail', 849, 844, 1234, 1229, 154, 155, 24],
  ],
  regalia: [
    ['toybox', 34, 99, 389, 355, 181, 113, 0],
    ['motley', 416, 72, 824, 356, 256, 135, 0],
    ['ruff', 845, 101, 1231, 343, 223, 111, 0],
    ['ermine', 55, 399, 413, 802, 223, 285, 0],
    ['crown', 461, 457, 796, 735, 94, 75, 0],
    ['chignon', 846, 424, 1224, 761, 129, 97, 0],
    ['plumes', 7, 816, 388, 1191, 153, 152, 0],
    ['cockerel', 406, 878, 822, 1141, 108, 70, 0],
    ['medallion', 863, 824, 1218, 1180, 102, 102, 0],
  ],
  souvenirs: [
    ['beetle', 25, 83, 405, 329, 77, 59, 0],
    ['blade', 433, 155, 833, 265, 91, 23, 0],
    ['glint', 868, 10, 1247, 387, 96, 96, 0],
    ['purple', 25, 464, 397, 741, 74, 56, 0],
    ['tutu', 414, 421, 846, 787, 88, 62, 0],
    ['cap', 860, 398, 1241, 794, 65, 59, 0],
    ['feathers', 12, 866, 410, 1173, 53, 34, 0],
    ['ice', 445, 805, 815, 1206, 104, 104, 0],
    ['form', 910, 804, 1188, 1222, 60, 87, 0],
  ],
  toys: [
    ['kernel', 68, 58, 353, 396, 54, 62, 0],
    ['watch', 416, 9, 819, 415, 83, 83, 0],
    ['tinmouse', 826, 130, 1242, 347, 103, 54, 0],
    ['bee_fur', 17, 489, 402, 779, 76, 52, 0],
    ['duckling', 416, 433, 783, 795, 106, 98, 0],
    ['saloon', 787, 507, 1247, 751, 121, 62, 0],
    ['wheel', 14, 821, 404, 1225, 34, 34, 0],
    ['windup', 412, 853, 816, 1199, 40, 36, 0],
    ['sugarcube', 849, 839, 1221, 1207, 28, 28, 0],
  ],
  foes: [
    ['dust', 22, 43, 414, 410, 86, 82, 0],
    ['tuft', 505, 18, 719, 411, 26, 65, 0],
    ['mothwing', 856, 46, 1229, 403, 63, 81, 0],
    ['shell', 9, 507, 412, 754, 74, 46, 0],
    ['jaw', 428, 628, 807, 703, 53, 15, 0],
    ['coat', 821, 439, 1242, 787, 46, 46, 0],
    ['shako', 23, 807, 367, 1218, 46, 50, 0],
    ['socktoe', 398, 918, 807, 1138, 82, 49, 0],
    ['popgun', 816, 894, 1240, 1162, 71, 25, 0],
  ],
  gates: [
    ['gate_drawer', 58, 15, 392, 393, 196, 215, 16],
    ['gate_laundry', 462, 4, 782, 394, 196, 221, 16],
    ['gate_pantry', 860, 7, 1182, 392, 196, 218, 16],
    ['gate_attic', 55, 413, 397, 787, 199, 220, 16],
    ['gate_quilt', 449, 423, 791, 787, 201, 215, 16],
    ['gate_box', 849, 408, 1189, 788, 196, 216, 16],
    ['gate_machine', 45, 803, 399, 1207, 197, 221, 16],
    ['gate_floor', 454, 800, 781, 1206, 196, 220, 16],
    ['gate_musicbox', 834, 789, 1198, 1203, 196, 220, 16],
  ],
  costume: [
    ['silk_0', 75, 35, 374, 409, 76, 82, 0],
    ['silk_1', 476, 35, 773, 409, 76, 82, 0],
    ['silk_2', 877, 35, 1175, 409, 76, 82, 0],
    ['silk_3', 75, 438, 375, 813, 76, 82, 0],
    ['buckle', 435, 435, 809, 818, 56, 70, 0],
    ['grip', 865, 470, 1191, 771, 28, 26, 0],
    ['palm', 43, 876, 384, 1188, 31, 28, 0],
    ['cravat', 436, 913, 803, 1187, 31, 24, 0],
    ['button_eye', 868, 866, 1186, 1193, 23, 25, 0],
  ],
  tailoring: [
    ['helmet', 21, 14, 406, 406, 76, 80, 0],
    ['helmet_back', 436, 14, 817, 405, 76, 80, 0],
    ['slider', 854, 29, 1218, 394, 68, 70, 0],
    ['slider_back', 39, 438, 388, 813, 68, 70, 0],
    ['pull_tab', 523, 430, 730, 817, 24, 45, 0],
    ['calico', 851, 438, 1219, 811, 70, 70, 0],
    ['braids', 9, 897, 412, 1187, 75, 52, 0],
    ['ponytail', 436, 841, 821, 1242, 37, 41, 0],
    ['boot', 843, 875, 1243, 1212, 32, 26, 0],
  ],
  tokens: [
    ['token_heart', 34, 49, 411, 397, 60, 60, 0],
    ['token_boot', 434, 23, 814, 403, 60, 60, 0],
    ['token_needle', 846, 24, 1238, 399, 60, 60, 0],
    ['token_button', 29, 435, 406, 815, 60, 60, 0],
    ['token_wax', 429, 435, 814, 808, 60, 60, 0],
    ['token_oil', 851, 431, 1232, 808, 60, 60, 0],
    ['token_fight', 27, 849, 401, 1227, 60, 60, 0],
    ['token_cut', 430, 832, 810, 1231, 60, 60, 0],
    ['token_run', 832, 864, 1240, 1219, 60, 60, 0],
  ],
  keepers: [
    ['velvet', 50, 142, 599, 552, 248, 211, 97],
    ['enamel', 638, 121, 1226, 531, 267, 183, 79],
    ['washtub', 37, 704, 609, 1153, 248, 203, 99],
    ['copper', 650, 710, 1226, 1158, 248, 200, 108],
  ],
  tailor: [
    ['profile', 39, 0, 582, 594, 240, 263, 0],
    ['depart', 649, 0, 1208, 597, 240, 256, 0],
    ['returning', 39, 594, 575, 1236, 240, 288, 0],
    ['valise', 615, 657, 1241, 1177, 150, 125, 0],
  ],
  cast: [
    ['portrait_bobbin', 13, 12, 618, 614, 248, 247, 0],
    ['portrait_thimble', 661, 43, 1239, 611, 248, 247, 0],
    ['portrait_zip', 18, 624, 599, 1251, 248, 247, 0],
    ['portrait_patch', 610, 645, 1250, 1251, 248, 247, 0],
  ],
  travel: [
    ['pin', 128, 9, 289, 414, 79, 185, 3],
    ['bead', 431, 69, 810, 375, 135, 116, 28],
    ['nail', 944, 7, 1141, 412, 72, 154, 4],
    ['bollard', 75, 423, 329, 830, 120, 202, 18],
    ['candle', 443, 416, 796, 822, 123, 148, 20],
    ['snuffed', 865, 499, 1216, 822, 123, 149, 20],
    ['soapraft', 9, 888, 406, 1214, 207, 165, 94],
    ['basin', 410, 900, 830, 1189, 222, 164, 92],
    ['petal', 831, 862, 1249, 1214, 199, 157, 81],
  ],
  villagers: [
    ['home_penny', 1, 0, 414, 408, 185, 190, 19],
    ['home_iron', 422, 0, 828, 417, 190, 195, 19],
    ['home_tuppence', 890, 0, 1196, 422, 143, 203, 14],
    ['home_lather', 2, 418, 409, 790, 179, 176, 16],
    ['home_dolly', 412, 417, 834, 793, 185, 164, 24],
    ['home_crumb', 835, 431, 1254, 790, 185, 161, 14],
    ['home_cosy', 44, 791, 376, 1248, 142, 196, 17],
    ['home_colette', 438, 796, 810, 1249, 167, 202, 20],
    ['home_wick', 881, 791, 1201, 1246, 147, 205, 18],
  ],
  cove: [
    ['home_flurry', 9, 0, 401, 412, 171, 186, 15],
    ['home_salt', 427, 0, 820, 410, 164, 180, 13],
    ['home_cork', 827, 100, 1254, 385, 198, 143, 18],
    ['home_bulb', 10, 413, 394, 811, 167, 175, 13],
    ['home_nod', 414, 411, 824, 814, 181, 179, 18],
    ['boat', 827, 423, 1254, 779, 186, 155, 22],
    ['trunk', 0, 852, 408, 1213, 183, 157, 25],
    ['voyage', 430, 823, 813, 1233, 183, 192, 24],
    ['truck', 828, 904, 1250, 1184, 204, 144, 89],
  ],
  rugs: [
    ['oak', 0, 0, 625, 605, 1, 1, 0],
    ['tulip', 629, 0, 1254, 604, 1, 1, 0],
    ['crochet', 0, 607, 622, 1224, 1, 1, 0],
    ['moon', 627, 606, 1254, 1225, 1, 1, 0],
  ],
  winter: [
    ['fir', 22, 4, 397, 412, 170, 199, 16],
    ['snowball', 460, 47, 780, 374, 132, 139, 24],
    ['chimney', 888, 7, 1200, 412, 152, 205, 27],
    ['frostpot', 42, 419, 372, 822, 143, 178, 16],
    ['matchbox', 425, 460, 815, 768, 173, 147, 35],
    ['mushroom', 843, 431, 1212, 805, 128, 148, 28],
    ['wool', 28, 825, 392, 1247, 159, 190, 29],
    ['post', 472, 814, 743, 1245, 136, 209, 22],
    ['saucepan', 826, 868, 1254, 1180, 187, 141, 29],
  ],
  mechanics: [
    ['gear', 32, 6, 412, 417, 154, 166, 32],
    ['oildrum', 499, 10, 750, 411, 116, 187, 20],
    ['piston', 865, 0, 1179, 412, 159, 208, 23],
    ['bobbin', 50, 440, 412, 809, 157, 160, 31],
    ['spring', 481, 419, 764, 812, 117, 163, 23],
    ['sewing', 826, 426, 1248, 812, 204, 200, 29],
    ['chime', 29, 823, 392, 1244, 149, 183, 25],
    ['key', 450, 820, 809, 1245, 134, 160, 19],
    ['jewelbox', 813, 844, 1239, 1236, 161, 157, 35],
  ],
  attic: [
    ['gable', 15, 0, 415, 415, 169, 182, 27],
    ['cottage', 428, 0, 826, 416, 164, 185, 27],
    ['tower', 944, 0, 1132, 422, 135, 228, 19],
    ['tree', 39, 418, 375, 832, 160, 200, 16],
    ['book', 412, 435, 825, 808, 174, 162, 35],
    ['trunkcase', 838, 427, 1246, 795, 176, 160, 33],
    ['blocks', 6, 842, 394, 1245, 146, 157, 27],
    ['drum', 432, 846, 796, 1234, 144, 156, 25],
    ['engine', 811, 832, 1254, 1245, 202, 193, 40],
  ],
  washday: [
    ['basket', 18, 6, 421, 411, 159, 173, 32],
    ['towels', 423, 19, 831, 398, 155, 158, 30],
    ['bigpeg', 934, 0, 1185, 413, 96, 191, 17],
    ['soap', 18, 441, 419, 800, 154, 128, 34],
    ['tin', 487, 414, 765, 818, 122, 175, 20],
    ['jamjar', 841, 418, 1246, 816, 151, 163, 25],
    ['cheese', 30, 877, 398, 1229, 163, 142, 38],
    ['cup', 425, 867, 833, 1219, 165, 146, 34],
    ['bottle', 940, 821, 1207, 1249, 123, 202, 18],
  ],
  workshop: [
    ['lamp', 73, 0, 362, 421, 127, 186, 14],
    ['unlit', 490, 0, 780, 421, 127, 186, 14],
    ['lever', 862, 24, 1227, 412, 112, 123, 14],
    ['chest', 22, 474, 407, 792, 139, 115, 23],
    ['opened', 435, 423, 809, 798, 139, 141, 23],
    ['locked', 855, 474, 1248, 792, 143, 117, 23],
    ['door', 0, 800, 417, 1246, 198, 221, 17],
    ['sewn', 419, 800, 834, 1246, 198, 221, 17],
    ['snagpin', 888, 799, 1206, 1254, 103, 157, 0],
  ],
  drawer: [
    ['teal', 60, 0, 398, 418, 158, 194, 26],
    ['cushion', 425, 0, 824, 416, 158, 170, 28],
    ['stack', 862, 0, 1216, 420, 124, 174, 24],
    ['red', 69, 421, 394, 833, 158, 194, 26],
    ['thimble', 437, 420, 804, 828, 147, 180, 24],
    ['reel', 833, 421, 1229, 826, 170, 182, 30],
    ['lace', 0, 838, 418, 1245, 154, 163, 30],
    ['button', 425, 856, 824, 1236, 144, 125, 42],
    ['measure', 862, 832, 1193, 1254, 149, 179, 38],
  ],
};

type Painting = HTMLImageElement | ImageBitmap | HTMLCanvasElement;
interface Illustration {
  img: Painting;
  piece: Piece;
  width: number;
  height: number;
  top: number;
}
const artwork = new Map<string, Illustration>();
const threads = new Map<string, HTMLCanvasElement>();

/** Bobbin's silk is his party colour. Swap only saturated red thread, including
 * its dark folds. Keep varnished wood, cheeks, shadows and highlights intact. */
function partyThread(source: Painting, color: string): HTMLCanvasElement {
  const found = threads.get(color);
  if (found) return found;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const c = canvas.getContext('2d')!;
  c.drawImage(source, 0, 0);
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  const d = pixels.data;
  const rgb = [1, 3, 5].map(x => parseInt(color.slice(x, x + 2), 16));
  const low = Math.min(...rgb), span = Math.max(...rgb) - low;
  const dye = rgb.map(v => .08 + (v - low) * .92 / span);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!;
    if (!d[i + 3] || r < 30 || r - Math.max(g, b) < 24) continue;
    const strength = Math.max(0, Math.min(1, ((b - g) / (r - g) + .23) * 7));
    const floor = Math.min(g, b);
    for (let k = 0; k < 3; k++) {
      const lit = floor + (r - floor) * dye[k]!;
      d[i + k] = d[i + k]! * (1 - strength) + lit * strength;
    }
  }
  c.putImageData(pixels, 0, 0);
  threads.set(color, canvas);
  return canvas;
}

/** Only dye the wound silk. Keep the wood and brass rims intact. */
export function storySpool(c: Ctx, color: string): void {
  const art = artwork.get('silk');
  if (!art) return;
  const [, x, y, r, b] = art.piece;
  const key = 'spool' + color;
  if (!threads.has(key)) {
    const temp = document.createElement('canvas');
    temp.width = r - x;
    temp.height = b - y;
    const g = temp.getContext('2d')!;
    g.drawImage(art.img, -x, -y);
    if (color && color !== '#dc3631' && color !== '#d8432f') {
      g.save();
      // The wrapping lies between two elliptical rims.
      g.beginPath();
      g.moveTo(35, 73); g.bezierCurveTo(40, 151, 278, 151, 284, 73);
      g.lineTo(286, 317); g.bezierCurveTo(278, 382, 30, 382, 34, 313);
      g.closePath();
      g.clip();
      g.globalCompositeOperation = 'color';
      g.fillStyle = color;
      g.fillRect(0, 0, temp.width, temp.height);
      if (color === '#ccdfec') {
        g.globalCompositeOperation = 'screen';
        g.fillStyle = '#96afbb';
        g.fillRect(0, 0, temp.width, temp.height);
      }
      g.restore();
    }
    threads.set(key, temp);
  }
  c.drawImage(threads.get(key)!, -37, -50, 74, 100);
}

export function expression(c: Ctx, hero: string, pose: number, color: string): boolean {
  const art = artwork.get(hero + '_head_' + pose);
  if (!art) return false;
  const img = hero === 'bobbin' && color !== '#d8432f' ? partyThread(art.img, color) : art.img;
  const [, x, y, r, b] = art.piece;
  const w = hero === 'patch' ? 104 : hero === 'zip' ? 72 : hero === 'thimble' ? 79 : 75;
  // The Zip cel includes the pull above the crown. Sit every chin on the scarf.
  const h = w * (b - y) / (r - x);
  c.drawImage(img, x, y, r - x, b - y, -w / 2, 42 - h, w, h);
  return true;
}
export const hasDepth = (theme: string) => artwork.has('below_' + theme);
export const hasFlutter = () => artwork.has('flutter_0');
const scenery = new Map<string, HTMLImageElement>();
export { plates };
export type Plate = typeof plates[number];
/** Original concept paintings retained in the development contact sheet. */
export const CALL_PICTURES: Record<string, Plate> = { wake1: 'keyhole', wake2: 'goldpath', wake_home: 'dearie' };
export const hasBackdrop = (name: typeof plates[number]) => scenery.has(name);

/** A finished illustration, including its own lighting, in its original proportions. */
export function picture(c: Ctx, name: Plate, x: number, y: number, width: number): boolean {
  const img = scenery.get(name);
  if (!img) return false;
  const height = width * img.naturalHeight / img.naturalWidth;
  c.drawImage(img, x - width / 2, y - height / 2, width, height);
  return true;
}

const dyed = new Map<string, HTMLCanvasElement>();
/** A single component of a larger drawing, such as a machine housing or a costume. */
export function detail(c: Ctx, name: string, x: number, y: number, width: number, height: number, tint?: string | null): boolean {
  const piece = artwork.get(name);
  if (!piece) return false;
  const [, l, t, r, b] = piece.piece;
  if (!tint) c.drawImage(piece.img, l, t, r - l, b - t, x, y, width, height);
  else {
    // Dye the blade in isolation so a parry never flashes the wielder's face.
    let blade = dyed.get(name + tint);
    if (!blade) {
      blade = document.createElement('canvas');
      blade.width = r - l;
      blade.height = b - t;
      const d = blade.getContext('2d')!;
      d.drawImage(piece.img, -l, -t);
      d.globalCompositeOperation = 'source-atop';
      const dip = d.createLinearGradient(0, 0, r - l, 0);
      dip.addColorStop(.15, '#0000');
      dip.addColorStop(.47, tint);
      dip.addColorStop(1, tint);
      d.globalAlpha = .8;
      d.fillStyle = dip;
      d.fillRect(0, 0, r - l, b - t);
      dyed.set(name + tint, blade);
    }
    c.drawImage(blade, x, y, width, height);
  }
  return true;
}

/** Leave slight overscan for the drift of the camera. The other sheets still move independently. */
export function backdrop(c: Ctx, name: typeof plates[number], shade?: string): boolean {
  const img = scenery.get(name);
  if (!img) return false;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, -56, -32, 1712, 963);
  if (shade) {
    c.fillStyle = shade;
    c.fillRect(-56, -32, 1712, 963);
  }
  c.restore();
  return true;
}

// Browsers can evict the pixels of an HTML image after decode(). Keep just the
// shared enemy, hazard and moving platform sheets ready for a mid-fight entrance.
// Keeping these five sheets costs 30 MiB. Let the browser evict the rest.
const keepReady = new Set(['foes', 'toys', 'souvenirs', 'travel', 'market']);

/** The original ink drawings double as stand-ins should a texture fail to load. */
export async function loadPaint(progress?: (fraction: number) => void, storyboards = false): Promise<void> {
  const files = [...Object.keys(sheets), ...(storyboards ? plates : inGame)];
  let done = 0;
  await Promise.all(files.map(async (sheet) => {
    const img = new Image();
    img.src = assetUrl(`art/${sheet}.webp`);
    try {
      await img.decode();
      const pieces = sheets[sheet];
      if (!pieces) return void scenery.set(sheet, img);
      const source = keepReady.has(sheet) && typeof createImageBitmap === 'function'
        ? await createImageBitmap(img).catch(() => img)
        : img;
      for (const piece of pieces) {
        const [key, l, t, r, b, w, h, base] = piece;
        const scale = Math.min(w / (r - l), h / (b - t));
        const height = (b - t) * scale;
        artwork.set(key, { img: source, piece, width: (r - l) * scale, height, top: height - base });
      }
    } catch {
      console.warn(`Could not load the painted scenery in ${sheet}.`);
    } finally {
      progress?.(++done / files.length);
    }
  }));
}

/** Printed on a floor tile, in the same perspective as the ground, once per tile. */
export function rug(c: Ctx, name: string, x: number, y: number, radius: number): void {
  const item = artwork.get(name);
  if (!item) return;
  const { img, piece: [, l, t, r, b] } = item;
  c.save();
  c.translate(x, y);
  c.rotate(-Math.PI / 4);
  const shade = c.createRadialGradient(0, 10, radius * 0.77, 0, 10, radius + 18);
  shade.addColorStop(0, '#100815a0');
  shade.addColorStop(0.8, '#19071567');
  shade.addColorStop(1, '#19071500');
  c.fillStyle = shade;
  c.fillRect(-radius - 18, -radius - 8, radius * 2 + 36, radius * 2 + 36);
  c.drawImage(img, l, t, r - l, b - t, -radius, -radius, radius * 2, radius * 2);
  c.restore();
}

/** Let a player recognise their destination from either side of the journey. */
export function exitArt(e: { art?: string; to: string }): string {
  if (e.art && !['return', 'theatre', 'frontdoor'].includes(e.art)) return e.art;
  const name = 'gate_' + placeAt(e.to);
  return artwork.has(name) ? name : e.art ?? 'exit';
}

function pieceName(kind: string, i: number): string {
  if (kind.startsWith('friend:')) return kind + (i ? ':1' : ':0');
  switch (kind) {
    case 'rightsock': return 'rightsock:' + (i === 1 || i === 2 ? 1 : 0);
    case 'spool': return i % 2 ? 'red' : 'teal';
    case 'house': return i % 2 ? 'gable' : 'cottage';
    case 'linen': return i % 2 ? 'towels' : 'lace';
    case 'chest': return i === 1 ? 'opened' : i === 2 ? 'locked' : 'chest';
    case 'return': case 'exit': return i ? 'door' : 'sewn';
    case 'trunk': return i ? 'voyage' : 'trunk';
    case 'wick': return i ? 'candle' : 'snuffed';
    default: return kind;
  }
}

/** Light and particles animate on the stage. Keep only one texture for each static drawing. */
export function paintKey(kind: string, i: number): string {
  const key = pieceName(kind, i);
  if (kind.startsWith('gate_')) return `paint:${key}:${i ? 'lit' : 'locked'}`;
  return artwork.has(key) && kind !== 'lever' && !kind.startsWith('home_') ? `paint:${key}` : `${kind}:${i}`;
}

/** Silhouette above the ground contact, in the same units as paint(). */
const fallback = { width: 120, top: 164 };
export function propExtent(kind: string, i: number) {
  return artwork.get(pieceName(kind, i)) ?? fallback;
}

export function paint(c: Ctx, kind: string, i: number): boolean {
  const sprite = artwork.get(pieceName(kind, i));
  if (!sprite) return false;
  const { img, width: dw, height: dh, piece: [, l, t, r, b, , , base] } = sprite;
  c.save();
  if (kind === 'lever' && i) c.scale(-1, 1);
  const home = kind.startsWith('home_');
  const gate = kind.startsWith('gate_');
  if ((home || gate) && !i) c.filter = 'saturate(.58) brightness(.76)';
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, l, t, r - l, b - t, -dw / 2, base - dh, dw, dh);
  if (gate && !i) {
    // The Machine stitches shut the actual opening. Leave its crest and colours visible.
    c.filter = 'none';
    const width = dw * .224;
    const top = base - dh * .536;
    c.fillStyle = '#190d1af2';
    c.beginPath();
    c.roundRect(-width, top, width * 2, -top + 5, [width, width, 0, 0]);
    c.fill();
    c.lineCap = 'round';
    for (const [weight, colour] of [[11, '#220c10'], [6, '#ca2418'], [2, '#ff9363']] as const) {
      c.beginPath();
      for (let j = 0; j < 3; j++) {
        const y = (top + 35) * (1 - j * .395);
        for (const side of [-1, 1]) {
          c.moveTo((width + 3) * side, y - 13);
          c.lineTo(-(width + 3) * side, y + 13);
        }
      }
      c.strokeStyle = colour;
      c.lineWidth = weight;
      c.stroke();
    }
  } else if (home) {
    c.filter = 'none';
    // The residents return with the colour. Until then the Machine's stitches bar their doors.
    const x = kind === 'home_cork' ? -24 : kind === 'home_iron' ? -11 : kind === 'home_penny' ? 10 : 0;
    if (!i) {
      c.lineCap = 'round';
      for (const [width, ink] of [[7, '#3f0e11'], [4, '#fa4429'], [1, '#ffce84']] as const) {
        c.beginPath();
        for (const y of [-29, -11]) for (const side of [-1, 1]) {
          c.moveTo(x + 20 * side, y - 6);
          c.lineTo(x - 20 * side, y + 8);
        }
        c.strokeStyle = ink;
        c.lineWidth = width;
        c.stroke();
      }
    } else {
      const glow = c.createRadialGradient(x, -8, 1, x, -8, 57);
      glow.addColorStop(0, '#ffef9d');
      glow.addColorStop(0.4, '#ffaf3270');
      glow.addColorStop(1, '#ff8e2600');
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = glow;
      c.fillRect(x - 60, -68, 120, 120);
    }
  }
  c.restore();
  return true;
}
