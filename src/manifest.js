/* EMBER — sticker manifest.
 * Palette shows thumbs/ (small), composition draws root originals (crisp).
 * `659080345…` has no root original — its resized/ copy is the composition source.
 */

export const STICKER_IDS = [
  '671840327_17884127115535655_385812773339957926_n',
  '672350594_17884127187535655_371724488335205445_n',
  '675348103_17884127124535655_5996297521590930211_n',
  '797596608_17907094689496248_8185925733102920979_n',
  '797596629_17907094728496248_6891190330387094743_n',
  '797991785_17907094776496248_1606891135962767612_n',
  '798115213_17907094608496248_8525871069148600826_n',
  '798245961_17907094317496248_1018965147158772015_n',
  '798432346_17907094338496248_4089780847253085097_n',
  '798432347_17907094710496248_5327990706809132554_n',
  '798432368_17907094671496248_2649935818652428654_n',
  '798537744_17907094626496248_472267872383870736_n',
];

/** thumb  -> id, for the palette */
export function thumbUrl(id) {
  return `/stickers/thumbs/${id}.png`;
}

/** composition source; falls back to resized/ when no root original exists */
export function originUrl(id) {
  const hasOriginal = id !== '659080345_17884126899535655_6546928519517393912_n';
  return hasOriginal
    ? `/stickers/${id}.png`
    : `/stickers/resized/${id}.png`;
}

/** warm-ordered palette (most Christmassy first); includes the lone no-root sticker */
export const PALETTE = [
  ...STICKER_IDS,
  '659080345_17884126899535655_6546928519517393912_n',
];