// Картинка на всю плитку приза: значок и такие же значки на фоне, как в «Главных призах».
// Рамки, баннеры и NFT показывают сами себя, им фон не нужен.
window.uzPrizeArt = function (p) {
  if (p.nft || p.ring || p.bannerBg || p.deco) return '';
  var k = p.uz ? 'uz' + (p.uz <= 5 ? 1 : p.uz < 20 ? 2 : 3) : p.hints ? 'hint' + Math.min(3, p.hints) : p.freeze ? 'ice' + Math.min(2, p.freeze) : p.stars ? 'star' : /^prem/.test(p.k || '') ? 'prem' : '';
  return k ? './pz/' + k + '.webp' : '';
};
