// Jujutsu Kaisen Draft — character pool and grades (1–10).
// Grades use the WHOLE manga (to the final chapter), e.g. Yuji's Shrine, Blood Manipulation and Domain, Higuruma's RCT.
// Strict rules: a character only scores in a power slot if they really have that power; everyone else gets 1.
// m   = Mind (intelligence, strategy)
// ce  = Cursed Energy (amount and control; Heavenly Restriction users with zero cursed energy get 1)
// ct  = Cursed Technique (innate technique only — no technique = 1)
// de  = Domain Expansion (only if they've shown a domain)
// ph  = Physical strength & combat
// rct = Reverse Cursed Technique (only if they can use it)
// ov  = Overall fighting strength
// tm  = Teammate value (only set for healers & supporters, who score higher here; everyone else uses ov)
// al  = AniList character id, used only to load the photo

(window.DRAFT_GAMES ||= {}).jjk = {
  id: 'jjk',
  title: 'Jujutsu Kaisen',
  emoji: '🤞',
  blurb: 'Sorcerers & curses',
  credit: 'Jujutsu Kaisen © Gege Akutami / Shueisha',
  rule: 'Cursed Technique, Domain Expansion and Reverse Cursed Technique only score if the character really has them — anyone else scores just 1 there.',
  rerolls: 1, // Single Draft only
  // Draft modes, chosen after picking this game. Double Draft: draw 2, keep 1, no rerolls, 1 swap, 1 snatch.
  modes: [
    { id: 'single', label: 'Single Draft', emoji: '🎴', blurb: 'Draw 1 character a turn · 1 reroll' },
    { id: 'double', label: 'Double Draft', emoji: '🃏', blurb: 'Draw 2, keep 1 · 1 swap · 1 snatch' },
  ],
  slots: [
    { key: 'mind', label: 'Mind', stat: 'm', icon: '🧠' },
    { key: 'ce', label: 'Cursed Energy', stat: 'ce', icon: '🔵' },
    { key: 'ct', label: 'Cursed Technique', stat: 'ct', icon: '🌀' },
    { key: 'domain', label: 'Domain Expansion', stat: 'de', icon: '🏯' },
    { key: 'phys', label: 'Physical', stat: 'ph', icon: '👊' },
    { key: 'rct', label: 'Reverse Cursed Technique', stat: 'rct', icon: '💚' },
    { key: 'tm1', label: 'Teammate 1', stat: 'tm', icon: '🤝' },
    { key: 'tm2', label: 'Teammate 2', stat: 'tm', icon: '🤝' },
  ],
  chars: [
    // ---- Tokyo Jujutsu High ----
    { id: 'gojo', name: 'Satoru Gojo', group: 'Special Grade Sorcerer', al: 127691, m: 9, ce: 10, ct: 10, de: 10, ph: 9, rct: 10, ov: 10 },
    { id: 'yuji', name: 'Yuji Itadori', group: 'Tokyo Jujutsu High, 1st Year', al: 127212, m: 6, ce: 9, ct: 9, de: 9, ph: 10, rct: 9, ov: 10 },
    { id: 'megumi', name: 'Megumi Fushiguro', group: 'Tokyo Jujutsu High, 1st Year', al: 126635, m: 8, ce: 7, ct: 9, de: 6, ph: 6, rct: 1, ov: 7 },
    { id: 'nobara', name: 'Nobara Kugisaki', group: 'Tokyo Jujutsu High, 1st Year', al: 133700, m: 6, ce: 6, ct: 8, de: 1, ph: 6, rct: 1, ov: 6 },
    { id: 'maki', name: 'Maki Zenin', group: 'Tokyo Jujutsu High, 2nd Year', al: 134167, m: 7, ce: 1, ct: 1, de: 1, ph: 10, rct: 1, ov: 9 },
    { id: 'toge', name: 'Toge Inumaki', group: 'Tokyo Jujutsu High, 2nd Year', al: 157115, m: 5, ce: 6, ct: 8, de: 1, ph: 5, rct: 1, ov: 6 },
    { id: 'panda', name: 'Panda', group: 'Tokyo Jujutsu High, 2nd Year', al: 137974, m: 5, ce: 6, ct: 4, de: 1, ph: 8, rct: 1, ov: 6 },
    { id: 'yuta', name: 'Yuta Okkotsu', group: 'Special Grade Sorcerer', al: 129571, m: 8, ce: 10, ct: 10, de: 9, ph: 8, rct: 10, ov: 10 },
    { id: 'hakari', name: 'Kinji Hakari', group: 'Tokyo Jujutsu High, 3rd Year', al: 197584, m: 6, ce: 9, ct: 8, de: 10, ph: 8, rct: 9, ov: 9 },
    { id: 'kirara', name: 'Kirara Hoshi', group: 'Tokyo Jujutsu High, 3rd Year', al: 243828, m: 6, ce: 6, ct: 7, de: 1, ph: 4, rct: 1, ov: 5 },
    { id: 'nanami', name: 'Kento Nanami', group: 'Grade 1 Sorcerer', al: 133704, m: 8, ce: 7, ct: 7, de: 1, ph: 8, rct: 1, ov: 8 },
    { id: 'shoko', name: 'Shoko Ieiri', group: 'Tokyo Jujutsu High Doctor', al: 158154, m: 9, ce: 5, ct: 1, de: 1, ph: 3, rct: 10, ov: 4, tm: 10 },
    { id: 'yaga', name: 'Masamichi Yaga', group: 'Tokyo Jujutsu High Principal', al: 189237, m: 7, ce: 6, ct: 6, de: 1, ph: 6, rct: 1, ov: 5, tm: 6 },
    { id: 'ino', name: 'Takuma Ino', group: 'Grade 2 Sorcerer', al: 157865, m: 5, ce: 5, ct: 6, de: 1, ph: 5, rct: 1, ov: 5, tm: 6 },
    { id: 'kusakabe', name: 'Atsuya Kusakabe', group: 'Grade 1 Sorcerer', al: 205234, m: 7, ce: 6, ct: 1, de: 1, ph: 7, rct: 1, ov: 6, tm: 7 },
    { id: 'meimei', name: 'Mei Mei', group: 'Grade 1 Sorcerer', al: 157215, m: 8, ce: 7, ct: 7, de: 1, ph: 7, rct: 1, ov: 7 },
    { id: 'uiui', name: 'Ui Ui', group: "Mei Mei's Brother", al: 217290, m: 6, ce: 6, ct: 7, de: 1, ph: 3, rct: 1, ov: 4, tm: 7 },
    { id: 'yuki', name: 'Yuki Tsukumo', group: 'Special Grade Sorcerer', al: 196502, m: 8, ce: 10, ct: 10, de: 1, ph: 8, rct: 1, ov: 9 },

    // ---- Kyoto Jujutsu High ----
    { id: 'todo', name: 'Aoi Todo', group: 'Kyoto Jujutsu High, 3rd Year', al: 137975, m: 9, ce: 8, ct: 8, de: 1, ph: 9, rct: 1, ov: 8, tm: 9 },
    { id: 'mai', name: 'Mai Zenin', group: 'Kyoto Jujutsu High, 2nd Year', al: 134168, m: 5, ce: 4, ct: 5, de: 1, ph: 5, rct: 1, ov: 4 },
    { id: 'miwa', name: 'Kasumi Miwa', group: 'Kyoto Jujutsu High, 2nd Year', al: 156848, m: 3, ce: 4, ct: 1, de: 1, ph: 4, rct: 1, ov: 3 },
    { id: 'kamo', name: 'Noritoshi Kamo', group: 'Kyoto Jujutsu High, 3rd Year', al: 157866, m: 7, ce: 7, ct: 7, de: 1, ph: 6, rct: 1, ov: 6 },
    { id: 'momo', name: 'Momo Nishimiya', group: 'Kyoto Jujutsu High, 3rd Year', al: 157868, m: 5, ce: 5, ct: 5, de: 1, ph: 3, rct: 1, ov: 4 },
    { id: 'muta', name: 'Kokichi Muta (Mechamaru)', group: 'Kyoto Jujutsu High, 2nd Year', al: 210154, m: 8, ce: 8, ct: 7, de: 1, ph: 5, rct: 1, ov: 6, tm: 7 },
    { id: 'utahime', name: 'Utahime Iori', group: 'Kyoto Jujutsu High Teacher', al: 157864, m: 7, ce: 5, ct: 6, de: 1, ph: 4, rct: 1, ov: 4, tm: 7 },
    { id: 'gakuganji', name: 'Yoshinobu Gakuganji', group: 'Kyoto Jujutsu High Principal', al: 157867, m: 7, ce: 7, ct: 6, de: 1, ph: 6, rct: 1, ov: 6 },

    // ---- Zenin Clan & others ----
    { id: 'naobito', name: 'Naobito Zenin', group: 'Zenin Clan Head', al: 188432, m: 6, ce: 8, ct: 8, de: 1, ph: 8, rct: 1, ov: 7 },
    { id: 'naoya', name: 'Naoya Zenin', group: 'Zenin Clan', al: 208204, m: 5, ce: 7, ct: 8, de: 7, ph: 8, rct: 1, ov: 7 },
    { id: 'toji', name: 'Toji Fushiguro', group: 'Sorcerer Killer', al: 162722, m: 8, ce: 1, ct: 1, de: 1, ph: 10, rct: 1, ov: 10 },
    { id: 'geto', name: 'Suguru Geto', group: 'Special Grade Curse User', al: 133699, m: 9, ce: 9, ct: 9, de: 1, ph: 7, rct: 1, ov: 9 },
    { id: 'junpei', name: 'Junpei Yoshino', group: 'High School Student', al: 157214, m: 4, ce: 4, ct: 5, de: 1, ph: 3, rct: 1, ov: 3 },
    { id: 'choso', name: 'Choso', group: 'Death Painting Womb', al: 157116, m: 7, ce: 8, ct: 9, de: 1, ph: 7, rct: 1, ov: 8 },

    // ---- Culling Game ----
    { id: 'higuruma', name: 'Hiromi Higuruma', group: 'Culling Game Player', al: 248818, m: 9, ce: 7, ct: 9, de: 9, ph: 6, rct: 7, ov: 8, tm: 9 },
    { id: 'kashimo', name: 'Hajime Kashimo', group: 'Culling Game Player', al: 248143, m: 6, ce: 9, ct: 9, de: 1, ph: 9, rct: 1, ov: 9 },
    { id: 'takaba', name: 'Fumihiko Takaba', group: 'Culling Game Player', al: 280467, m: 5, ce: 6, ct: 9, de: 1, ph: 5, rct: 1, ov: 6 },
    { id: 'uro', name: 'Takako Uro', group: 'Culling Game Player', al: 283136, m: 6, ce: 7, ct: 8, de: 1, ph: 6, rct: 1, ov: 7 },
    { id: 'ishigori', name: 'Ryu Ishigori', group: 'Culling Game Player', al: 280468, m: 4, ce: 9, ct: 8, de: 1, ph: 7, rct: 1, ov: 8 },
    { id: 'yorozu', name: 'Yorozu', group: 'Culling Game Player', al: 306195, m: 7, ce: 8, ct: 9, de: 9, ph: 7, rct: 1, ov: 8 },
    { id: 'reggie', name: 'Reggie Star', group: 'Culling Game Player', al: 306194, m: 6, ce: 5, ct: 6, de: 1, ph: 5, rct: 1, ov: 5 },
    { id: 'charles', name: 'Charles Bernard', group: 'Culling Game Player', al: 274304, m: 4, ce: 5, ct: 7, de: 1, ph: 5, rct: 1, ov: 5 },
    { id: 'hana', name: 'Hana Kurusu (Angel)', group: 'Culling Game Player', al: 220724, m: 7, ce: 8, ct: 9, de: 1, ph: 3, rct: 1, ov: 7, tm: 9 },

    // ---- Curses & villains ----
    { id: 'sukuna', name: 'Ryomen Sukuna', group: 'King of Curses', al: 133701, m: 10, ce: 10, ct: 10, de: 10, ph: 10, rct: 10, ov: 10 },
    { id: 'kenjaku', name: 'Kenjaku', group: 'Ancient Sorcerer', al: 289584, m: 10, ce: 9, ct: 9, de: 9, ph: 6, rct: 9, ov: 9 },
    { id: 'uraume', name: 'Uraume', group: "Sukuna's Servant", al: 210830, m: 8, ce: 9, ct: 9, de: 1, ph: 6, rct: 1, ov: 8, tm: 9 },
    { id: 'mahito', name: 'Mahito', group: 'Special Grade Curse', al: 133702, m: 8, ce: 8, ct: 9, de: 9, ph: 6, rct: 1, ov: 8 },
    { id: 'jogo', name: 'Jogo', group: 'Special Grade Curse', al: 156991, m: 5, ce: 9, ct: 8, de: 9, ph: 6, rct: 1, ov: 8 },
    { id: 'hanami', name: 'Hanami', group: 'Special Grade Curse', al: 172743, m: 6, ce: 8, ct: 7, de: 1, ph: 8, rct: 1, ov: 7 },
    { id: 'dagon', name: 'Dagon', group: 'Special Grade Curse', al: 204383, m: 4, ce: 8, ct: 7, de: 9, ph: 5, rct: 1, ov: 7 },
    { id: 'rika', name: 'Rika Orimoto', group: 'Queen of Curses', al: 208533, m: 2, ce: 10, ct: 9, de: 1, ph: 9, rct: 1, ov: 9 },
    { id: 'mahoraga', name: 'Mahoraga', group: 'Ten Shadows Shikigami', al: 319339, m: 3, ce: 9, ct: 10, de: 1, ph: 10, rct: 1, ov: 10 },
    { id: 'tengen', name: 'Tengen', group: 'Immortal Barrier Master', al: 217291, m: 10, ce: 9, ct: 8, de: 1, ph: 2, rct: 1, ov: 5, tm: 8 },
  ],
};
