import { h } from 'preact';

function Icon({ size = '1em', weight = 'regular', style, children }) {
  const sw = weight === 'bold' ? 24 : 16;
  return h('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 256 256',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': sw,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    style
  }, children);
}

export function ArrowUpRight(props) {
  return h(Icon, props, [
    h('line', { x1: 64, y1: 192, x2: 192, y2: 64 }),
    h('polyline', { points: '88 64 192 64 192 168' })
  ]);
}

export function ArrowRight(props) {
  return h(Icon, props, [
    h('line', { x1: 40, y1: 128, x2: 216, y2: 128 }),
    h('polyline', { points: '144 56 216 128 144 200' })
  ]);
}

export function ArrowLeft(props) {
  return h(Icon, props, [
    h('line', { x1: 216, y1: 128, x2: 40, y2: 128 }),
    h('polyline', { points: '112 56 40 128 112 200' })
  ]);
}

export function ArrowDown(props) {
  return h(Icon, props, [
    h('line', { x1: 128, y1: 40, x2: 128, y2: 216 }),
    h('polyline', { points: '56 144 128 216 200 144' })
  ]);
}

export function ArrowCounterClockwise(props) {
  return h(Icon, props, [
    h('polyline', { points: '80 104 32 104 32 56' }),
    h('path', { d: 'M65.8,190.2a88,88,0,1,0,0-124.4L32,104' })
  ]);
}

export function X(props) {
  return h(Icon, props, [
    h('line', { x1: 200, y1: 56, x2: 56, y2: 200 }),
    h('line', { x1: 200, y1: 200, x2: 56, y2: 56 })
  ]);
}
