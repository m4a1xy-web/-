export const project = {
  id: 'novohope',
  name: 'NOVOHOPE',
  en: 'NOVOHOPE',
  color: '#180820',
  text: '#deb4ff',
  ink: '#ffed39',
  image: 'series',
  label: ['品牌识别与口含膜包装', 'Identity · Oral film packaging'],
  title: ['七款口含膜，七种颜色。', 'Seven films, seven colors.'],
  body: [
    '七款口含膜各有一种主色。把品牌名固定在左侧，给右边的产品名和猫狗插画留出空间。并排放在一起，颜色帮人挑选，版式让人认出它们来自同一个品牌。',
    'Seven colors distinguish the range. A vertical wordmark keeps the family together while a different cat and dog illustration gives each pack its own character.'
  ]
};

export const products = [
  ['eyes', 'EYES+', '眼部护理', 'Eye care', '#8fe6c2', '#7fcaad'],
  ['probio', 'PROBIO', '益生菌', 'Probiotics', '#b6d9fe', '#94bada'],
  ['calm', 'CALM+', '舒缓', 'Calm', '#c6a0ee', '#b195d8'],
  ['heart', 'HEART+', '心脏护理', 'Heart', '#fa7564', '#d75045'],
  ['fit', 'FIT+', '食欲体态', 'Fitness', '#121214', '#1f1b25'],
  ['bone', 'BONE+', '骨骼关节', 'Joints', '#ffd54b', '#efaf32'],
  ['coat', 'COAT+', '皮毛护理', 'Coat', '#ffaeb7', '#ee8d9c']
].map(([id, label, cn, en, chip, paper]) => ({ id, label, cn, en, chip, paper }));

export const portfolioHome = 'https://m4a1xy-web.github.io/-/';
export const origin = 'https://m4a1xy-web.github.io/-/#/';
export const asset = path => globalThis.portfolioAsset?.(path) ?? path;
export const original = name => asset('./media/' + name + '.webp');
