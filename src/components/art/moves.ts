/**
 * Gerakan latihan sebagai titik kunci. Yang ditulis hanya posisi pinggul, bahu, tangan, dan kaki;
 * siku dan lutut dihitung (dua ruas, panjang tetap), jadi proporsi tubuh tidak pernah berubah.
 * Kanvas 200 × 150, lantai di y = 130.
 */
export type P = [number, number];
export type Pose = {
  hip: P;
  chest: P;
  /** Kepala relatif terhadap bahu. */
  head: P;
  handN: P;
  handF: P;
  footN: P;
  footF: P;
  /** Arah ujung kaki relatif terhadap pergelangan. */
  toeN?: P;
  toeF?: P;
  /** Lengkung punggung: geser titik tengah badan. */
  spine?: P;
  /** Siku bebas, dipakai saat arah tekuknya berubah selama gerakan. */
  elbowN?: P;
};
export type Move = {
  poses: Pose[];
  /** Detik per perpindahan titik kunci. */
  tempo: number;
  /** +1 atau -1: arah tekuk siku dekat/jauh dan lutut dekat/jauh. */
  bend: [number, number, number, number];
  /** Tampak depan: jarak dua bahu dan dua pinggul. */
  front?: { shoulder: number; hip: number };
  prop?: "wall" | "back" | "bench" | "door" | "mat" | "ground";
  /** Tampak atas (tengkurap), diputar supaya muat mendatar. */
  top?: boolean;
};

const F: P = [10, 4];
const stand: Pose = {
  hip: [100, 70.4],
  chest: [101, 29.4],
  head: [2, -17],
  handN: [105, 67],
  handF: [97, 67],
  footN: [101, 126],
  footF: [97, 126],
};
const crawl: Pose = {
  hip: [84, 97],
  chest: [124, 90],
  head: [17, -4],
  handN: [125, 127],
  handF: [121, 127],
  footN: [58, 126],
  footF: [55, 126],
  toeN: [-10, 3],
  toeF: [-10, 3],
};
const lying: Pose = {
  hip: [106, 121],
  chest: [65, 121],
  head: [-17, -1],
  handN: [66, 85],
  handF: [62, 85],
  footN: [134, 97],
  footF: [131, 97],
  toeN: [3, -10],
  toeF: [3, -10],
};

export const MOVES: Record<string, Move> = {
  squat: {
    tempo: 1.5,
    bend: [1, 1, -1, -1],
    poses: [
      { ...stand, handN: [136, 38], handF: [133, 37], footN: [104, 126], footF: [99, 126] },
      {
        ...stand,
        hip: [79, 103],
        chest: [99, 67],
        head: [8, -15],
        handN: [136, 60],
        handF: [133, 59],
        footN: [104, 126],
        footF: [99, 126],
      },
    ],
  },
  "push-up": {
    tempo: 1.4,
    bend: [1, 1, -1, -1],
    prop: "bench",
    poses: [
      {
        hip: [73, 88],
        chest: [104, 61],
        head: [15, -9],
        handN: [134, 82],
        handF: [131, 82],
        footN: [32, 125],
        footF: [29, 125],
        toeN: [5, 5],
        toeF: [5, 5],
      },
      {
        hip: [79, 97],
        chest: [115, 77],
        head: [16, -7],
        handN: [134, 82],
        handF: [131, 82],
        footN: [32, 125],
        footF: [29, 125],
        toeN: [5, 5],
        toeF: [5, 5],
      },
    ],
  },
  "glute-bridge": {
    tempo: 1.4,
    bend: [1, 1, -1, -1],
    prop: "mat",
    poses: [
      {
        ...lying,
        handN: [100, 126],
        handF: [97, 126],
        footN: [139, 125],
        footF: [135, 125],
        toeN: F,
        toeF: F,
      },
      {
        ...lying,
        hip: [102, 100],
        chest: [66, 120],
        handN: [101, 126],
        handF: [98, 126],
        footN: [131, 125],
        footF: [127, 125],
        toeN: F,
        toeF: F,
      },
    ],
  },
  "calf-raise": {
    tempo: 1.2,
    bend: [1, 1, -1, -1],
    prop: "wall",
    poses: [
      { ...stand, handN: [131, 50], handF: [129, 47] },
      {
        ...stand,
        hip: [102, 62],
        chest: [103, 21],
        handN: [131, 42],
        handF: [129, 39],
        footN: [103, 116],
        footF: [99, 116],
        toeN: [7, 13],
        toeF: [7, 13],
      },
    ],
  },
  "dead-bug": {
    tempo: 1.3,
    bend: [1, 1, 1, 1],
    prop: "mat",
    poses: [
      lying,
      { ...lying, footN: [160, 118], handF: [30, 108] },
      lying,
      { ...lying, footF: [158, 118], handN: [32, 107] },
    ],
  },
  "reverse-lunge": {
    tempo: 1.5,
    bend: [1, 1, -1, -1],
    poses: [
      stand,
      {
        ...stand,
        hip: [90, 98],
        chest: [91, 57],
        handN: [97, 92],
        handF: [86, 92],
        footN: [116, 126],
        footF: [64, 117],
        toeF: [5, 11],
      },
    ],
  },
  "prone-ytw": {
    tempo: 1.3,
    bend: [1, -1, 1, 1],
    front: { shoulder: 11, hip: 6 },
    prop: "mat",
    top: true,
    poses: [
      {
        hip: [100, 86],
        chest: [100, 47],
        head: [0, -16],
        handN: [132, 18],
        handF: [68, 18],
        footN: [107, 142],
        footF: [93, 142],
      },
      {
        hip: [100, 86],
        chest: [100, 47],
        head: [0, -16],
        handN: [147, 46],
        handF: [53, 46],
        footN: [107, 142],
        footF: [93, 142],
      },
      {
        hip: [100, 86],
        chest: [100, 47],
        head: [0, -16],
        handN: [127, 41],
        handF: [73, 41],
        footN: [107, 142],
        footF: [93, 142],
      },
    ],
  },
  "bird-dog": {
    tempo: 1.5,
    bend: [1, 1, -1, -1],
    prop: "mat",
    poses: [
      crawl,
      { ...crawl, handN: [159, 80], footF: [31, 90] },
      crawl,
      { ...crawl, handF: [158, 80], footN: [31, 90] },
    ],
  },
  "side-plank": {
    tempo: 1.8,
    bend: [1, 1, 1, 1],
    prop: "mat",
    poses: [
      {
        hip: [103, 119],
        chest: [66, 105],
        head: [-14, -10],
        handN: [90, 100],
        handF: [84, 127],
        footN: [157, 125],
        footF: [156, 127],
        toeN: [5, 5],
        toeF: [5, 3],
      },
      {
        hip: [104, 111],
        chest: [65, 99],
        head: [-15, -7],
        handN: [69, 63],
        handF: [83, 127],
        footN: [157, 124],
        footF: [156, 127],
        toeN: [5, 5],
        toeF: [5, 3],
      },
    ],
  },
  "wall-angel": {
    tempo: 1.6,
    bend: [1, -1, 1, 1],
    front: { shoulder: 12, hip: 6 },
    prop: "back",
    poses: [
      {
        ...stand,
        chest: [100, 31],
        head: [0, -17],
        handN: [130, 28],
        handF: [70, 28],
        footN: [109, 126],
        footF: [91, 126],
      },
      {
        ...stand,
        chest: [100, 31],
        head: [0, -17],
        handN: [122, -1],
        handF: [78, -1],
        footN: [109, 126],
        footF: [91, 126],
      },
    ],
  },
  "cat-cow": {
    tempo: 1.9,
    bend: [1, 1, -1, -1],
    prop: "mat",
    poses: [
      { ...crawl, spine: [0, 9], head: [15, -10] },
      { ...crawl, spine: [0, -17], head: [13, 10] },
    ],
  },
  "thoracic-rotation": {
    tempo: 1.7,
    bend: [1, 1, -1, -1],
    prop: "mat",
    poses: [
      { ...crawl, handN: [137, 87], elbowN: [122, 109], head: [16, 2] },
      { ...crawl, handN: [135, 82], elbowN: [121, 71], head: [15, -7] },
    ],
  },
  "hip-flexor": {
    tempo: 1.9,
    bend: [1, 1, -1, -1],
    prop: "mat",
    poses: [
      {
        ...stand,
        hip: [86, 97],
        chest: [86, 56],
        head: [2, -17],
        handN: [106, 84],
        handF: [103, 84],
        footN: [118, 126],
        footF: [57, 124],
        toeF: [-9, 4],
      },
      {
        ...stand,
        hip: [99, 101],
        chest: [97, 60],
        head: [1, -17],
        handN: [119, 86],
        handF: [116, 86],
        footN: [118, 126],
        footF: [59, 124],
        toeF: [-9, 4],
      },
    ],
  },
  hamstring: {
    tempo: 2,
    bend: [1, 1, -1, -1],
    poses: [
      {
        ...stand,
        hip: [88, 73],
        chest: [91, 32],
        handN: [99, 67],
        handF: [95, 67],
        footN: [114, 121],
        footF: [84, 126],
        toeN: [7, -8],
      },
      {
        ...stand,
        hip: [82, 75],
        chest: [114, 50],
        head: [16, -7],
        handN: [118, 85],
        handF: [114, 84],
        footN: [114, 121],
        footF: [84, 126],
        toeN: [7, -8],
      },
    ],
  },
  "chest-opener": {
    tempo: 1.9,
    bend: [-1, 1, -1, -1],
    prop: "door",
    poses: [
      {
        ...stand,
        hip: [92, 72],
        chest: [92, 31],
        handN: [72, 20],
        handF: [96, 67],
        footN: [103, 126],
        footF: [84, 126],
      },
      {
        ...stand,
        hip: [101, 73],
        chest: [105, 32],
        handN: [73, 20],
        handF: [110, 68],
        footN: [112, 126],
        footF: [84, 125],
      },
    ],
  },
  walk: {
    tempo: 0.42,
    bend: [1, 1, -1, -1],
    prop: "ground",
    poses: [
      {
        ...stand,
        hip: [100, 74],
        chest: [102, 33],
        handN: [84, 62],
        handF: [120, 60],
        footN: [122, 124],
        footF: [79, 122],
        toeN: [9, -2],
        toeF: [7, 7],
      },
      {
        ...stand,
        hip: [100, 71],
        chest: [102, 30],
        handN: [100, 66],
        handF: [104, 66],
        footN: [102, 126],
        footF: [91, 113],
        toeF: [6, 9],
      },
      {
        ...stand,
        hip: [100, 74],
        chest: [102, 33],
        handN: [120, 60],
        handF: [84, 62],
        footN: [79, 122],
        footF: [122, 124],
        toeN: [7, 7],
        toeF: [9, -2],
      },
      {
        ...stand,
        hip: [100, 71],
        chest: [102, 30],
        handN: [104, 66],
        handF: [100, 66],
        footN: [91, 113],
        footF: [102, 126],
        toeN: [6, 9],
      },
    ],
  },
  rest: {
    tempo: 2.4,
    bend: [1, -1, -1, 1],
    front: { shoulder: 12, hip: 7 },
    prop: "mat",
    poses: [
      {
        hip: [100, 116],
        chest: [100, 76],
        head: [0, -17],
        handN: [129, 112],
        handF: [71, 112],
        footN: [103, 127],
        footF: [97, 125],
      },
      {
        hip: [100, 116],
        chest: [100, 73],
        head: [0, -17],
        handN: [129, 111],
        handF: [71, 111],
        footN: [103, 127],
        footF: [97, 125],
      },
    ],
  },
};
