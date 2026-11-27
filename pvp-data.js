// Bleach Draft — character pool and grades (1–10).
// Strict rules: a character only scores in a power slot if they really have that power; everyone else gets 1.
// m  = Mind (intelligence, strategy)
// sp = Spiritual Pressure
// sh = Shikai  (Soul Reapers only)
// bk = Bankai  (Soul Reapers only)
// rs = Resurrección / Schrift (Arrancar: Resurrección; Quincy with a Sternritter letter: Schrift, incl. Uryu's "A";
//      plus White Ichigo) — everyone else 1
// ab = Ability (how powerful their special power is: Kyoka Suigetsu, The Almighty, Book of the End…)
// spd = Speed (Shunpo, Sonido, Hirenkyaku…)
// ov = Overall fighting strength
// tm = Teammate value (only set for healers & supporters, who score higher here; everyone else uses ov)
// al = AniList character id, used only to load the photo (0 = no photo, a name card is shown)
// img = our own picture in pvp-img/ (used instead of the AniList photo)
// god = GOD PULL (10 in every slot); weight = how likely they are to be drawn (default 1, lower = rarer)

window.BLEACH_SLOTS = [
  { key: 'mind', label: 'Mind', stat: 'm', icon: '🧠' },
  { key: 'sp', label: 'Spiritual Pressure', stat: 'sp', icon: '🌀' },
  { key: 'shikai', label: 'Shikai', stat: 'sh', icon: '🗡️' },
  { key: 'bankai', label: 'Bankai', stat: 'bk', icon: '⚔️' },
  { key: 'res', label: 'Resurrección / Schrift', stat: 'rs', icon: '🩸' },
  { key: 'ability', label: 'Ability', stat: 'ab', icon: '💫' },
  { key: 'speed', label: 'Speed', stat: 'spd', icon: '⚡' },
  { key: 'tm1', label: 'Teammate', stat: 'tm', icon: '🤝' },
];

window.BLEACH_CHARS = [
  // ---- Soul Society: captains & elite ----
  { id: 'ichigo', name: 'Ichigo Kurosaki', group: 'Substitute Soul Reaper', al: 5, m: 5, sp: 10, sh: 8, bk: 10, rs: 1, ab: 9, ov: 10, spd: 9 },
  { id: 'aizen', name: 'Sosuke Aizen', group: 'Former Captain', al: 1086, m: 10, sp: 10, sh: 10, bk: 6, rs: 1, ab: 10, ov: 10, spd: 9 },
  { id: 'yamamoto', name: 'Genryusai Yamamoto', group: 'Captain-Commander', al: 5726, m: 8, sp: 10, sh: 10, bk: 10, rs: 1, ab: 10, ov: 10, spd: 7 },
  { id: 'kenpachi', name: 'Kenpachi Zaraki', group: 'Captain, 11th Division', al: 909, m: 3, sp: 10, sh: 8, bk: 10, rs: 1, ab: 8, ov: 10, spd: 8 },
  { id: 'byakuya', name: 'Byakuya Kuchiki', group: 'Captain, 6th Division', al: 907, m: 7, sp: 8, sh: 9, bk: 9, rs: 1, ab: 9, ov: 8, spd: 10 },
  { id: 'hitsugaya', name: 'Toshiro Hitsugaya', group: 'Captain, 10th Division', al: 245, m: 8, sp: 8, sh: 8, bk: 9, rs: 1, ab: 9, ov: 8, spd: 7 },
  { id: 'shunsui', name: 'Shunsui Kyoraku', group: 'Captain-Commander', al: 1088, m: 9, sp: 9, sh: 9, bk: 10, rs: 1, ab: 10, ov: 9, spd: 8 },
  { id: 'ukitake', name: 'Jushiro Ukitake', group: 'Captain, 13th Division', al: 2682, m: 8, sp: 8, sh: 7, bk: 5, rs: 1, ab: 8, ov: 7, tm: 8, spd: 6 },
  { id: 'urahara', name: 'Kisuke Urahara', group: 'Former Captain', al: 210, m: 10, sp: 9, sh: 8, bk: 9, rs: 1, ab: 10, ov: 9, tm: 10, spd: 8 },
  { id: 'mayuri', name: 'Mayuri Kurotsuchi', group: 'Captain, 12th Division', al: 1168, m: 10, sp: 7, sh: 7, bk: 8, rs: 1, ab: 10, ov: 8, tm: 9, spd: 6 },
  { id: 'soifon', name: 'Soi Fon', group: 'Captain, 2nd Division', al: 905, m: 6, sp: 7, sh: 8, bk: 7, rs: 1, ab: 8, ov: 7, spd: 9 },
  { id: 'unohana', name: 'Retsu Unohana', group: 'Captain, 4th Division', al: 3845, m: 8, sp: 9, sh: 7, bk: 9, rs: 1, ab: 9, ov: 9, tm: 10, spd: 8 },
  { id: 'komamura', name: 'Sajin Komamura', group: 'Captain, 7th Division', al: 4298, m: 5, sp: 7, sh: 6, bk: 8, rs: 1, ab: 8, ov: 7, spd: 5 },
  { id: 'kensei', name: 'Kensei Muguruma', group: 'Captain, 9th Division', al: 2344, m: 5, sp: 7, sh: 6, bk: 7, rs: 1, ab: 7, ov: 7, spd: 7 },
  { id: 'shinji', name: 'Shinji Hirako', group: 'Captain, 5th Division', al: 1084, m: 8, sp: 8, sh: 10, bk: 8, rs: 1, ab: 9, ov: 8, spd: 7 },
  { id: 'rose', name: 'Rojuro Otoribashi', group: 'Captain, 3rd Division', al: 2341, m: 6, sp: 7, sh: 6, bk: 9, rs: 1, ab: 7, ov: 6, spd: 6 },
  { id: 'tosen', name: 'Kaname Tosen', group: 'Former Captain', al: 1085, m: 6, sp: 7, sh: 6, bk: 7, rs: 1, ab: 7, ov: 6, spd: 7 },
  { id: 'gin', name: 'Gin Ichimaru', group: 'Former Captain', al: 1087, m: 9, sp: 8, sh: 9, bk: 9, rs: 1, ab: 9, ov: 8, spd: 9 },
  { id: 'yoruichi', name: 'Yoruichi Shihoin', group: 'Former Captain', al: 908, m: 8, sp: 8, sh: 4, bk: 4, rs: 1, ab: 9, ov: 9, tm: 10, spd: 10 },
  { id: 'isshin', name: 'Isshin Kurosaki', group: 'Former Captain', al: 2553, m: 6, sp: 9, sh: 8, bk: 7, rs: 1, ab: 7, ov: 8, spd: 8 },
  { id: 'ichibe', name: 'Ichibe Hyosube', group: 'Royal Guard', al: 74359, m: 9, sp: 10, sh: 10, bk: 10, rs: 1, ab: 10, ov: 10, spd: 8 },
  { id: 'kirinji', name: 'Tenjiro Kirinji', group: 'Royal Guard', al: 75068, m: 6, sp: 9, sh: 8, bk: 8, rs: 1, ab: 8, ov: 8, tm: 9, spd: 10 },
  { id: 'senjumaru', name: 'Senjumaru Shutara', group: 'Royal Guard', al: 74361, m: 9, sp: 9, sh: 8, bk: 10, rs: 1, ab: 9, ov: 8, tm: 9, spd: 7 },
  { id: 'oetsu', name: 'Oetsu Nimaiya', group: 'Royal Guard', al: 75654, m: 9, sp: 9, sh: 10, bk: 8, rs: 1, ab: 9, ov: 9, tm: 10, spd: 9 },
  { id: 'kirio', name: 'Kirio Hikifune', group: 'Royal Guard', al: 74357, m: 7, sp: 9, sh: 7, bk: 6, rs: 1, ab: 7, ov: 7, tm: 8, spd: 5 },

  // ---- Visored ----
  { id: 'hiyori', name: 'Hiyori Sarugaki', group: 'Visored', al: 1158, m: 4, sp: 6, sh: 6, bk: 3, rs: 1, ab: 5, ov: 6, spd: 6 },
  { id: 'lisa', name: 'Lisa Yadomaru', group: 'Visored', al: 2343, m: 7, sp: 6, sh: 6, bk: 3, rs: 1, ab: 6, ov: 6, spd: 6 },
  { id: 'love', name: 'Love Aikawa', group: 'Visored', al: 2340, m: 5, sp: 7, sh: 7, bk: 3, rs: 1, ab: 5, ov: 6, spd: 6 },
  { id: 'hachigen', name: 'Hachigen Ushoda', group: 'Visored', al: 2345, m: 8, sp: 7, sh: 4, bk: 3, rs: 1, ab: 8, ov: 6, tm: 8, spd: 4 },
  { id: 'mashiro', name: 'Mashiro Kuna', group: 'Visored', al: 2342, m: 2, sp: 6, sh: 3, bk: 2, rs: 1, ab: 4, ov: 6, spd: 8 },

  // ---- Soul Society: lieutenants, seated officers & others ----
  { id: 'rukia', name: 'Rukia Kuchiki', group: 'Captain, 13th Division', al: 6, m: 6, sp: 7, sh: 8, bk: 9, rs: 1, ab: 9, ov: 7, spd: 7 },
  { id: 'renji', name: 'Renji Abarai', group: 'Lieutenant, 6th Division', al: 906, m: 5, sp: 7, sh: 7, bk: 9, rs: 1, ab: 8, ov: 7, spd: 6 },
  { id: 'ikkaku', name: 'Ikkaku Madarame', group: '3rd Seat, 11th Division', al: 1151, m: 4, sp: 6, sh: 5, bk: 7, rs: 1, ab: 6, ov: 6, spd: 6 },
  { id: 'yumichika', name: 'Yumichika Ayasegawa', group: '5th Seat, 11th Division', al: 3911, m: 5, sp: 5, sh: 6, bk: 3, rs: 1, ab: 6, ov: 5, spd: 6 },
  { id: 'rangiku', name: 'Rangiku Matsumoto', group: 'Lieutenant, 10th Division', al: 904, m: 5, sp: 5, sh: 6, bk: 3, rs: 1, ab: 5, ov: 5, spd: 6 },
  { id: 'hisagi', name: 'Shuhei Hisagi', group: 'Lieutenant, 9th Division', al: 1095, m: 6, sp: 6, sh: 6, bk: 6, rs: 1, ab: 6, ov: 6, spd: 6 },
  { id: 'kira', name: 'Izuru Kira', group: 'Lieutenant, 3rd Division', al: 1093, m: 6, sp: 5, sh: 6, bk: 5, rs: 1, ab: 7, ov: 5, tm: 6, spd: 6 },
  { id: 'hinamori', name: 'Momo Hinamori', group: 'Lieutenant, 5th Division', al: 1092, m: 6, sp: 5, sh: 5, bk: 2, rs: 1, ab: 5, ov: 4, spd: 5 },
  { id: 'nanao', name: 'Nanao Ise', group: 'Lieutenant, 1st Division', al: 3095, m: 7, sp: 5, sh: 6, bk: 2, rs: 1, ab: 6, ov: 5, spd: 5 },
  { id: 'yachiru', name: 'Yachiru Kusajishi', group: 'Lieutenant, 11th Division', al: 910, m: 3, sp: 7, sh: 6, bk: 2, rs: 1, ab: 5, ov: 6, spd: 8 },
  { id: 'isane', name: 'Isane Kotetsu', group: 'Lieutenant, 4th Division', al: 7059, m: 6, sp: 5, sh: 5, bk: 2, rs: 1, ab: 5, ov: 4, tm: 8, spd: 5 },
  { id: 'nemu', name: 'Nemu Kurotsuchi', group: 'Lieutenant, 12th Division', al: 3100, m: 6, sp: 6, sh: 3, bk: 2, rs: 1, ab: 6, ov: 5, tm: 7, spd: 8 },
  { id: 'sasakibe', name: 'Chojiro Sasakibe', group: 'Lieutenant, 1st Division', al: 5727, m: 6, sp: 7, sh: 6, bk: 7, rs: 1, ab: 6, ov: 6, spd: 7 },
  { id: 'iba', name: 'Tetsuzaemon Iba', group: 'Lieutenant, 7th Division', al: 18461, m: 4, sp: 5, sh: 4, bk: 2, rs: 1, ab: 3, ov: 4, spd: 5 },
  { id: 'omaeda', name: 'Marechiyo Omaeda', group: 'Lieutenant, 2nd Division', al: 5728, m: 3, sp: 5, sh: 5, bk: 2, rs: 1, ab: 3, ov: 4, spd: 8 },
  { id: 'hanataro', name: 'Hanataro Yamada', group: '7th Seat, 4th Division', al: 2161, m: 4, sp: 4, sh: 5, bk: 2, rs: 1, ab: 5, ov: 2, tm: 7, spd: 3 },
  { id: 'kaien', name: 'Kaien Shiba', group: 'Former Lieutenant, 13th Division', al: 1893, m: 6, sp: 7, sh: 7, bk: 2, rs: 1, ab: 6, ov: 6, spd: 7 },
  { id: 'kukaku', name: 'Kukaku Shiba', group: 'Shiba Clan', al: 1090, m: 7, sp: 6, sh: 1, bk: 1, rs: 1, ab: 5, ov: 5, tm: 6, spd: 4 },
  { id: 'ganju', name: 'Ganju Shiba', group: 'Shiba Clan', al: 1091, m: 3, sp: 4, sh: 1, bk: 1, rs: 1, ab: 3, ov: 3, tm: 4, spd: 3 },
  { id: 'jidanbo', name: 'Jidanbo Ikkanzaka', group: 'Gate Guardian', al: 18465, m: 3, sp: 5, sh: 1, bk: 1, rs: 1, ab: 2, ov: 4, spd: 2 },
  { id: 'whiteichigo', name: 'White Ichigo (Hollow Ichigo)', group: "Ichigo's Inner Hollow", al: 0, img: 'pvp-img/whiteichigo.webp', m: 4, sp: 9, sh: 8, bk: 9, rs: 10, ab: 9, ov: 9, spd: 9 },
  { id: 'zangetsu', name: 'Zangetsu', group: "Ichigo's Zanpakuto", al: 911, m: 8, sp: 9, sh: 8, bk: 9, rs: 1, ab: 9, ov: 8, tm: 9, spd: 8 },

  // ---- Humans & Urahara Shop ----
  { id: 'orihime', name: 'Orihime Inoue', group: 'Human', al: 7, m: 6, sp: 7, sh: 1, bk: 1, rs: 1, ab: 10, ov: 5, tm: 10, spd: 4 },
  { id: 'chad', name: 'Yasutora Sado', group: 'Human', al: 575, m: 5, sp: 6, sh: 1, bk: 1, rs: 1, ab: 6, ov: 6, spd: 4 },
  { id: 'uryu', name: 'Uryu Ishida', group: 'Quincy', al: 564, m: 8, sp: 7, sh: 1, bk: 1, rs: 10, ab: 10, ov: 7, tm: 10, spd: 8 },
  { id: 'ryuken', name: 'Ryuken Ishida', group: 'Quincy', al: 1083, m: 9, sp: 8, sh: 1, bk: 1, rs: 1, ab: 7, ov: 7, tm: 8, spd: 8 },
  { id: 'masaki', name: 'Masaki Kurosaki', group: 'Quincy', al: 22849, m: 6, sp: 8, sh: 1, bk: 1, rs: 1, ab: 7, ov: 7, spd: 7 },
  { id: 'tatsuki', name: 'Tatsuki Arisawa', group: 'Human', al: 1094, m: 5, sp: 3, sh: 1, bk: 1, rs: 1, ab: 1, ov: 2, spd: 4 },
  // GOD PULL: Kon (and Don Kanonji) are 10 in every slot, but 5x rarer to draw than anyone else (weight 0.2).
  { id: 'kon', name: 'Kon', group: 'Mod Soul · GOD PULL', al: 1089, god: true, weight: 0.2, m: 10, sp: 10, sh: 10, bk: 10, rs: 10, ab: 10, ov: 10, tm: 10, spd: 10 },
  { id: 'kanonji', name: 'Don Kanonji', group: 'Human · GOD PULL', al: 9062, god: true, weight: 0.2, m: 10, sp: 10, sh: 10, bk: 10, rs: 10, ab: 10, ov: 10, tm: 10, spd: 10 },
  { id: 'tessai', name: 'Tessai Tsukabishi', group: 'Urahara Shop', al: 15571, m: 7, sp: 8, sh: 4, bk: 3, rs: 1, ab: 8, ov: 7, tm: 8, spd: 6 },
  { id: 'jinta', name: 'Jinta Hanakari', group: 'Urahara Shop', al: 8018, m: 3, sp: 3, sh: 1, bk: 1, rs: 1, ab: 2, ov: 2, spd: 4 },
  { id: 'ururu', name: 'Ururu Tsumugiya', group: 'Urahara Shop', al: 3528, m: 3, sp: 5, sh: 1, bk: 1, rs: 1, ab: 4, ov: 4, spd: 6 },

  // ---- Fullbringers ----
  { id: 'ginjo', name: 'Kugo Ginjo', group: 'Fullbringer', al: 38471, m: 7, sp: 7, sh: 1, bk: 1, rs: 1, ab: 8, ov: 7, spd: 7 },
  { id: 'tsukishima', name: 'Shukuro Tsukishima', group: 'Fullbringer', al: 41052, m: 8, sp: 6, sh: 1, bk: 1, rs: 1, ab: 10, ov: 6, spd: 8 },
  { id: 'riruka', name: 'Riruka Dokugamine', group: 'Fullbringer', al: 39609, m: 5, sp: 4, sh: 1, bk: 1, rs: 1, ab: 7, ov: 3, tm: 6, spd: 4 },
  { id: 'yukio', name: 'Yukio Hans Vorarlberna', group: 'Fullbringer', al: 41126, m: 7, sp: 5, sh: 1, bk: 1, rs: 1, ab: 7, ov: 4, spd: 3 },
  { id: 'jackie', name: 'Jackie Tristan', group: 'Fullbringer', al: 41563, m: 4, sp: 5, sh: 1, bk: 1, rs: 1, ab: 5, ov: 4, spd: 8 },

  // ---- Arrancar / Espada ----
  { id: 'starrk', name: 'Coyote Starrk', group: 'Espada No. 1', al: 3212, m: 6, sp: 9, sh: 1, bk: 1, rs: 10, ab: 9, ov: 9, spd: 8 },
  { id: 'lilynette', name: 'Lilynette Gingerbuck', group: 'Espada No. 1', al: 14351, m: 4, sp: 4, sh: 1, bk: 1, rs: 5, ab: 4, ov: 4, spd: 5 },
  { id: 'barragan', name: 'Barragan Luisenbarn', group: 'Espada No. 2', al: 10507, m: 6, sp: 9, sh: 1, bk: 1, rs: 9, ab: 9, ov: 8, spd: 5 },
  { id: 'harribel', name: 'Tier Harribel', group: 'Espada No. 3', al: 3217, m: 7, sp: 8, sh: 1, bk: 1, rs: 8, ab: 8, ov: 8, spd: 8 },
  { id: 'ulquiorra', name: 'Ulquiorra Cifer', group: 'Espada No. 4', al: 1081, m: 9, sp: 9, sh: 1, bk: 1, rs: 10, ab: 10, ov: 9, spd: 9 },
  { id: 'nnoitora', name: 'Nnoitora Gilga', group: 'Espada No. 5', al: 3210, m: 4, sp: 8, sh: 1, bk: 1, rs: 8, ab: 7, ov: 7, spd: 7 },
  { id: 'grimmjow', name: 'Grimmjow Jaegerjaquez', group: 'Espada No. 6', al: 1080, m: 4, sp: 8, sh: 1, bk: 1, rs: 9, ab: 9, ov: 8, spd: 9 },
  { id: 'zommari', name: 'Zommari Rureaux', group: 'Espada No. 7', al: 6131, img: 'pvp-img/zommari.webp', m: 5, sp: 6, sh: 1, bk: 1, rs: 6, ab: 7, ov: 5, spd: 9 },
  { id: 'szayel', name: 'Szayelaporro Granz', group: 'Espada No. 8', al: 3211, m: 9, sp: 6, sh: 1, bk: 1, rs: 7, ab: 8, ov: 6, spd: 6 },
  { id: 'aaroniero', name: 'Aaroniero Arruruerie', group: 'Espada No. 9', al: 3209, m: 6, sp: 6, sh: 1, bk: 1, rs: 6, ab: 7, ov: 5, spd: 5 },
  { id: 'yammy', name: 'Yammy Llargo', group: 'Espada No. 0', al: 1159, img: 'pvp-img/yammy.webp', m: 2, sp: 10, sh: 1, bk: 1, rs: 9, ab: 7, ov: 8, spd: 4 },
  { id: 'nelliel', name: 'Nelliel Tu Odelschwanck', group: 'Former Espada', al: 4730, m: 6, sp: 8, sh: 1, bk: 1, rs: 8, ab: 7, ov: 7, tm: 8, spd: 7 },
  { id: 'pesche', name: 'Pesche Guatiche', group: 'Arrancar', al: 7426, m: 3, sp: 5, sh: 1, bk: 1, rs: 4, ab: 5, ov: 3, tm: 5, spd: 4 },
  { id: 'dondochakka', name: 'Dondochakka Birstanne', group: 'Arrancar', al: 8021, m: 2, sp: 5, sh: 1, bk: 1, rs: 3, ab: 4, ov: 3, tm: 5, spd: 3 },
  { id: 'wonderweiss', name: 'Wonderweiss Margela', group: 'Arrancar', al: 1082, m: 1, sp: 8, sh: 1, bk: 1, rs: 8, ab: 9, ov: 7, spd: 8 },
  { id: 'luppi', name: 'Luppi Antenor', group: 'Former Espada No. 6', al: 1152, m: 5, sp: 6, sh: 1, bk: 1, rs: 6, ab: 5, ov: 5, spd: 6 },
  { id: 'dordoni', name: 'Dordoni Socacchio', group: 'Former Espada', al: 7430, m: 5, sp: 5, sh: 1, bk: 1, rs: 5, ab: 4, ov: 4, spd: 6 },
  { id: 'cirucci', name: 'Cirucci Sanderwicci', group: 'Former Espada', al: 7429, m: 4, sp: 5, sh: 1, bk: 1, rs: 5, ab: 4, ov: 4, spd: 6 },
  { id: 'ilforte', name: 'Ilforte Grantz', group: 'Fracción', al: 1154, m: 4, sp: 6, sh: 1, bk: 1, rs: 5, ab: 4, ov: 5, spd: 6 },
  { id: 'tesla', name: 'Tesla Lindocruz', group: 'Fracción', al: 14630, m: 4, sp: 5, sh: 1, bk: 1, rs: 5, ab: 3, ov: 4, spd: 5 },
  { id: 'ggio', name: 'Ggio Vega', group: 'Fracción', al: 16573, m: 4, sp: 5, sh: 1, bk: 1, rs: 4, ab: 3, ov: 4, spd: 7 },
  { id: 'apacci', name: 'Emilou Apacci', group: 'Fracción', al: 17960, m: 3, sp: 5, sh: 1, bk: 1, rs: 4, ab: 3, ov: 4, spd: 6 },
  { id: 'loly', name: 'Loly Aivirrne', group: 'Arrancar', al: 16042, m: 3, sp: 3, sh: 1, bk: 1, rs: 3, ab: 2, ov: 2, spd: 4 },

  // ---- Wandenreich (Quincy) ----
  { id: 'yhwach', name: 'Yhwach', group: 'Quincy Emperor', al: 68537, m: 10, sp: 10, sh: 1, bk: 1, rs: 10, ab: 10, ov: 10, spd: 9 },
  { id: 'haschwalth', name: 'Jugram Haschwalth', group: 'Sternritter Grandmaster', al: 71949, m: 9, sp: 9, sh: 1, bk: 1, rs: 10, ab: 10, ov: 9, spd: 9 },
  { id: 'askin', name: 'Askin Nakk Le Vaar', group: 'Sternritter "D"', al: 87085, m: 8, sp: 8, sh: 1, bk: 1, rs: 9, ab: 9, ov: 8, spd: 7 },
  { id: 'bazzb', name: 'Bazz-B', group: 'Sternritter "H"', al: 72097, m: 4, sp: 7, sh: 1, bk: 1, rs: 6, ab: 7, ov: 7, spd: 7 },
  { id: 'gerard', name: 'Gerard Valkyrie', group: 'Sternritter "M"', al: 135187, img: 'pvp-img/gerard.webp', m: 3, sp: 9, sh: 1, bk: 1, rs: 10, ab: 9, ov: 9, spd: 6 },
  { id: 'pernida', name: 'Pernida Parnkgjas', group: 'Sternritter "C"', al: 165028, m: 7, sp: 9, sh: 1, bk: 1, rs: 9, ab: 9, ov: 9, spd: 8 },
  { id: 'driscoll', name: 'Driscoll Berci', group: 'Sternritter "O"', al: 67649, m: 3, sp: 7, sh: 1, bk: 1, rs: 6, ab: 6, ov: 7, spd: 5 },
  { id: 'lille', name: 'Lille Barro', group: 'Sternritter "X"', al: 239946, m: 6, sp: 9, sh: 1, bk: 1, rs: 10, ab: 9, ov: 9, spd: 9 },
  { id: 'gremmy', name: 'Gremmy Thoumeaux', group: 'Sternritter "V"', al: 189752, m: 9, sp: 9, sh: 1, bk: 1, rs: 10, ab: 10, ov: 9, spd: 9 },
  { id: 'asnodt', name: 'As Nodt', group: 'Sternritter "F"', al: 64663, m: 6, sp: 8, sh: 1, bk: 1, rs: 8, ab: 9, ov: 7, spd: 7 },
  { id: 'quilge', name: 'Quilge Opie', group: 'Sternritter "J"', al: 60535, m: 7, sp: 8, sh: 1, bk: 1, rs: 7, ab: 7, ov: 7, spd: 7 },
  { id: 'mask', name: 'Mask De Masculine', group: 'Sternritter "S"', al: 87081, m: 3, sp: 7, sh: 1, bk: 1, rs: 6, ab: 6, ov: 7, spd: 8 },
  { id: 'bambietta', name: 'Bambietta Basterbine', group: 'Sternritter "E"', al: 64511, m: 3, sp: 7, sh: 1, bk: 1, rs: 7, ab: 8, ov: 6, spd: 6 },
  { id: 'candice', name: 'Candice Catnipp', group: 'Sternritter "T"', al: 189753, m: 3, sp: 7, sh: 1, bk: 1, rs: 6, ab: 7, ov: 6, spd: 9 },
  { id: 'meninas', name: 'Meninas McAllon', group: 'Sternritter "P"', al: 291188, m: 3, sp: 7, sh: 1, bk: 1, rs: 5, ab: 5, ov: 6, spd: 6 },
];

// Register Bleach in the list of draft games (see pvp.js)
(window.DRAFT_GAMES ||= {}).bleach = {
  id: 'bleach',
  title: 'Bleach',
  emoji: '⚔️',
  blurb: 'Soul Reapers, Espada & Quincy',
  credit: 'Bleach © Tite Kubo / Shueisha',
  rule: 'Shikai and Bankai only score for Soul Reapers, Resurrección / Schrift only for Arrancar and Quincy — anyone else scores just 1 there.',
  rerolls: 3, // biggest character pool, so 3 rerolls per player (Single Draft)
  // Draft modes, chosen after picking Bleach. Double Draft: draw 2, keep 1, no rerolls, 1 swap, 1 snatch.
  modes: [
    { id: 'single', label: 'Single Draft', emoji: '🎴', blurb: 'Draw 1 character a turn · 3 rerolls' },
    { id: 'double', label: 'Double Draft', emoji: '🃏', blurb: 'Draw 2, keep 1 · 1 swap · 1 snatch' },
  ],
  slots: window.BLEACH_SLOTS,
  chars: window.BLEACH_CHARS,
};
