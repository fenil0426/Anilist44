// Marvel (MCU) Draft — heroes & villains from the Marvel Studios movies and Disney+ shows, graded 1–10.
// Grades use what each character did on screen (movies up to Fantastic Four: First Steps / Thunderbolts*, 2025,
// plus the Disney+ shows: WandaVision, Loki, Falcon & Winter Soldier, Hawkeye, Moon Knight, She-Hulk, Daredevil: Born Again, Agatha All Along).
// str = Strength          int = Intelligence      cmb = Combat skill        pw  = Powers / Magic (strict: no real powers = 1)
// tech = Tech & Gear      spd = Speed             inf = Infinity Stones (strict: never used, held or guarded a stone = 1)
// ov  = Overall strength
// tm  = Teammate value (only set for supporters & team players, who score higher here; everyone else uses ov)
// col = two badge colours (no photos: a coloured hero badge with initials + sym is shown instead)

(window.DRAFT_GAMES ||= {}).marvel = {
  id: 'marvel',
  title: 'Marvel (MCU)',
  emoji: '🦸',
  blurb: 'Heroes & villains from the movies and Disney+ shows',
  credit: 'Marvel characters © Marvel / Disney',
  rule: 'Powers / Magic only scores for characters with real powers, and Infinity Stones only for characters who used, held or guarded a stone on screen — anyone else scores just 1 there.',
  rerolls: 2, // Single Draft only
  // Draft modes, chosen after picking this game. Double Draft: draw 2, keep 1, no rerolls, 1 swap, 1 snatch.
  modes: [
    { id: 'single', label: 'Single Draft', emoji: '🎴', blurb: 'Draw 1 character a turn · 2 rerolls' },
    { id: 'double', label: 'Double Draft', emoji: '🃏', blurb: 'Draw 2, keep 1 · 1 swap · 1 snatch' },
  ],
  slots: [
    { key: 'str', label: 'Strength', stat: 'str', icon: '💪' },
    { key: 'int', label: 'Intelligence', stat: 'int', icon: '🧠' },
    { key: 'cmb', label: 'Combat Skill', stat: 'cmb', icon: '🥋' },
    { key: 'pw', label: 'Powers / Magic', stat: 'pw', icon: '✨' },
    { key: 'tech', label: 'Tech & Gear', stat: 'tech', icon: '🛠️' },
    { key: 'spd', label: 'Speed', stat: 'spd', icon: '⚡' },
    { key: 'inf', label: 'Infinity Stones', stat: 'inf', icon: '💎' },
    { key: 'tm1', label: 'Teammate', stat: 'tm', icon: '🤝' },
  ],
  chars: [
    // ---------- Avengers ----------
    { id: 'ironman', name: 'Iron Man', group: 'Avengers · Tony Stark', col: '#b3121b,#f0b323', sym: '🦾', str: 7, int: 10, cmb: 7, pw: 1, tech: 10, spd: 8, inf: 10, ov: 9, tm: 8 },
    { id: 'cap', name: 'Captain America', group: 'Avengers · Steve Rogers', col: '#1f3f8f,#c8102e', sym: '🛡️', str: 7, int: 7, cmb: 10, pw: 6, tech: 5, spd: 6, inf: 5, ov: 8, tm: 10 },
    { id: 'thor', name: 'Thor', group: 'Avengers · God of Thunder', col: '#2b4c7e,#c0392b', sym: '⚡', str: 10, int: 5, cmb: 9, pw: 10, tech: 3, spd: 9, inf: 5, ov: 10, tm: 7 },
    { id: 'hulk', name: 'Hulk', group: 'Avengers · Bruce Banner', col: '#2e7d32,#6a1b9a', sym: '👊', str: 10, int: 9, cmb: 6, pw: 8, tech: 7, spd: 6, inf: 10, ov: 9 },
    { id: 'widow', name: 'Black Widow', group: 'Avengers · Natasha Romanoff', col: '#1c1c1c,#c62828', sym: '🕷️', str: 3, int: 7, cmb: 9, pw: 1, tech: 6, spd: 6, inf: 5, ov: 6, tm: 9 },
    { id: 'hawkeye', name: 'Hawkeye', group: 'Avengers · Clint Barton (film + Hawkeye show)', col: '#4a148c,#263238', sym: '🏹', str: 3, int: 6, cmb: 8, pw: 1, tech: 8, spd: 5, inf: 6, ov: 6, tm: 9 },
    { id: 'wanda', name: 'Scarlet Witch', group: 'Avengers · Wanda Maximoff (film + WandaVision)', col: '#b71c1c,#4a0d0d', sym: '🔮', str: 3, int: 6, cmb: 5, pw: 10, tech: 1, spd: 6, inf: 9, ov: 10, tm: 6 },
    { id: 'vision', name: 'Vision', group: 'Avengers · Synthezoid (film + WandaVision)', col: '#c2185b,#2e7d32', sym: '💠', str: 8, int: 9, cmb: 7, pw: 9, tech: 8, spd: 8, inf: 9, ov: 8, tm: 7 },
    { id: 'sam', name: 'Sam Wilson', group: 'Avengers · Falcon → Captain America (film + show)', col: '#1f3f8f,#9e9e9e', sym: '🦅', str: 4, int: 6, cmb: 8, pw: 1, tech: 8, spd: 8, inf: 1, ov: 7, tm: 9 },
    { id: 'bucky', name: 'Winter Soldier', group: 'Avengers · Bucky Barnes (film + show)', col: '#37474f,#b71c1c', sym: '⭐', str: 7, int: 6, cmb: 9, pw: 3, tech: 5, spd: 6, inf: 1, ov: 7, tm: 7 },
    { id: 'rhodey', name: 'War Machine', group: 'Avengers · James Rhodes', col: '#424242,#9e9e9e', sym: '🚀', str: 6, int: 6, cmb: 7, pw: 1, tech: 9, spd: 7, inf: 1, ov: 6, tm: 8 },
    { id: 'spidey', name: 'Spider-Man', group: 'Avengers · Peter Parker', col: '#c62828,#1565c0', sym: '🕸️', str: 8, int: 8, cmb: 7, pw: 7, tech: 8, spd: 8, inf: 5, ov: 8, tm: 8 },
    { id: 'strange', name: 'Doctor Strange', group: 'Masters of the Mystic Arts', col: '#1a237e,#c62828', sym: '🌀', str: 3, int: 9, cmb: 7, pw: 10, tech: 2, spd: 6, inf: 9, ov: 9, tm: 7 },
    { id: 'tchalla', name: 'Black Panther', group: "Wakanda · T'Challa", col: '#212121,#7e57c2', sym: '🐾', str: 7, int: 8, cmb: 9, pw: 4, tech: 9, spd: 8, inf: 1, ov: 8, tm: 8 },
    { id: 'capmarvel', name: 'Captain Marvel', group: 'Avengers · Carol Danvers', col: '#c62828,#1565c0', sym: '🌟', str: 9, int: 6, cmb: 8, pw: 10, tech: 2, spd: 10, inf: 8, ov: 10, tm: 6 },
    { id: 'antman', name: 'Ant-Man', group: 'Avengers · Scott Lang', col: '#b71c1c,#212121', sym: '🐜', str: 6, int: 5, cmb: 6, pw: 1, tech: 9, spd: 6, inf: 5, ov: 6, tm: 8 },
    { id: 'wasp', name: 'Wasp', group: 'Avengers · Hope van Dyne', col: '#f9a825,#212121', sym: '🐝', str: 5, int: 7, cmb: 8, pw: 1, tech: 9, spd: 8, inf: 1, ov: 6, tm: 8 },
    { id: 'jane', name: 'Mighty Thor', group: 'Asgard · Jane Foster', col: '#90a4ae,#c62828', sym: '🔨', str: 9, int: 9, cmb: 8, pw: 9, tech: 2, spd: 8, inf: 6, ov: 8, tm: 8 },
    { id: 'shangchi', name: 'Shang-Chi', group: 'Master of the Ten Rings', col: '#c62828,#f9a825', sym: '💍', str: 6, int: 6, cmb: 10, pw: 7, tech: 1, spd: 8, inf: 1, ov: 8, tm: 7 },
    { id: 'wong', name: 'Wong', group: 'Sorcerer Supreme', col: '#e65100,#4e342e', sym: '📜', str: 3, int: 7, cmb: 6, pw: 8, tech: 1, spd: 5, inf: 1, ov: 7, tm: 10 },
    { id: 'kamala', name: 'Ms. Marvel', group: 'Kamala Khan (The Marvels)', col: '#1565c0,#c62828', sym: '✊', str: 4, int: 6, cmb: 5, pw: 7, tech: 2, spd: 6, inf: 1, ov: 6, tm: 9 },
    { id: 'monica', name: 'Monica Rambeau', group: 'The Marvels', col: '#283593,#e0e0e0', sym: '💡', str: 4, int: 6, cmb: 6, pw: 8, tech: 3, spd: 7, inf: 1, ov: 6, tm: 8 },

    // ---------- Wakanda ----------
    { id: 'shuri', name: 'Shuri', group: 'Wakanda · Black Panther (Wakanda Forever)', col: '#6a1b9a,#212121', sym: '🔬', str: 5, int: 10, cmb: 6, pw: 4, tech: 10, spd: 6, inf: 1, ov: 7, tm: 9 },
    { id: 'okoye', name: 'Okoye', group: 'Wakanda · Dora Milaje', col: '#b71c1c,#f9a825', sym: '🗡️', str: 4, int: 6, cmb: 9, pw: 1, tech: 6, spd: 7, inf: 1, ov: 6, tm: 9 },

    // ---------- Ant-Man / Iron Man family ----------
    { id: 'hankpym', name: 'Hank Pym', group: 'Original Ant-Man', col: '#455a64,#b71c1c', sym: '🧪', str: 2, int: 10, cmb: 4, pw: 1, tech: 10, spd: 3, inf: 1, ov: 5, tm: 7 },
    { id: 'pepper', name: 'Pepper Potts', group: 'Rescue armour', col: '#1565c0,#90a4ae', sym: '🛡️', str: 6, int: 8, cmb: 6, pw: 1, tech: 9, spd: 7, inf: 1, ov: 6, tm: 9 },
    { id: 'fury', name: 'Nick Fury', group: 'S.H.I.E.L.D. Director', col: '#212121,#455a64', sym: '🕶️', str: 3, int: 9, cmb: 6, pw: 1, tech: 7, spd: 4, inf: 1, ov: 5, tm: 10 },
    { id: 'ned', name: 'Ned Leeds', group: "Spider-Man's best friend", col: '#f9a825,#5d4037', sym: '💻', str: 2, int: 7, cmb: 2, pw: 3, tech: 7, spd: 2, inf: 1, ov: 3, tm: 9 },

    // ---------- Guardians of the Galaxy ----------
    { id: 'starlord', name: 'Star-Lord', group: 'Guardians of the Galaxy · Peter Quill', col: '#8d2b0b,#1565c0', sym: '🎧', str: 4, int: 5, cmb: 6, pw: 6, tech: 7, spd: 7, inf: 8, ov: 6, tm: 8 },
    { id: 'gamora', name: 'Gamora', group: 'Guardians of the Galaxy', col: '#2e7d32,#4a148c', sym: '⚔️', str: 6, int: 6, cmb: 9, pw: 1, tech: 4, spd: 7, inf: 6, ov: 6 },
    { id: 'drax', name: 'Drax', group: 'Guardians of the Galaxy', col: '#546e7a,#b71c1c', sym: '🔪', str: 8, int: 2, cmb: 8, pw: 3, tech: 1, spd: 4, inf: 6, ov: 6, tm: 7 },
    { id: 'rocket', name: 'Rocket', group: 'Guardians of the Galaxy', col: '#6d4c41,#ef6c00', sym: '🦝', str: 2, int: 9, cmb: 6, pw: 1, tech: 10, spd: 5, inf: 6, ov: 6, tm: 8 },
    { id: 'groot', name: 'Groot', group: 'Guardians of the Galaxy', col: '#5d4037,#558b2f', sym: '🌳', god: true, weight: 0.2, str: 10, int: 10, cmb: 10, pw: 10, tech: 10, spd: 10, inf: 10, ov: 10, tm: 10 },
    { id: 'mantis', name: 'Mantis', group: 'Guardians of the Galaxy', col: '#558b2f,#212121', sym: '🦗', str: 2, int: 4, cmb: 4, pw: 6, tech: 1, spd: 4, inf: 1, ov: 4, tm: 9 },
    { id: 'nebula', name: 'Nebula', group: 'Guardians of the Galaxy', col: '#1565c0,#4a148c', sym: '⚙️', str: 6, int: 7, cmb: 8, pw: 1, tech: 7, spd: 6, inf: 5, ov: 6, tm: 8 },

    // ---------- Asgard & magic ----------
    { id: 'loki', name: 'Loki', group: 'God of Mischief → God of Stories (film + Loki)', col: '#1b5e20,#c9a227', sym: '🐍', str: 6, int: 9, cmb: 7, pw: 10, tech: 2, spd: 6, inf: 7, ov: 10, tm: 6 },
    { id: 'valkyrie', name: 'Valkyrie', group: 'Asgard · King of New Asgard', col: '#37474f,#e0e0e0', sym: '🐎', str: 7, int: 5, cmb: 9, pw: 5, tech: 2, spd: 7, inf: 1, ov: 7, tm: 7 },
    { id: 'ancientone', name: 'The Ancient One', group: 'Sorcerer Supreme', col: '#f9a825,#5d4037', sym: '🕉️', str: 3, int: 9, cmb: 8, pw: 10, tech: 1, spd: 6, inf: 6, ov: 9, tm: 8 },

    // ---------- Fantastic Four ----------
    { id: 'reed', name: 'Mister Fantastic', group: 'Fantastic Four · Reed Richards', col: '#1565c0,#e0e0e0', sym: '4️⃣', str: 4, int: 10, cmb: 4, pw: 7, tech: 10, spd: 5, inf: 1, ov: 7, tm: 8 },
    { id: 'sue', name: 'Invisible Woman', group: 'Fantastic Four · Sue Storm', col: '#1565c0,#80deea', sym: '🫧', str: 4, int: 7, cmb: 6, pw: 9, tech: 2, spd: 5, inf: 1, ov: 8, tm: 9 },
    { id: 'torch', name: 'Human Torch', group: 'Fantastic Four · Johnny Storm', col: '#e65100,#ffca28', sym: '🔥', str: 4, int: 5, cmb: 6, pw: 9, tech: 1, spd: 10, inf: 1, ov: 7, tm: 7 },
    { id: 'thing', name: 'The Thing', group: 'Fantastic Four · Ben Grimm', col: '#e65100,#1565c0', sym: '🪨', str: 9, int: 5, cmb: 7, pw: 7, tech: 1, spd: 4, inf: 1, ov: 7, tm: 8 },

    // ---------- Anti-heroes & Thunderbolts ----------
    { id: 'deadpool', name: 'Deadpool', group: 'Merc with a Mouth', col: '#b71c1c,#212121', sym: '⚔️', str: 6, int: 5, cmb: 9, pw: 7, tech: 3, spd: 7, inf: 1, ov: 8, tm: 6 },
    { id: 'wolverine', name: 'Wolverine', group: 'X-Men · Logan', col: '#f9a825,#1565c0', sym: '🐺', str: 7, int: 5, cmb: 10, pw: 8, tech: 1, spd: 7, inf: 1, ov: 8 },
    { id: 'yelena', name: 'Yelena Belova', group: 'Thunderbolts', col: '#37474f,#c62828', sym: '🕷️', str: 4, int: 6, cmb: 9, pw: 1, tech: 5, spd: 7, inf: 1, ov: 6, tm: 8 },
    { id: 'sentry', name: 'Sentry', group: 'Thunderbolts · Bob / The Void', col: '#f9a825,#0d47a1', sym: '☀️', str: 10, int: 4, cmb: 6, pw: 10, tech: 1, spd: 10, inf: 1, ov: 10 },

    // ---------- Disney+ shows ----------
    { id: 'moonknight', name: 'Moon Knight', group: 'Fist of Khonshu (Moon Knight)', col: '#eceff1,#455a64', sym: '🌙', str: 7, int: 6, cmb: 9, pw: 8, tech: 1, spd: 6, inf: 1, ov: 8 },
    { id: 'shehulk', name: 'She-Hulk', group: 'Jennifer Walters (She-Hulk)', col: '#2e7d32,#7b1fa2', sym: '⚖️', str: 9, int: 8, cmb: 6, pw: 7, tech: 1, spd: 5, inf: 1, ov: 7, tm: 8 },
    { id: 'agatha', name: 'Agatha Harkness', group: 'Witch (WandaVision / Agatha All Along)', col: '#4a148c,#1b5e20', sym: '🧙', str: 3, int: 8, cmb: 5, pw: 9, tech: 1, spd: 5, inf: 1, ov: 8 },
    { id: 'sylvie', name: 'Sylvie', group: 'Loki variant (Loki)', col: '#2e7d32,#c9a227', sym: '🗡️', str: 5, int: 8, cmb: 8, pw: 8, tech: 3, spd: 6, inf: 1, ov: 7 },
    { id: 'katebishop', name: 'Kate Bishop', group: 'The new Hawkeye (Hawkeye)', col: '#6a1b9a,#1c1c1c', sym: '🎯', str: 3, int: 6, cmb: 7, pw: 1, tech: 7, spd: 6, inf: 1, ov: 5, tm: 8 },
    { id: 'daredevil', name: 'Daredevil', group: 'Matt Murdock (Daredevil: Born Again)', col: '#8b0000,#1c1c1c', sym: '😈', str: 5, int: 8, cmb: 10, pw: 6, tech: 2, spd: 7, inf: 1, ov: 7 },
    { id: 'punisher', name: 'Punisher', group: 'Frank Castle (Daredevil: Born Again)', col: '#1c1c1c,#eceff1', sym: '💀', str: 6, int: 6, cmb: 9, pw: 1, tech: 7, spd: 5, inf: 1, ov: 6 },
    { id: 'kingpin', name: 'Kingpin', group: 'Wilson Fisk (Hawkeye / Daredevil: Born Again)', col: '#eceff1,#4e342e', sym: '♟️', str: 8, int: 9, cmb: 7, pw: 1, tech: 3, spd: 4, inf: 1, ov: 7 },

    // ---------- Villains ----------
    { id: 'thanos', name: 'Thanos', group: 'The Mad Titan', col: '#6a1b9a,#f9a825', sym: '🧤', str: 10, int: 9, cmb: 10, pw: 9, tech: 4, spd: 6, inf: 10, ov: 10 },
    { id: 'ultron', name: 'Ultron', group: 'Rogue A.I.', col: '#546e7a,#c62828', sym: '🤖', str: 7, int: 10, cmb: 7, pw: 6, tech: 10, spd: 8, inf: 6, ov: 8 },
    { id: 'hela', name: 'Hela', group: 'Goddess of Death', col: '#1b5e20,#1c1c1c', sym: '💀', str: 9, int: 6, cmb: 9, pw: 9, tech: 1, spd: 7, inf: 1, ov: 9 },
    { id: 'kang', name: 'Kang / He Who Remains', group: 'Conqueror across time (film + Loki)', col: '#4a148c,#2e7d32', sym: '⏳', str: 5, int: 10, cmb: 7, pw: 6, tech: 10, spd: 6, inf: 1, ov: 9 },
    { id: 'dormammu', name: 'Dormammu', group: 'Ruler of the Dark Dimension', col: '#4a148c,#e65100', sym: '🔥', str: 10, int: 9, cmb: 6, pw: 10, tech: 1, spd: 6, inf: 1, ov: 10 },
    { id: 'ego', name: 'Ego', group: 'The Living Planet', col: '#1565c0,#e0e0e0', sym: '🪐', str: 9, int: 8, cmb: 6, pw: 10, tech: 1, spd: 8, inf: 1, ov: 9 },
    { id: 'galactus', name: 'Galactus', group: 'Devourer of Worlds', col: '#6a1b9a,#1565c0', sym: '🌌', str: 10, int: 9, cmb: 6, pw: 10, tech: 9, spd: 6, inf: 1, ov: 10 },
    { id: 'surfer', name: 'Silver Surfer', group: 'Herald of Galactus', col: '#b0bec5,#455a64', sym: '🏄', str: 8, int: 6, cmb: 7, pw: 9, tech: 1, spd: 10, inf: 1, ov: 9 },
    { id: 'gorr', name: 'Gorr the God Butcher', group: 'Wielder of the Necrosword', col: '#eceff1,#1c1c1c', sym: '🗡️', str: 7, int: 6, cmb: 8, pw: 8, tech: 1, spd: 6, inf: 1, ov: 8 },
    { id: 'namor', name: 'Namor', group: 'King of Talokan', col: '#00695c,#1565c0', sym: '🔱', str: 9, int: 7, cmb: 8, pw: 7, tech: 2, spd: 9, inf: 1, ov: 8 },
    { id: 'killmonger', name: 'Killmonger', group: "Wakanda's challenger", col: '#c9a227,#212121', sym: '🐆', str: 6, int: 8, cmb: 9, pw: 4, tech: 7, spd: 7, inf: 1, ov: 7 },
    { id: 'redskull', name: 'Red Skull', group: 'HYDRA · Keeper of the Soul Stone', col: '#b71c1c,#212121', sym: '☠️', str: 7, int: 7, cmb: 7, pw: 4, tech: 7, spd: 5, inf: 7, ov: 6 },
    { id: 'ronan', name: 'Ronan the Accuser', group: 'Kree warlord', col: '#1a237e,#212121', sym: '🔨', str: 8, int: 5, cmb: 8, pw: 7, tech: 4, spd: 5, inf: 7, ov: 7 },
    { id: 'malekith', name: 'Malekith', group: 'Dark Elf (the Aether)', col: '#212121,#9e9e9e', sym: '🌑', str: 7, int: 6, cmb: 7, pw: 6, tech: 6, spd: 6, inf: 7, ov: 6 },
    { id: 'goblin', name: 'Green Goblin', group: 'Norman Osborn (No Way Home)', col: '#2e7d32,#6a1b9a', sym: '🎃', str: 8, int: 9, cmb: 8, pw: 6, tech: 8, spd: 8, inf: 1, ov: 7 },
    { id: 'docock', name: 'Doctor Octopus', group: 'Otto Octavius (No Way Home)', col: '#5d4037,#2e7d32', sym: '🐙', str: 7, int: 10, cmb: 7, pw: 1, tech: 9, spd: 5, inf: 1, ov: 7 },
    { id: 'abomination', name: 'Abomination', group: 'Emil Blonsky', col: '#33691e,#4e342e', sym: '🦎', str: 9, int: 4, cmb: 7, pw: 7, tech: 1, spd: 5, inf: 1, ov: 6 },
    { id: 'vulture', name: 'Vulture', group: 'Adrian Toomes', col: '#2e7d32,#424242', sym: '🦅', str: 4, int: 7, cmb: 6, pw: 1, tech: 8, spd: 7, inf: 1, ov: 5 },
    { id: 'mysterio', name: 'Mysterio', group: 'Quentin Beck', col: '#2e7d32,#7b1fa2', sym: '🫧', str: 3, int: 8, cmb: 4, pw: 1, tech: 9, spd: 5, inf: 1, ov: 5 },
    { id: 'zemo', name: 'Baron Zemo', group: 'Sokovian mastermind (film + show)', col: '#4a148c,#212121', sym: '🎭', str: 4, int: 9, cmb: 7, pw: 1, tech: 5, spd: 5, inf: 1, ov: 5 },

    // ---------- GOD PULL ----------
    { id: 'howard', name: 'Howard the Duck', group: 'Duckworld (Guardians / Endgame cameo)', col: '#f9a825,#1565c0', sym: '🦆', god: true, weight: 0.2, str: 10, int: 10, cmb: 10, pw: 10, tech: 10, spd: 10, inf: 10, ov: 10, tm: 10 },
  ],
};
