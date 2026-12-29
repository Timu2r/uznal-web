// Картинка на всю плитку приза: значок и такие же значки на фоне, как в «Главных призах».
// У рамок и баннеров своя тема: вокруг летают вещи из неё (огонь, рубины, пицца), а в центре рамка на аватаре игрока.
(function () {
  var W = window, memo = {};
  W.uzPrizeArt = function (p) {
    if (p.nft || p.ring || p.bannerBg || p.deco) return '';
    var k = p.uz ? 'uz' + (p.uz <= 5 ? 1 : p.uz < 20 ? 2 : 3) : p.hints ? 'hint' + Math.min(3, p.hints) : p.freeze ? 'ice' + Math.min(2, p.freeze) : p.stars ? 'star' : /^prem/.test(p.k || '') ? 'prem' : '';
    return k ? './pz/' + k + '.webp' : '';
  };
  // рисунки 48x48: a светлый, b основной, c тёмный
  var P = function (d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || '') + '/>'; };
  var L = function (d, s, w) { return '<path d="' + d + '" fill="none" stroke="' + s + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var M = {
    flame: function (a, b, c) { return P('M25 3c2 7 12 12 12 25 0 9-6 17-14 17S10 38 10 30c0-6 3-9 5-13 1 4 2 6 4 7 0-8 2-14 6-21z', c) + P('M24 14c1 5 8 9 8 18 0 7-4 12-9 12s-9-5-9-11c0-4 2-6 3-9 1 3 2 4 4 5 0-6 1-10 3-15z', b) + P('M23 27c1 3 5 5 5 10 0 4-2 7-5 7s-6-3-6-7c0-4 4-6 6-10z', a); },
    gem: function (a, b, c) { return P('M12 7h24l9 12-21 24L3 19z', b) + P('M12 7h24l9 12H3z', a) + P('M33 19h12L24 43z', c) + P('M15 19h18l-9 24z', b) + P('M12 7l3 12H3zM36 7l-3 12h12z', b, ' opacity=".7"') + L('M12 11l-4 5', '#fff', 2.4); },
    bar: function (a, b, c) { return P('M13 14h26l7 18-9 6H8L2 30z', c) + P('M13 14h26l5 14H7z', a) + P('M7 28h37l2 4-9 6H8l-6-8z', b) + L('M17 18l-3 6', '#fff', 2.6); },
    drop: function (a, b, c) { return P('M24 4c7 10 14 17 14 26 0 8-6 14-14 14s-14-6-14-14c0-9 7-16 14-26z', b) + P('M24 4c7 10 14 17 14 26 0 8-6 14-14 14 6-3 8-8 8-15 0-9-4-16-8-25z', c) + L('M16 30c0 4 2 7 5 8', a, 3); },
    leaf: function (a, b, c) { return P('M42 6C22 5 7 14 7 29c0 5 2 9 5 12 15 2 30-9 30-35z', b) + P('M42 6C38 24 25 33 12 41c15 2 30-9 30-35z', c) + L('M6 44C14 32 24 22 34 15', a, 2.6); },
    cherry: function () { return L('M16 30C18 18 25 10 36 7M33 31C34 22 35 14 36 7', '#4D7C0F', 3) + P('M36 7c-8-4-14-3-18 2 6 4 13 4 18-2z', '#84CC16') + '<circle cx="15" cy="34" r="9.500" fill="#E11D48"/><circle cx="33" cy="36" r="9" fill="#BE123C"/>' + L('M10 32c1-2 2-3 4-4M28 34c1-2 2-3 4-3', '#FECDD3', 2.4); },
    candy: function () { return P('M15 20L3 13v22l12-7zM33 20l12-7v22l-12-7z', '#B45309') + '<circle cx="24" cy="24" r="12.500" fill="#F59E0B"/>' + L('M16 18c7 1 11 5 12 17M24 12c6 3 9 8 9 17', '#FEF3C7', 3); },
    pizza: function () { return P('M5 13C16 4 32 4 43 13L24 45z', '#D97706') + P('M9 17c10-6 20-6 30 0L24 42z', '#FCD34D') + '<circle cx="19" cy="21" r="4" fill="#DC2626"/><circle cx="29" cy="22" r="4" fill="#DC2626"/><circle cx="24" cy="31" r="3.500" fill="#DC2626"/>'; },
    donut: function () { return '<circle cx="24" cy="24" r="15" fill="none" stroke="#B45309" stroke-width="13"/><circle cx="24" cy="24" r="15" fill="none" stroke="#F472B6" stroke-width="9.500"/>' + L('M12 17l3 2M22 8l3 2M34 15l3-2M37 27l-3 2M26 38l-2-3M12 30l3-1', '#FEF9C3', 2.8); },
    spider: function (a) { return L('M17 22L6 14M16 26L4 26M17 30L7 39M31 22l11-8M32 26h12M31 30l10 9', a, 2.8) + '<circle cx="24" cy="17" r="6" fill="' + a + '"/><ellipse cx="24" cy="29" rx="9.500" ry="10.500" fill="' + a + '"/>' + P('M21 25h6l-3 4 3 5h-6l3-5z', '#EF4444'); },
    burst: function () { return P('M24 2l5 9 9-5-1 10 10 2-7 7 6 8-10 1 0 11-9-5-6 7-4-10-11 2 4-10-9-6 10-4-3-10 10 2z', '#DC2626') + P('M24 11l3 6 6-2-1 6 6 2-5 4 3 5-6 0-1 7-5-4-5 4-1-7-6 0 3-5-5-4 6-2-1-6 6 2z', '#FDE047'); },
    lamp: function (a, b, c) { return P('M18 4h12v9H18z', '#475569') + P('M17 12h14c6 8 7 14 4 21-2 5-6 9-11 12-5-3-9-7-11-12-3-7-2-13 4-21z', b) + L('M17 19c-2 4-2 8-1 11', a, 3); },
    planet: function (a, b, c) { return '<circle cx="24" cy="24" r="13" fill="' + b + '"/>' + P('M24 11a13 13 0 0 1 0 26c5-7 6-18 0-26z', c) + '<ellipse cx="24" cy="24" rx="22" ry="6.500" fill="none" stroke="' + a + '" stroke-width="3.200" transform="rotate(-20 24 24)"/>' + P('M12.600 20a13 13 0 0 1 22.200-4L14 24z', b); },
    warn: function () { return P('M24 4c1.500 0 2.700.8 3.400 2l17 31c1.500 2.700-.4 6-3.400 6H7c-3 0-4.900-3.300-3.400-6l17-31c.7-1.200 1.900-2 3.400-2z', '#FACC15') + L('M24 17v11M24 35.500v.1', '#18181B', 5); },
    bolt: function (a, b, c) { return P('M28 2L8 27h13l-4 19 23-27H27z', b) + P('M28 2L8 27h6L28 9z', a); },
    sakura: function (a, b, c) { var s = ''; for (var i = 0; i < 5; i++) s += '<path transform="rotate(' + i * 72 + ' 24 24)" d="M24 24c-8-5-9-13-4-20l4 3 4-3c5 7 4 15-4 20z" fill="' + (i % 2 ? b : a) + '"/>'; return s + '<circle cx="24" cy="24" r="3.600" fill="' + c + '"/>'; },
    rose: function () { return P('M24 28c2 8 1 13-1 18', 'none') + L('M24 28c1 7 0 12-2 17', '#4D7C0F', 3) + P('M23 38c5-6 10-6 14-5-2 5-8 8-14 5z', '#65A30D') + P('M10 12c4 1 6-1 8-6 4 4 8 4 12 0 2 5 4 7 8 6 1 11-4 19-14 19S9 23 10 12z', '#E11D48') + P('M18 6c4 4 8 4 12 0 1 7-1 14-6 18-5-4-7-11-6-18z', '#FB7185'); },
    sun: function (a, b, c) { return P('M4 32a20 20 0 0 1 40 0z', b) + P('M10 32a14 14 0 0 1 28 0z', a) + L('M3 38h42M9 44h30', c, 3.4); },
    wave: function (a, b, c) { return P('M3 38C3 18 16 7 30 10c10 2 14 10 11 16-2 4-8 5-10 1-4 4-3 9 14 11v7H3z', b) + P('M3 38C3 18 16 7 30 10c-13 0-20 10-19 28v7H3z', c) + L('M31 27c-1-3 2-5 4-4M25 12c5 0 9 2 11 5', a, 2.8); },
    moon: function (a, b, c) { return P('M30 4a20.500 20.500 0 1 0 14 29C28 36 18 20 30 4z', b) + L('M12 20c-1 8 3 14 9 17', a, 3); },
    meteor: function (a, b, c) { return P('M44 4L22 17l8 8z', c, ' opacity=".7"') + P('M40 14L24 26l5 5z', c, ' opacity=".45"') + P('M18 18l4 7 8 1-6 6 2 8-8-4-7 4 1-8-6-6 8-1z', b) + L('M14 29l3-5', a, 2.4); },
    ridge: function (a, b, c) { return P('M2 42L18 12l10 18 6-9 12 21z', b) + P('M18 12l10 18-5 12H2z', c) + P('M18 12l6 11-4-2-3 4-3-4-2 2z', '#fff') + P('M34 21l4 7-4-1.500-3 1z', '#fff'); },
    tree: function (a, b, c) { return P('M21 38h6v8h-6z', '#92400E') + P('M24 2l11 15h-5l8 11h-5l8 11H7l8-11h-5l8-11h-5z', b) + P('M24 2l11 15h-5l8 11h-5l8 11H24z', c); },
    city: function (a, b, c) { return P('M4 20h13v24H4zM31 14h13v30H31z', c) + P('M15 5h18v39H15z', b) + L('M20 12h2M27 12h1M20 20h2M27 20h1M20 28h2M27 28h1M9 27h1M38 21h1M38 29h1', a, 3); },
    ghost: function (a, b, c) { return P('M12 8h4V4h16v4h4v4h4v32h-4v-4h-4v4h-6v-4h-4v4h-6v-4h-4v4H8V12h4z', b) + P('M15 15h7v9h-7zM28 15h7v9h-7z', '#fff') + P('M18 19h4v5h-4zM31 19h4v5h-4z', '#111827'); },
    code: function (a, b, c) { return L('M13 11v26M9 15l4-4M9 37h8', a, 5.4) + P('M34 8c7 0 10 6 10 16s-3 16-10 16-10-6-10-16S27 8 34 8zm0 6c-3 0-4 4-4 10s1 10 4 10 4-4 4-10-1-10-4-10z', b, ' fill-rule="evenodd"'); },
    pin: function (a, b, c) { return P('M24 3c9 0 16 7 16 16 0 11-10 18-16 26C18 37 8 30 8 19 8 10 15 3 24 3z', b) + P('M24 3c9 0 16 7 16 16 0 11-10 18-16 26 4-12 8-28 0-42z', c) + '<circle cx="24" cy="19" r="6" fill="' + a + '"/>'; },
    chip: function (a, b, c) { return L('M16 4v40M24 4v40M32 4v40M4 16h40M4 24h40M4 32h40', c, 3) + '<rect x="10" y="10" width="28" height="28" rx="5" fill="' + b + '"/><rect x="17" y="17" width="14" height="14" rx="3" fill="' + a + '"/>'; },
    pencil: function (a, b, c) { return P('M34 4l10 10-28 28-13 3 3-13z', b) + P('M39 9l5 5-28 28-5-5z', c) + P('M6 32l10 10-13 3z', '#FDE3C0') + P('M4.500 39.500L3 45l5.500-1.500z', '#1F2937') + P('M34 4l10 10-4 4L30 8z', '#F472B6'); },
    rainbow: function () { return ['#F43F5E', '#FBBF24', '#4ADE80', '#38BDF8', '#A78BFA'].map(function (c, i) { var r = 21 - i * 3.7; return '<path d="M' + (24 - r) + ' 36a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0" fill="none" stroke="' + c + '" stroke-width="3.900"/>'; }).join('') + P('M0 38c0-4 5-5 7-3 3-2 7 0 6 4zM35 39c-1-4 3-6 6-4 2-2 7-1 7 3z', '#fff'); },
    sat: function (a, b, c) { return P('M3 17l10-10 9 9-10 10zM26 32l10-10 9 9-10 10z', b) + L('M8 12l9 9M31 27l9 9', c, 2.4) + P('M17 21l5-5 10 10-5 5z', a) + L('M12 34c0 3 1 5 4 5M7 34c0 6 3 10 9 10', a, 3); },
    glass: function (a, b, c) { return P('M10 4h28v6L28 23v3l10 12v6H10v-6l10-12v-3L10 10z', c) + P('M15 12h18l-9 10zM24 30l9 9H15z', b) + L('M9 4h30M9 44h30', a, 4.400); },
    ice: function () { return P('M24 3l19 8 1.500 25L25 46 6 38 4.500 14z', '#7CC8F2') + P('M24 3l19 8-18 9L4.500 14z', '#D8F2FF') + P('M25 20l18-9 1.500 25L25 46z', '#4FA6DD') + L('M9 19l.7 9', '#fff', 2.8); }
  };
  var G = { gold: ['#FEF3C7', '#FBBF24', '#B45309'], silver: ['#F8FAFC', '#A8B5C6', '#5B6B80'], bronze: ['#FED7AA', '#EA8A4B', '#8A3A12'], teal: ['#CFFBF3', '#2DD4BF', '#0F766E'], blue: ['#BFDBFE', '#3B82F6', '#1E3A8A'], red: ['#FECDD3', '#E11D48', '#881337'], green: ['#A7F3D0', '#10B981', '#065F46'], violet: ['#DDD6FE', '#8B5CF6', '#4C1D95'], lime: ['#ECFCCB', '#84CC16', '#3F6212'], fire: ['#FEF08A', '#FB923C', '#DC2626'], sky: ['#E0F2FE', '#38BDF8', '#0369A1'], pink: ['#FCE7F3', '#F472B6', '#BE185D'], sun: ['#FEF08A', '#FB923C', '#F472B6'], holo: ['#A5F3FC', '#C4B5FD', '#F9A8D4'], cyber: ['#22D3EE', '#EC4899', '#7C3AED'] };
  // тема: [рисунок, краски] или две темы вперемешку
  var T = {
    'f-neon': ['bolt', 'teal'], 'f-graphite': ['pencil', 'silver'], 'f-gold': ['bar', 'gold'], 'f-silver': ['bar', 'silver'], 'f-bronze': ['bar', 'bronze'], 'f-rainbow': ['rainbow'], 'f-rainbow-spin': ['rainbow'], 'f-holo': ['gem', 'holo'], 'f-holo-spin': ['gem', 'holo'], 'f-fire': ['flame', 'fire'], 'f-ice': ['ice'], 'f-toxic': ['drop', 'lime'], 'f-sunset': ['sun', 'sun'], 'f-ocean': ['wave', 'sky'], 'f-aurora': ['moon', 'holo'], 'f-cyber': ['chip', 'cyber'], 'f-sapphire': ['gem', 'blue'], 'f-ruby': ['gem', 'red'], 'f-emerald': ['gem', 'green'], 'f-amethyst': ['gem', 'violet'], 'f-chameleon': ['leaf', 'green'], 'f-space': ['planet', 'violet'], 'f-caramel': ['candy'], 'f-cherry': ['cherry'], 'f-mint': ['leaf', 'teal'], 'f-eclipse': ['bar', 'gold'], 'f-radar': ['sat', 'teal'], 'f-orbit': ['planet', 'teal'], 'f-hazard': ['warn'], 'f-pizza': ['pizza'], 'f-donut': ['donut'], 'f-web': ['spider', 'silver'], 'f-comic': ['burst'], 'f-glitch': ['bolt', 'cyber'], 'f-garland': ['lamp', 'red', 'gold', 'green', 'blue'], 'f-rope': ['bar', 'bronze'], 'f-lime': ['leaf', 'lime'], 'f-cubes': ['gem', 'violet', 'teal', 'red', 'gold'], 'f-gear': ['chip', 'silver'], 'f-scale': ['gem', 'green'], 'f-frost': ['ice'], 'f-stars': ['meteor', 'gold'], 'f-gems': ['gem', 'red', 'blue', 'green', 'violet'],
    'b-dunes': ['sun', 'sun'], 'b-light': ['wave', 'sky'], 'b-cubes': ['gem', 'violet', 'teal', 'red', 'gold'], 'b-village': ['ice'], 'b-planet': ['planet', 'violet'], 'b-koi': ['wave', 'teal'], 'b-gems': ['gem', 'red', 'blue', 'green', 'violet'], 'b-road': ['city', 'gold'],
    'b-teal': ['drop', 'teal'], 'b-city': ['city', 'gold'], 'b-lilac': ['sakura', 'violet'], 'b-sunset': ['sun', 'sun'], 'b-forest': ['tree', 'green'], 'b-rose': ['rose'], 'b-gold': ['bar', 'gold'], 'b-north': ['moon', 'holo'], 'b-matrix': ['code', 'green'], 'b-lava': ['flame', 'fire'], 'b-waves': ['wave', 'sky'], 'b-meteor': ['meteor', 'gold'], 'b-ridge': ['ridge', 'violet'], 'b-topo': ['pin', 'teal'], 'b-sakura': ['sakura', 'pink'], 'b-sunset2': ['sun', 'sun'], 'b-loading': ['glass', 'green'], 'b-pizza': ['pizza'], 'b-pixel': ['ghost', 'pink'], 'b-web': ['spider', 'silver'], 'b-comic': ['burst'], 'b-glitch': ['bolt', 'cyber'], 'b-garland': ['lamp', 'red', 'gold', 'green', 'blue']
  };
  G.gold2 = G.gold; var CITY = ['#FDE68A', '#3B5B8C', '#22385C'];
  var FL = [[13, 15, 23, .62, -18], [96, 12, 28, .72, 14], [101, 60, 17, .5, -10], [8, 64, 17, .46, 16], [77, 6, 10, .4, 20], [30, 5, 10, .36, -24], [16, 113, 25, .46, 12], [97, 110, 22, .44, -16], [58, 124, 13, .3, 8], [104, 84, 10, .34, -8], [5, 90, 10, .3, 22]];
  W.uzDecoArt = function (id) {
    if (id in memo) return memo[id];
    var t = T[id]; if (!t) return (memo[id] = '');
    var n = 0, s = FL.map(function (q) { var c = t.length > 1 ? G[t[1 + n++ % (t.length - 1)]] : G.gold; if (t[0] === 'city') c = CITY; return '<g opacity="' + q[3] + '" transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[4] + ') scale(' + (q[2] / 48).toFixed(3) + ') translate(-24 -24)">' + M[t[0]].apply(null, c) + '</g>'; }).join('');
    return (memo[id] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="330" height="384" viewBox="0 0 110 128">' + s + '</svg>'));
  };
})();
