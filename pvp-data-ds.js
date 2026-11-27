// Demon Slayer Draft — character pool and grades (1–10).
// Grades use the WHOLE manga (to the final chapter), e.g. Tanjiro's full Sun Breathing, Zenitsu's 7th Form, Genya eating Kokushibo.
// Strict rules: a character only scores in a power slot if they really have that power; everyone else gets 1.
// m   = Mind (intelligence, strategy)
// br  = Breathing Style (only Breathing users — includes Kokushibo's Moon and Kaigaku's Thunder)
// sw  = Swordsmanship (only fighters who use a blade; Gyomei's flail & axe and Gyutaro's sickles count)
// bda = Blood Demon Art (demons only — includes Nezuko, Tamayo, Yushiro, and Genya, who borrows demon powers by eating them)
// spd = Speed
// mk  = Demon Slayer Mark (only those who awakened it)
// ov  = Overall fighting strength
// tm  = Teammate value (only set for healers & supporters, who score higher here; everyone else uses ov)
// al  = AniList character id, used only to load the photo

(window.DRAFT_GAMES ||= {}).ds = {
  id: 'ds',
  title: 'Demon Slayer',
  emoji: '🔥',
  blurb: 'Demon Slayers & demons',
  credit: 'Demon Slayer © Koyoharu Gotouge / Shueisha',
  rule: 'Breathing Style, Swordsmanship, Blood Demon Art and the Mark only score if the character really has them — anyone else scores just 1 there.',
  rerolls: 1, // Single Draft only
  // Draft modes, chosen after picking this game. Double Draft: draw 2, keep 1, no rerolls, 1 swap, 1 snatch.
  modes: [
    { id: 'single', label: 'Single Draft', emoji: '🎴', blurb: 'Draw 1 character a turn · 1 reroll' },
    { id: 'double', label: 'Double Draft', emoji: '🃏', blurb: 'Draw 2, keep 1 · 1 swap · 1 snatch' },
  ],
  slots: [
    { key: 'mind', label: 'Mind', stat: 'm', icon: '🧠' },
    { key: 'breath', label: 'Breathing Style', stat: 'br', icon: '🌬️' },
    { key: 'sword', label: 'Swordsmanship', stat: 'sw', icon: '🗡️' },
    { key: 'bda', label: 'Blood Demon Art', stat: 'bda', icon: '🩸' },
    { key: 'speed', label: 'Speed', stat: 'spd', icon: '⚡' },
    { key: 'mark', label: 'Demon Slayer Mark', stat: 'mk', icon: '🔥' },
    { key: 'tm1', label: 'Teammate 1', stat: 'tm', icon: '🤝' },
    { key: 'tm2', label: 'Teammate 2', stat: 'tm', icon: '🤝' },
  ],
  chars: [
    // ---- Demon Slayer Corps ----
    { id: 'tanjiro', name: 'Tanjiro Kamado', group: 'Demon Slayer (Sun & Water Breathing)', al: 126071, m: 7, br: 10, sw: 9, bda: 1, spd: 9, mk: 10, ov: 9 },
    { id: 'zenitsu', name: 'Zenitsu Agatsuma', group: 'Demon Slayer (Thunder Breathing)', al: 129131, m: 3, br: 9, sw: 8, bda: 1, spd: 10, mk: 1, ov: 8 },
    { id: 'inosuke', name: 'Inosuke Hashibira', group: 'Demon Slayer (Beast Breathing)', al: 129130, m: 3, br: 8, sw: 8, bda: 1, spd: 8, mk: 1, ov: 8 },
    { id: 'kanao', name: 'Kanao Tsuyuri', group: 'Demon Slayer (Flower Breathing)', al: 139038, m: 7, br: 8, sw: 8, bda: 1, spd: 9, mk: 1, ov: 8 },
    { id: 'genya', name: 'Genya Shinazugawa', group: 'Demon Slayer (demon eater)', al: 137776, m: 4, br: 1, sw: 5, bda: 6, spd: 6, mk: 1, ov: 7 },
    { id: 'murata', name: 'Murata', group: 'Demon Slayer (Water Breathing)', al: 171150, m: 4, br: 5, sw: 5, bda: 1, spd: 5, mk: 1, ov: 4 },
    { id: 'aoi', name: 'Aoi Kanzaki', group: 'Butterfly Mansion', al: 145288, m: 6, br: 4, sw: 4, bda: 1, spd: 4, mk: 1, ov: 2, tm: 6 },

    // ---- Hashira ----
    { id: 'giyu', name: 'Giyu Tomioka', group: 'Water Hashira', al: 130050, m: 8, br: 9, sw: 9, bda: 1, spd: 9, mk: 9, ov: 9 },
    { id: 'shinobu', name: 'Shinobu Kocho', group: 'Insect Hashira', al: 136070, m: 10, br: 7, sw: 6, bda: 1, spd: 9, mk: 1, ov: 7, tm: 9 },
    { id: 'rengoku', name: 'Kyojuro Rengoku', group: 'Flame Hashira', al: 129133, m: 7, br: 9, sw: 9, bda: 1, spd: 8, mk: 1, ov: 9 },
    { id: 'tengen', name: 'Tengen Uzui', group: 'Sound Hashira', al: 136071, m: 8, br: 8, sw: 8, bda: 1, spd: 8, mk: 1, ov: 8 },
    { id: 'muichiro', name: 'Muichiro Tokito', group: 'Mist Hashira', al: 136069, m: 8, br: 9, sw: 9, bda: 1, spd: 9, mk: 9, ov: 9 },
    { id: 'mitsuri', name: 'Mitsuri Kanroji', group: 'Love Hashira', al: 136072, m: 4, br: 8, sw: 8, bda: 1, spd: 9, mk: 9, ov: 8 },
    { id: 'obanai', name: 'Obanai Iguro', group: 'Serpent Hashira', al: 137777, m: 7, br: 8, sw: 9, bda: 1, spd: 8, mk: 9, ov: 8 },
    { id: 'sanemi', name: 'Sanemi Shinazugawa', group: 'Wind Hashira', al: 137774, m: 6, br: 9, sw: 9, bda: 1, spd: 9, mk: 9, ov: 9 },
    { id: 'gyomei', name: 'Gyomei Himejima', group: 'Stone Hashira', al: 137778, m: 8, br: 10, sw: 7, bda: 1, spd: 9, mk: 10, ov: 10 },
    { id: 'kanae', name: 'Kanae Kocho', group: 'Former Flower Hashira', al: 139039, m: 7, br: 8, sw: 7, bda: 1, spd: 7, mk: 1, ov: 7 },
    { id: 'shinjuro', name: 'Shinjuro Rengoku', group: 'Former Flame Hashira', al: 193379, m: 5, br: 8, sw: 8, bda: 1, spd: 7, mk: 1, ov: 6 },
    { id: 'urokodaki', name: 'Sakonji Urokodaki', group: 'Former Water Hashira', al: 137773, m: 8, br: 8, sw: 8, bda: 1, spd: 6, mk: 1, ov: 6, tm: 8 },
    { id: 'kuwajima', name: 'Jigoro Kuwajima', group: 'Former Thunder Hashira', al: 137775, m: 7, br: 8, sw: 8, bda: 1, spd: 7, mk: 1, ov: 6, tm: 7 },
    { id: 'sabito', name: 'Sabito', group: "Urokodaki's Student", al: 137809, m: 6, br: 8, sw: 8, bda: 1, spd: 7, mk: 1, ov: 7 },
    { id: 'makomo', name: 'Makomo', group: "Urokodaki's Student", al: 137806, m: 6, br: 7, sw: 6, bda: 1, spd: 8, mk: 1, ov: 5 },
    { id: 'yoriichi', name: 'Yoriichi Tsugikuni', group: 'Sun Breathing Creator', al: 149220, m: 9, br: 10, sw: 10, bda: 1, spd: 10, mk: 10, ov: 10 },

    // ---- Allies ----
    { id: 'kagaya', name: 'Kagaya Ubuyashiki', group: 'Head of the Corps', al: 137808, m: 10, br: 1, sw: 1, bda: 1, spd: 1, mk: 1, ov: 1, tm: 8 },
    { id: 'nezuko', name: 'Nezuko Kamado', group: 'Demon (ally)', al: 127518, m: 3, br: 1, sw: 1, bda: 8, spd: 7, mk: 1, ov: 7, tm: 9 },
    { id: 'tamayo', name: 'Tamayo', group: 'Demon (ally)', al: 138847, m: 10, br: 1, sw: 1, bda: 9, spd: 4, mk: 1, ov: 5, tm: 10 },
    { id: 'yushiro', name: 'Yushiro', group: 'Demon (ally)', al: 138846, m: 7, br: 1, sw: 1, bda: 8, spd: 6, mk: 1, ov: 5, tm: 8 },
    { id: 'haganezuka', name: 'Hotaru Haganezuka', group: 'Swordsmith', al: 138990, m: 3, br: 1, sw: 3, bda: 1, spd: 4, mk: 1, ov: 2, tm: 5 },

    // ---- Twelve Kizuki & demons ----
    { id: 'muzan', name: 'Muzan Kibutsuji', group: 'Demon King', al: 129132, m: 10, br: 1, sw: 1, bda: 10, spd: 10, mk: 1, ov: 10 },
    { id: 'kokushibo', name: 'Kokushibo', group: 'Upper Moon One', al: 141918, m: 8, br: 10, sw: 10, bda: 9, spd: 10, mk: 10, ov: 10 },
    { id: 'doma', name: 'Doma', group: 'Upper Moon Two', al: 144591, m: 8, br: 1, sw: 1, bda: 9, spd: 9, mk: 1, ov: 9 },
    { id: 'akaza', name: 'Akaza', group: 'Upper Moon Three', al: 141694, m: 7, br: 1, sw: 1, bda: 9, spd: 10, mk: 1, ov: 9 },
    { id: 'nakime', name: 'Nakime', group: 'Upper Moon Four', al: 139736, m: 8, br: 1, sw: 1, bda: 9, spd: 5, mk: 1, ov: 6, tm: 8 },
    { id: 'hantengu', name: 'Hantengu', group: 'Upper Moon Four', al: 260323, m: 6, br: 1, sw: 1, bda: 9, spd: 8, mk: 1, ov: 8 },
    { id: 'gyokko', name: 'Gyokko', group: 'Upper Moon Five', al: 205590, m: 5, br: 1, sw: 1, bda: 8, spd: 6, mk: 1, ov: 7 },
    { id: 'gyutaro', name: 'Gyutaro', group: 'Upper Moon Six', al: 139735, m: 6, br: 1, sw: 6, bda: 8, spd: 9, mk: 1, ov: 8 },
    { id: 'daki', name: 'Daki', group: 'Upper Moon Six', al: 139734, m: 3, br: 1, sw: 1, bda: 7, spd: 8, mk: 1, ov: 6 },
    { id: 'kaigaku', name: 'Kaigaku', group: 'Upper Moon Six', al: 165862, m: 4, br: 7, sw: 7, bda: 7, spd: 9, mk: 1, ov: 7 },
    { id: 'rui', name: 'Rui', group: 'Lower Moon Five', al: 139739, m: 5, br: 1, sw: 1, bda: 8, spd: 6, mk: 1, ov: 6 },
    { id: 'enmu', name: 'Enmu', group: 'Lower Moon One', al: 139737, m: 7, br: 1, sw: 1, bda: 8, spd: 4, mk: 1, ov: 6 },
    { id: 'kyogai', name: 'Kyogai', group: 'Former Lower Moon Six', al: 139738, m: 4, br: 1, sw: 1, bda: 7, spd: 4, mk: 1, ov: 4 },
    { id: 'susamaru', name: 'Susamaru', group: 'Demon', al: 138810, m: 2, br: 1, sw: 1, bda: 6, spd: 6, mk: 1, ov: 4 },
    { id: 'yahaba', name: 'Yahaba', group: 'Demon', al: 138811, m: 5, br: 1, sw: 1, bda: 6, spd: 5, mk: 1, ov: 4 },
    { id: 'spiderfather', name: 'Father Spider Demon', group: "Rui's Family", al: 141693, m: 2, br: 1, sw: 1, bda: 6, spd: 5, mk: 1, ov: 5 },
    { id: 'teoni', name: 'Hand Demon', group: 'Final Selection Demon', al: 138988, m: 4, br: 1, sw: 1, bda: 5, spd: 4, mk: 1, ov: 4 },
  ],
};
