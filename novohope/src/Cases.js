import { h, Fragment } from 'preact';
import { useRef, useEffect, useState } from 'preact/hooks';
import { ArrowLeft, ArrowRight, X } from './icons.js';
import { asset, original, products } from './content.js';
import { sachetArt } from './novo.js';

const file = (name, ext = 'jpg') => asset('./works/' + name + '.' + ext);
const number = i => String(i + 1).padStart(2, '0');
const count = n => Array.from({ length: n }, (_, i) => i);

function useStepper(n, start = 0) {
  const [pos, set] = useState(start);
  const index = (pos % n + n) % n;
  const move = i => set(p => p + i);
  const startX = useRef(null);
  const touch = {
    onTouchStart: e => { startX.current = e.touches[0].clientX; },
    onTouchEnd: e => {
      if (startX.current == null) return;
      const delta = e.changedTouches[0].clientX - startX.current;
      if (Math.abs(delta) > 38) move(delta > 0 ? -1 : 1);
      startX.current = null;
    }
  };
  return { n, index, move, touch, set };
}

function Pager({ step, t }) {
  return h('div', { className: 'pager' }, [
    h('button', { 'aria-label': t('上一张', 'Previous image'), onClick: () => step.move(-1) }, h(ArrowLeft)),
    h('span', { 'aria-live': 'polite' }, number(step.index) + ' / ' + number(step.n - 1)),
    h('button', { 'aria-label': t('下一张', 'Next image'), onClick: () => step.move(1) }, h(ArrowRight))
  ]);
}

function Zoom({ slides, start, t, close }) {
  const dialog = useRef();
  const step = useStepper(slides.length, start);
  const [pic, label] = slides[step.index];
  useEffect(() => {
    const panel = dialog.current;
    const onCancel = e => { e.preventDefault(); close(); };
    panel.addEventListener('cancel', onCancel);
    panel.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      panel.removeEventListener('cancel', onCancel);
      if (panel.open) panel.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return h('dialog', {
    className: 'lightbox',
    ref: dialog,
    onClick: e => e.target === dialog.current && close(),
    onKeyDown: e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        step.move(e.key === 'ArrowRight' ? 1 : -1);
      }
    }
  }, [
    h('header', null, [
      h('span', null, label),
      h('button', { onClick: close, 'aria-label': t('关闭', 'Close') }, h(X))
    ]),
    h('div', { className: 'lightbox-media', ...step.touch, onClick: close },
      h('img', { onClick: e => e.stopPropagation(), src: pic, alt: label, key: pic })
    ),
    h(Pager, { step, t })
  ]);
}

function Sachet({ choice, t }) {
  const art = sachetArt(choice.id);
  const style = {
    width: (100 / art.width) + '%',
    height: (100 / art.height) + '%',
    left: (-100 * art.left / art.width) + '%',
    top: (-100 * art.top / art.height) + '%'
  };
  return h('div', { className: 'sachet', style: { aspectRatio: String(art.ratio) } },
    h('div', { className: 'sachet-window' },
      h('img', { loading: 'lazy', src: art.source, style, alt: choice.label + ' ' + t('彩色独立袋', 'individual sachet') })
    )
  );
}

export function Listing({ choice, t }) {
  const [open, show] = useState(false);
  const slides = open
    ? count(8).map(i => [
        i ? file(choice.id + '-' + (i + 1)) : original(choice.id),
        choice.label + ' · ' + t('原版亚马逊商品图', 'Original Amazon listing') + ' ' + number(i)
      ])
    : [];
  return h('figure', { className: 'pair-cover' }, [
    h('div', { className: 'pack-pair', key: choice.id }, [
      h('img', {
        className: 'front-print',
        loading: 'lazy',
        src: asset('./press/' + choice.id + '-front.jpg'),
        alt: choice.label + ' ' + t('盒面', 'carton')
      }),
      h(Sachet, { choice, t })
    ]),
    h('figcaption', { className: 'in-pack-footer' }, [
      h('span', null, t('外盒与独立袋', 'Carton & sachet') + '　/　' + choice.label),
      h('button', { onClick: () => show(true) }, t('原版商品图', 'Listing archive') + ' (08) ↗')
    ]),
    open && h(Zoom, { slides, start: 0, t, close: () => show(false) })
  ]);
}

export function PressSheet({ choice, choose, t }) {
  const [focus, setFocus] = useState(null);
  const faces = [
    ['left', '左侧', 'Left'],
    ['front', '正面', 'Front'],
    ['right', '右侧', 'Right'],
    ['back', '背面', 'Back'],
    ['top', '顶盖', 'Lid'],
    ['base', '底盖', 'Base']
  ];
  const slides = faces.map(([id, zh, en]) => [
    asset('./press/' + choice.id + '-' + id + '.jpg'),
    choice.label + '　/　' + t(zh, en)
  ]);
  return h(Fragment, null, [
    h('section', { className: 'press-block' }, [
      h('div', { className: 'eyebrow' }, [
        h('span', null, t('外盒印刷稿', 'Print artwork') + '　/　' + choice.label),
        h('span', null, '55 × 90 × 15 mm')
      ]),
      h('div', { className: 'print-view' }, [
        h('div', { className: 'press-copy' }, [
          h('h2', null, t('展开看六面', 'Inside the folds')),
          h('p', null, t(
            '正面用猫狗插画和品名区分用途，侧面留给喂食示意，成分和条码集中在背面。外盒覆哑光触感膜，拿在手里有轻微的绒感。',
            'The name and illustration lead on the front. Directions run along the side, with ingredients and a barcode on the back. The matte laminate has a velvety feel.'
          )),
          h('div', { className: 'inks' },
            products.map(item =>
              h('button', {
                key: item.id,
                'aria-pressed': String(choice.id === item.id),
                title: item.label,
                onClick: () => choose(item),
                style: { background: item.chip },
                'aria-label': item.label + ' ' + t('印刷稿', 'artwork')
              })
            )
          ),
          h('small', null, t('点击任意一面放大', 'Select a panel to enlarge'))
        ]),
        h('div', { className: 'net', key: choice.id },
          slides.map(([src, alt], i) =>
            h('button', { className: faces[i][0], onClick: () => setFocus(i), key: src },
              h('img', { src, alt, loading: 'lazy' })
            )
          )
        )
      ])
    ]),
    h('figure', { className: 'foil-photo' }, [
      h('img', { src: file('sachet-series'), loading: 'lazy', alt: t('七款口含膜彩色独立袋陈列', 'All seven color-coded film sachets') }),
      h('figcaption', null, [
        h('span', null, t('拆开外盒，独立袋上依然能看到对应的颜色、品名和猫狗插画。', 'Each sachet carries the color, name and animal illustration of its carton.')),
        h('b', null, 'NOVOHOPE　/　01 — 07')
      ])
    ]),
    focus !== null && h(Zoom, { slides, start: focus, t, close: () => setFocus(null) })
  ]);
}

export function AmazonGrid({ choice, choose, t, en }) {
  const [focus, setFocus] = useState(null);
  const slides = count(8).map(i => [
    i ? file(choice.id + '-' + (i + 1)) : original(choice.id),
    choice.label + ' · ' + t('亚马逊主图', 'Amazon listing') + ' ' + number(i)
  ]);
  return h('section', { className: 'amazon-block', id: 'amazon', 'aria-labelledby': 'amazon-title' }, [
    h('div', { className: 'eyebrow' }, [
      h('span', null, t('亚马逊电商主图', 'Amazon listing set') + '　/　' + choice.label + ' · ' + (en ? choice.en : choice.cn)),
      h('span', null, '1 + 7　/　01 — 08')
    ]),
    h('div', { className: 'amazon-intro' }, [
      h('div', null, [
        h('h2', { id: 'amazon-title' }, t('一套包装语言，延伸进八张电商主图。', 'One packaging system across eight listing frames.')),
        h('p', null, t(
          '从第 01 张白底主图到 02–08 的功能卖点、核心成分与喂食场景，七款口含膜延续同一套排版节奏，用主色和猫狗插画一眼区分用途。',
          'From the white hero frame (01) through benefits, ingredients, and feeding scenes (02–08), all seven SKUs share one clear visual language led by color and illustration.'
        ))
      ]),
      h('div', { className: 'amazon-tabs', role: 'group', 'aria-label': t('切换亚马逊主图款式', 'Switch Amazon listing SKU') },
        products.map(item =>
          h('button', {
            key: item.id,
            type: 'button',
            'aria-pressed': String(choice.id === item.id),
            onClick: () => choose(item),
            style: { '--chip': item.chip }
          }, [
            h('i', { 'aria-hidden': 'true' }),
            h('span', null, item.label)
          ])
        )
      )
    ]),
    h('div', { className: 'amazon-grid', key: choice.id },
      slides.map(([src, alt], i) =>
        h('button', {
          key: src,
          type: 'button',
          className: 'amazon-card',
          onClick: () => setFocus(i),
          'aria-label': alt + ' · ' + t('点击放大', 'Click to enlarge')
        }, [
          h('div', { className: 'amazon-frame' },
            h('img', { src, alt, loading: 'lazy', decoding: 'async' })
          ),
          h('div', { className: 'amazon-meta' }, [
            h('span', null, [
              h('strong', null, number(i)),
              h('em', null, i === 0 ? t('主图', 'Hero') : t('详情图', 'Detail'))
            ]),
            h('span', { className: 'amazon-zoom', 'aria-hidden': 'true' }, '↗')
          ])
        ])
      )
    ),
    focus !== null && h(Zoom, { slides, start: focus, t, close: () => setFocus(null) })
  ]);
}
