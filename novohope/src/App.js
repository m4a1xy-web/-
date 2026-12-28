import { h, Fragment } from 'preact';
import { useState, useEffect, useRef, useLayoutEffect } from 'preact/hooks';
import { ArrowUpRight, ArrowRight, ArrowDown, ArrowCounterClockwise, X } from './icons.js';
import { project, products, origin, portfolioHome, original, asset } from './content.js';
import { Listing, PressSheet, AmazonGrid } from './Cases.js';
import { Carton } from './Carton.js';
import { lighting, cycleMs } from './novo.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = () => reduced() ? 'instant' : 'smooth';
const goTo = id => document.getElementById(id)?.scrollIntoView({ behavior: smooth() });
const common = ({ en }) => (zh, ang) => en ? ang : zh;

function Named({ text }) {
  return h('span', { className: 'run', 'aria-label': text },
    [...text].map((c, i) =>
      h('span', { className: 'glyph', key: i, 'aria-hidden': 'true', style: { '--i': i }, 'data-char': c }, c)
    )
  );
}

function Header(props) {
  const { en, setEn, show } = props;
  const t = common(props);
  return h('header', { className: 'head in-case' }, [
    h('a', {
      href: portfolioHome,
      'aria-label': t('陈晓奕 · 返回作品集', 'Xiaoyi Chen · Portfolio'),
      className: 'logo'
    }, [
      h('img', { src: asset('./media/logo.svg'), alt: '' }),
      h('b', null, '陈晓奕'),
      h('span', null, 'XIAOYI CHEN')
    ]),
    h('span', { className: 'profession' }, t('品牌视觉与包装设计', 'Brand & packaging design')),
    h('nav', null, [
      h('a', { href: portfolioHome }, h(Named, { text: t('全部作品', 'Work') })),
      h('button', { type: 'button', onClick: () => show('profile') }, h(Named, { text: t('关于我', 'About') })),
      h('button', { type: 'button', onClick: () => show('contact') }, [
        h(Named, { text: t('聊聊', 'Contact') }),
        h(ArrowUpRight)
      ]),
      h('button', {
        className: 'lang',
        onClick: () => setEn(!en),
        'aria-label': t('Switch to English', '切换中文')
      }, en ? '中' : 'EN')
    ])
  ]);
}

function Spectrum({ en, choice, setChoice }) {
  const container = useRef();
  useLayoutEffect(() => {
    const dock = container.current;
    let raf, first, last, cutoff;
    function measure() {
      const rect = el => {
        const { width, height, left, top } = el.getBoundingClientRect();
        return { width, height, left, top: top + scrollY };
      };
      const posEl = document.getElementById('positions');
      const bandEl = document.getElementById('bands');
      if (!posEl || !bandEl) return;
      first = rect(posEl);
      last = rect(bandEl);
      cutoff = Math.max(250, last.top * 0.68);
      draw();
    }
    function draw() {
      raf = 0;
      let f = Math.min(1, Math.max(0, scrollY / cutoff));
      if (reduced()) f = f > 0.4 ? 1 : 0;
      // Shrink into a hairline before leaving the hero. Only expand below the case heading.
      const ease = x => x * x * (3 - 2 * x);
      const leaving = f < 0.44;
      const join = leaving ? 0 : ease((f - 0.44) / 0.56);
      const thin = leaving ? ease(Math.min(1, f / 0.44)) : 1 - join;
      const area = leaving ? first : last;
      const height = area.height * (1 - thin * 0.93);
      for (const prop of ['width', 'left']) dock.style[prop] = (first[prop] + (last[prop] - first[prop]) * join) + 'px';
      dock.style.height = height + 'px';
      dock.style.top = (area.top + (area.height - height) * 0.5) + 'px';
      dock.style.opacity = String(1 - thin ** 5);
      dock.style.setProperty('--progress', join);
      dock.classList.toggle('wide', join > 0.76);
      dock.classList.toggle('moving', thin > 0.04);
    }
    const scroll = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const observer = new ResizeObserver(measure);
    const posEl = document.getElementById('positions');
    const bandEl = document.getElementById('bands');
    if (posEl) observer.observe(posEl);
    if (bandEl) observer.observe(bandEl);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(raf);
    };
  }, []);
  return h('div', { ref: container, className: 'chips', role: 'group', 'aria-label': en ? 'Seven packaging colors' : '七款包装配色' },
    products.map((item, i) =>
      h('button', {
        key: item.id,
        'aria-label': item.label + ' ' + (en ? item.en : item.cn),
        'aria-pressed': String(choice.id === item.id),
        onClick: () => {
          setChoice(item);
          if (scrollY > 0 && scrollY < innerHeight * 0.55) window.scrollTo({ top: 0, behavior: smooth() });
        },
        style: { '--chip': item.chip, '--k': i, '--chipText': item.id === 'fit' ? '#fff' : '#180820' }
      }, h('span', null, item.label))
    )
  );
}

function Wordmark({ choice }) {
  const word = useRef();
  useLayoutEffect(() => {
    const el = word.current;
    const fit = () => el.style.setProperty('--fit', el.parentElement.clientWidth * 0.966 / el.offsetWidth);
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement);
    observer.observe(el);
    fit();
    return () => observer.disconnect();
  }, []);
  return h('h1', { ref: word, className: 'display-type', 'aria-label': 'NOVOHOPE' }, [
    h('span', null, 'NOVOHOPE'),
    h('span', { 'aria-hidden': 'true', key: choice.id, className: 'luster' }, 'NOVOHOPE')
  ]);
}

function Atmosphere() {
  return h('div', { 'aria-hidden': 'true', className: 'atmosphere' }, [
    h('div', { className: 'bloom' }),
    h('div', { className: 'ray' }),
    h('div', { className: 'prism' }),
    h('div', { className: 'orb large' }),
    h('div', { className: 'orb small' }),
    h('div', { className: 'orb distant' }),
    h('i', { className: 'glint' }),
    h('i', { className: 'glint' }),
    h('i', { className: 'glint' }),
    h('div', { className: 'reflect' })
  ]);
}

function useCollection(mode) {
  const hero = useRef(null);
  const ringRef = useRef(null);
  const elapsedRef = useRef(0);
  const [choice, setChoice] = useState(products[2]);
  const [playing, play] = useState(() => !reduced());
  const [visible, show] = useState(true);
  const [active, activate] = useState(() => !document.hidden);
  const [holding, setHolding] = useState(false);
  const running = visible && active && !mode && playing;

  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => show(Boolean(entry?.isIntersecting) && entry.intersectionRatio >= 0.12),
      { threshold: [0, 0.12, 0.25] }
    );
    observer.observe(el);
    const check = () => activate(!document.hidden);
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { if (preference.matches) play(false); };
    preference.addEventListener('change', change);
    document.addEventListener('visibilitychange', check);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', check);
      preference.removeEventListener('change', change);
    };
  }, []);

  useEffect(() => {
    if (!holding) return;
    const release = () => setHolding(false);
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, [holding]);

  useEffect(() => {
    if (!running) return;
    let raf = 0, last = performance.now();
    const tick = now => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      if (!holding && !document.hidden) {
        elapsedRef.current += dt;
        if (elapsedRef.current >= cycleMs) {
          elapsedRef.current = 0;
          setChoice(prev => products[(products.findIndex(p => p.id === prev.id) + 1) % products.length]);
        }
      }
      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(Math.max(0, 1 - elapsedRef.current / cycleMs));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, holding]);

  const pick = item => {
    if (item.id !== choice.id) {
      elapsedRef.current = 0;
      if (ringRef.current) ringRef.current.style.strokeDashoffset = '1';
      setChoice(item);
    }
  };
  // Pause countdown while dragging and resume seamlessly from exact breakpoint on release
  const onHoldChange = down => setHolding(down);
  const togglePlay = next => play(next);
  return { hero, ringRef, choice, running, playing, play: togglePlay, pick, onHoldChange };
}

function CycleButton({ playing, running, play, ringRef, t }) {
  const action = playing ? t('暂停自动切换', 'Pause automatic switching') : t('自动切换款式', 'Play automatically');
  function toggle() {
    if (!playing && scrollY > 0) goTo('root');
    play(!playing);
  }
  return h('button', { className: 'cycle', title: action, 'aria-label': action, onClick: toggle },
    h('svg', { viewBox: '0 0 38 38', fill: 'none', 'aria-hidden': 'true' }, [
      h('circle', { cx: 19, cy: 19, r: 16, stroke: 'currentColor', opacity: '.4' }),
      h('circle', {
        ref: ringRef,
        className: 'cycle-line',
        cx: 19,
        cy: 19,
        r: 16,
        pathLength: '1',
        stroke: 'currentColor',
        'stroke-width': '2.2',
        'stroke-linecap': 'round',
        transform: 'rotate(-90 19 19)',
        style: { opacity: playing ? '1' : '.45' }
      }),
      h('path', { fill: 'currentColor', d: playing ? 'M14 13h3.2v12H14zM21 13h3.2v12H21z' : 'M15 12l11 7-11 7z' })
    ])
  );
}

function Novo(props) {
  const { en, mode } = props;
  const p = project;
  const t = common(props);
  const controller = useRef();
  const cycle = useCollection(mode);
  const { hero, choice, pick, onHoldChange } = cycle;
  return h('main', {
    className: 'novo',
    'data-product': choice.id,
    style: { ...lighting(choice.id), '--paper': choice.paper, '--period': cycleMs + 'ms' }
  }, [
    h('section', { ref: hero, className: 'spotlight' }, [
      h(Atmosphere),
      h(Wordmark, { choice }),
      h(Carton, { controller, variant: choice, en, onHoldChange }),
      h('div', { className: 'intro' }, [
        h('h2', null, p.title[+en]),
        h('button', { className: 'underline', onClick: () => goTo('read') }, [
          h(Named, { text: t('查看案例', 'View case') }),
          h(ArrowUpRight, { weight: 'bold' })
        ])
      ]),
      h('button', {
        className: 'reset',
        onClick: () => { controller.current?.toggle(); },
        title: t('开合包装', 'Open or close')
      }, [
        h(ArrowCounterClockwise),
        h('span', null, t('拖动旋转 · 轻点开合', 'Drag to spin · Tap to open')),
        h(ArrowCounterClockwise, { style: { transform: 'scaleX(-1)' } })
      ]),
      h('div', { className: 'palette' }, [
        h('div', { className: 'product-caption' }, [
          h('strong', { key: choice.id }, [
            h('span', null, choice.label),
            ' ',
            h('b', null, '/'),
            ' ',
            h('span', null, en ? choice.en : choice.cn)
          ]),
          h(CycleButton, { ...cycle, t })
        ]),
        h('div', { id: 'positions' })
      ])
    ]),
    h('section', { className: 'study', id: 'read' }, [
      h('div', { className: 'eyebrow' }, [
        h('span', null, 'NOVOHOPE　/　' + t('系列配色', 'Color system')),
        h('span', null, '01 — 07')
      ]),
      h('div', { id: 'bands' }),
      h('div', { className: 'story' }, [
        h('div', { className: 'narrative' }, [
          h('h2', null, t('七种颜色，怎么认出同一个品牌？', 'Seven colors. One identity.')),
          h('p', null, p.body[+en]),
          h('p', { className: 'role' }, t('我负责品牌识别与包装设计', 'My role · Brand identity and packaging')),
          h('div', { className: 'active-item', key: choice.id }, choice.label + ' / ' + (en ? choice.en : choice.cn))
        ]),
        h(Listing, { choice, t })
      ]),
      h(PressSheet, { t, choice, choose: pick }),
      h(AmazonGrid, { t, en, choice, choose: pick }),
      h('div', { className: 'narrative-grid' }, [
        h('img', { loading: 'lazy', src: original('series'), alt: t('系列包装', 'The full range') }),
        h('img', { loading: 'lazy', src: original('poster'), alt: t('系列传播海报', 'Campaign poster') })
      ]),
      h('div', { className: 'foot' }, [
        h('a', { href: origin + 'works/novohope', rel: 'noreferrer', target: '_blank', className: 'under' }, [
          t('完整线上案例', 'Full project'),
          h(ArrowUpRight)
        ]),
        h('button', { className: 'under', onClick: () => goTo('root') }, [
          t('回到开盒展示', 'Back to the carton'),
          h(ArrowDown, { style: { transform: 'rotate(180deg)' } })
        ])
      ])
    ]),
    h(Spectrum, { en, choice, setChoice: pick })
  ]);
}

function Info({ en, show, mode }) {
  const dialog = useRef();
  useEffect(() => {
    const d = dialog.current;
    const onCancel = e => { e.preventDefault(); show(''); };
    d.addEventListener('cancel', onCancel);
    d.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      d.removeEventListener('cancel', onCancel);
      if (d.open) d.close();
      document.body.style.overflow = before;
    };
  }, []);
  const t = common({ en });
  return h('dialog', { ref: dialog, onClick: e => e.target === dialog.current && show('') },
    h('div', { className: 'info' }, [
      h('div', { className: 'eyebrow' }, [
        h('span', null, 'XIAOYI CHEN / ' + t('陈晓奕', 'Portfolio')),
        h('button', { onClick: () => show(''), 'aria-label': t('关闭', 'Close') }, h(X, { size: 28 }))
      ]),
      h('div', { className: 'mascot', role: 'img', 'aria-label': 'Xiaoyi' }),
      mode === 'profile'
        ? h(Fragment, null, [
            h('h2', null, t('从第一张草图，到货架上的包装。', 'From the first sketch to the shelf.')),
            h('p', null, t(
              '我是陈晓奕，品牌视觉设计师。我为宠物健康和日用消费品牌设计标志、包装与插画，也跟进打样和印刷。',
              'I’m Xiaoyi Chen. I design identities, packaging and illustrations for pet care and everyday brands, from initial proofs through to print.'
            )),
            h('div', { className: 'foot' }, [
              h('a', { className: 'under', href: origin + 'profile', rel: 'noreferrer', target: '_blank' }, [
                t('更多关于我', 'Full profile'),
                h(ArrowUpRight)
              ]),
              h('button', { className: 'under', onClick: () => show('contact') }, [
                t('聊聊', 'Contact'),
                h(ArrowRight)
              ])
            ])
          ])
        : h(Fragment, null, [
            h('h2', null, t('一起聊聊。', 'Let’s talk.')),
            h('p', null, t(
              '我正在寻找品牌视觉相关的工作，期待和你聊聊。',
              'I’m looking for brand design opportunities. I would love to hear from you.'
            )),
            h('a', { className: 'under', href: 'mailto:1037110718@qq.com' }, [
              '1037110718@qq.com ',
              h(ArrowUpRight)
            ]),
            h('p', null, 'WeChat　goodluck_orhua')
          ])
    ])
  );
}

export function App() {
  const [en, setEn] = useState(false);
  const [mode, show] = useState('');

  useLayoutEffect(() => {
    const io = new IntersectionObserver(
      entries => {
        for (const entry of entries) entry.target.classList.toggle('seen', entry.isIntersecting);
      },
      { threshold: 0.075 }
    );
    document.querySelectorAll('.narrative-grid,.story').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.title = 'NOVOHOPE · 陈晓奕 / Xiaoyi Chen';
    document.documentElement.lang = en ? 'en' : 'zh-CN';
  }, [en]);

  const props = { en, setEn, show };
  return h('div', {
    className: 'site detail' + (en ? ' en' : ''),
    style: { '--canvas': project.color, '--type': project.text, '--accent': project.ink }
  }, [
    h(Header, props),
    h(Novo, { ...props, mode }),
    mode && h(Info, { ...props, mode })
  ]);
}
