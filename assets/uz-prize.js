// Фон плитки приза: бледный узор из одного значка, раскладка как у подарков в Telegram.
// Обычные почти без узора, легендарные самые заметные.
(function () {
  const G = {
    uz: '<path d="M8.500 9a3.500 3.500 0 1 1 5.200 3.100c-1.100.65-1.700 1.300-1.700 2.700M12 18.700v.05"/>',
    hint: '<path d="M9.500 17.500h5M10.500 20.500h3M12 3.500a6 6 0 0 0-3.300 11c.5.35.8.8.8 1.400v.1h5v-.1c0-.6.3-1.050.8-1.400a6 6 0 0 0-3.300-11z"/>',
    freeze: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.800 4.400L12 6.600l2.200-2.200M9.800 19.600L12 17.400l2.200 2.200"/>',
    star: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.050 5.900L12 16.900l-5.250 2.800 1.050-5.900-4.300-4.100 5.900-.8z"/>',
    frame: '<circle cx="12" cy="12" r="8"/>',
    banner: '<rect x="3" y="7" width="18" height="10" rx="2.500"/>'
  };
  // x, y, размер, доля прозрачности: ближе к центру крупнее и заметнее
  const P = [[55, 14, 15, 1], [24, 26, 14, .9], [86, 26, 14, .9], [12, 55, 13, .75], [98, 55, 13, .75], [22, 84, 14, .8], [88, 84, 14, .8], [55, 106, 14, .7], [6, 8, 10, .5], [104, 8, 10, .5], [6, 110, 10, .45], [104, 110, 10, .45], [36, 4, 9, .5], [74, 4, 9, .5], [32, 122, 9, .4], [78, 122, 9, .4]];
  const A = { 'Обычный': .1, 'Редкий': .2, 'Эпический': .26, 'Легендарный': .34 }, memo = {};
  window.uzPrizePat = function (p) {
    if (p.nft) return '';
    const g = p.uz ? 'uz' : p.hints ? 'hint' : p.freeze ? 'freeze' : p.ring ? 'frame' : p.bannerBg ? 'banner' : 'star';
    const plain = (p.rarity || 'Обычный') === 'Обычный', c = plain ? '#FFFFFF' : p.color, k = g + c;
    if (memo[k]) return memo[k];
    const a = A[p.rarity] || .1;
    const s = P.map(([x, y, w, o]) => '<g transform="translate(' + (x - w / 2) + ' ' + (y - w / 2) + ') scale(' + (w / 24).toFixed(3) + ')" opacity="' + (a * o).toFixed(3) + '">' + G[g] + '</g>').join('');
    return (memo[k] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="256" viewBox="0 0 110 128" fill="none" stroke="' + c + '" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">' + s + '</svg>'));
  };
})();
