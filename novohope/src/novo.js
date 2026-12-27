import { asset } from './content.js';

// Artwork bounds in the supplied 4242 × 2368 reference, before scaling to the web delivery file.
// HEART+ is partly hidden in the seven-pack lineup. Its other source is 1672 × 941.
const rectangles = {
  eyes: [1574, 621, 495, 941],
  probio: [3548, 1052, 471, 914],
  calm: [1024, 994, 507, 969],
  heart: [910, 328, 195, 382],
  fit: [2473, 1056, 489, 1017],
  bone: [382, 1090, 524, 996],
  coat: [2960, 1003, 475, 942]
};

export function sachetArt(id) {
  const [x, y, w, h] = rectangles[id], six = id === 'heart';
  const [width, height] = six ? [1672, 941] : [4242, 2368];
  return {
    source: asset(six ? './works/inner.jpg' : './works/sachet-series.jpg'),
    left: x / width,
    top: y / height,
    width: w / width,
    height: h / height,
    ratio: w / h
  };
}

// Each background has a shadow color, lit midtone, backlight and nacre highlight.
const hues = {
  eyes: ['#021a20', '#027465', '#61f7c3', '#afffe8'],
  probio: ['#06122c', '#185eb2', '#71d7ff', '#c6ecff'],
  calm: ['#130924', '#633799', '#c28aff', '#ead2ff'],
  heart: ['#240412', '#a31b37', '#ff786b', '#ffd0ca'],
  fit: ['#08090e', '#574128', '#ffbb40', '#ffe5a2'],
  bone: ['#261006', '#ab5310', '#ffc635', '#fff2b1'],
  coat: ['#290b28', '#b33268', '#ff92bb', '#ffd9e5']
};

export function lighting(id) {
  const [night, sky, light, pearl] = hues[id];
  return { '--night': night, '--sky': sky, '--light': light, '--pearl': pearl };
}

export const cycleMs = 8500;
