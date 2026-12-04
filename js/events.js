window.WOTAN_CONFIG = {
  // Paste your deployed Google Apps Script Web App (/exec) URL below:
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbxlU8icHh94U71p64HaXFiVaESeG-jM-e4dEINgjvi1lN7lYOX8rOKAxbMVFzpjP9CUkg/exec',

  TWITCH_CHANNEL: 'wotan_race',

  SOCIALS: [
    {
      key: 'youtube',
      name: 'YOUTUBE',
      handle: '@wotan_race',
      url: 'https://www.youtube.com/@wotan_race',
      cta: 'WATCH CHANNEL >>>',
      desc: 'Full race replays, highway battles, tournament highlights & street edits.'
    },
    {
      key: 'twitch',
      name: 'TWITCH',
      handle: '@wotan_race',
      url: 'https://www.twitch.tv/wotan_race',
      cta: 'WATCH LIVE >>>',
      desc: 'Live BVTV tournament broadcasts, knockout heats & street duels.',
      internalHref: 'bvtv/'
    },
    {
      key: 'tiktok',
      name: 'TIKTOK',
      handle: '@wotan_race',
      url: 'https://www.tiktok.com/@wotan_race',
      cta: 'FOLLOW TIKTOK >>>',
      desc: 'High-speed street clips, overtakes, builds & tournament announcements.'
    },
    {
      key: 'instagram',
      name: 'INSTAGRAM',
      handle: '@wotan_race',
      url: 'https://www.instagram.com/wotan_race/',
      cta: 'FOLLOW IG >>>',
      desc: 'Official DVD & Magazine cover drops, driver cards & championship flyers.'
    },
    {
      key: 'discord',
      name: 'DISCORD',
      handle: '@wotan_race',
      // Add your permanent Discord invite URL here when ready (e.g. 'https://discord.gg/yourcode')
      url: '',
      cta: 'ORGANIZER CONTACT',
      desc: 'Race check-ins, bracket calls, lobby codes & Clandestine Street Series HQ.'
    }
  ],

  DVDS: [
    {
      id: 'dvd-bayview-2026',
      issue: 'EDITION #01',
      event: 'BAYVIEW HIGHWAY CUP',
      tag: 'ELIMINATION',
      champion: 'CHAMPION SLOT OPEN',
      car: 'TBD — 250,000 + #GOAT + BOOK OF THE STREETS',
      cover: 'assets/dvd_bayview.jpg',
      registerHref: 'bayview/'
    },
    {
      id: 'dvd-mw-2026',
      issue: 'EDITION #02',
      event: 'MW HIGHWAY CUP',
      tag: 'ELIMINATION',
      champion: 'CHAMPION SLOT OPEN',
      car: 'TBD — 250,000 + #GOAT + BOOK OF THE STREETS',
      cover: 'assets/dvd_mw.jpg',
      registerHref: 'mw/'
    },
    {
      id: 'dvd-wotan-classic',
      issue: 'ARCHIVE // SPECIAL',
      event: 'CLANDESTINE STREET SERIES',
      tag: 'COLLECTOR',
      champion: 'STREET LEGEND ARCHIVE',
      car: 'OFFICIAL UNDERGROUND FILM EDITION',
      cover: 'assets/dvd_classic.jpg',
      registerHref: 'league2027/'
    }
  ],

  MAGAZINES: [
    {
      id: 'mag-bayview-01',
      issue: 'ISSUE #01',
      title: 'UNDERGROUND IMPORT TUNER',
      event: 'BAYVIEW HIGHWAY CUP',
      tag: 'ELIMINATION',
      feature: 'WINNER FEATURE + SPEC BREAKDOWN',
      cover: 'assets/mag_bayview.jpg',
      registerHref: 'bayview/'
    },
    {
      id: 'mag-mw-02',
      issue: 'ISSUE #02',
      title: 'ROCKPORT OUTLAW SPEC',
      event: 'MW HIGHWAY CUP',
      tag: 'ELIMINATION',
      feature: 'BLACKLIST HIGHWAY CHAMPION FEATURE',
      cover: 'assets/mag_mw.jpg',
      registerHref: 'mw/'
    },
    {
      id: 'mag-clandestine-03',
      issue: 'ISSUE #03',
      title: 'CLANDESTINE STREET ZINE',
      event: 'CLANDESTINE SERIES 2027',
      tag: 'POINTS',
      feature: 'BOOK OF THE STREETS CHRONICLE',
      cover: 'assets/mag_classic.jpg',
      registerHref: 'league2027/'
    }
  ],

  CARS: [
    'Acura RSX Type-S',
    'Audi A3',
    'Audi TT',
    'Cadillac Escalade',
    'Ford Focus ZX3',
    'Ford Mustang GT',
    'Honda Civic Si',
    'Hummer H2',
    'Hyundai Tiburon GT',
    'Infiniti G35',
    'Lexus IS 300',
    'Lincoln Navigator',
    'Mazda MX-5 Miata',
    'Mazda RX-7',
    'Mazda RX-8',
    'Mitsubishi 3000GT VR-4',
    'Mitsubishi Eclipse GSX',
    'Mitsubishi Lancer Evolution VIII',
    'Nissan 240SX',
    'Nissan 350Z',
    'Nissan Sentra SE-R Spec-V',
    'Nissan Skyline GT-R R34',
    'Peugeot 106',
    'Peugeot 206',
    'Pontiac GTO',
    'Subaru Impreza WRX STI',
    'Toyota Celica GT-S',
    'Toyota Corolla AE86',
    'Toyota Supra',
    'Vauxhall / Opel Corsa',
    'Volkswagen Golf GTI'
  ],

  UTC_TIMES: [
    '12:00 & 15:00 UTC',
    '15:00 & 18:00 UTC',
    '18:00 & 21:00 UTC',
    '21:00 & 00:00 UTC',
    '00:00 & 03:00 UTC',
    '03:00 & 06:00 UTC',
    'Flexible / All Times'
  ],

  EVENTS: {
    bayview: {
      key: 'bayview',
      slug: 'bayview',
      name: 'BAYVIEW HIGHWAY CUP',
      shortName: 'BAYVIEW CUP',
      seasonBadge: 'SEASON 2026 // ELIMINATION',
      subtitle: 'NFSU2 OFFICIAL DRIVER REGISTRATION • ELIMINATION FORMAT',
      sectionRightTitle: '02 // CHAMPIONSHIP REWARDS & STATS',
      briefingBadge: 'RACE BRIEFING',
      briefingText: 'Complete all 6 fields above and submit your entry to the Bayview Highway Cup organizers.',
      rightTag: 'ELIMINATION // 250K >>>',
      formatLabel: 'ELIMINATION',
      prizeHeadline: '250,000 CASH + STREET REWARDS',
      sheetUrl: 'https://docs.google.com/spreadsheets/d/15eE0P9VyzdWFkNXcLu93N47LodClj5-sKzM55B83-2Y/edit?gid=0#gid=0',
      logo: 'assets/logo_bayview.jpg',
      headerArt: 'assets/header_bayview.jpg',
      rewardsArt: 'assets/rewards_bayview.png',
      rewardsList: [
        { title: '250,000', sub: 'CASH + COIN', accent: 'gold' },
        { title: '#GOAT', sub: 'WINNER TAG', accent: 'red' },
        { title: '1x DVD', sub: 'COVER', accent: 'white' },
        { title: '1x MAGAZINE', sub: 'COVER', accent: 'white' },
        { title: 'INFAMOUS BOOK', sub: 'OF THE STREETS', accent: 'white' }
      ]
    },
    mw: {
      key: 'mw',
      slug: 'mw',
      name: 'MW HIGHWAY CUP',
      shortName: 'MW CUP',
      seasonBadge: 'SEASON 2026 // ELIMINATION',
      subtitle: 'ROCKPORT OFFICIAL DRIVER REGISTRATION • ELIMINATION FORMAT',
      sectionRightTitle: '02 // CHAMPIONSHIP REWARDS & STATS',
      briefingBadge: 'RACE BRIEFING',
      briefingText: 'Complete all 6 fields above and submit your entry to the MW Highway Cup organizers.',
      rightTag: 'ELIMINATION // 250K >>>',
      formatLabel: 'ELIMINATION',
      prizeHeadline: '250,000 CASH + STREET REWARDS',
      sheetUrl: 'https://docs.google.com/spreadsheets/d/19Tk78UrrMGRhMlUWMRQLRLuaJ6g5PsJjg52xlvdyjAE/edit?gid=0#gid=0',
      logo: 'assets/logo_mw.jpg',
      headerArt: 'assets/header_mw.jpg',
      rewardsArt: 'assets/rewards_mw.png',
      rewardsList: [
        { title: '250,000', sub: 'CASH + COIN', accent: 'gold' },
        { title: '#GOAT', sub: 'WINNER TAG', accent: 'red' },
        { title: '1x DVD', sub: 'COVER', accent: 'white' },
        { title: '1x MAGAZINE', sub: 'COVER', accent: 'white' },
        { title: 'INFAMOUS BOOK', sub: 'OF THE STREETS', accent: 'white' }
      ]
    },
    league2027: {
      key: 'league2027',
      slug: 'league2027',
      name: 'CLANDESTINE LEAGUE 2027',
      shortName: 'LEAGUE 2027',
      seasonBadge: '2027 SEASON // POINTS',
      subtitle: 'OFFICIAL DRIVER REGISTRATION • POINTS FORMAT',
      sectionRightTitle: '02 // LEAGUE PRIZE POOL & STATS',
      briefingBadge: 'LEAGUE BRIEFING',
      briefingText: 'Complete all 6 fields above and submit your entry to the Clandestine League 2027 organizers.',
      rightTag: 'POINTS // $100 >>>',
      formatLabel: 'POINTS',
      prizeHeadline: '$100 USD CASH PRIZE POOL',
      sheetUrl: 'https://docs.google.com/spreadsheets/d/12PCqj2W3snHRvSRpsGZJKQnHLfI5rQ4Q04AmBYdRens/edit?gid=0#gid=0',
      logo: 'assets/logo_league2027.jpg',
      headerArt: 'assets/header_league2027.jpg',
      rewardsArt: 'assets/rewards_league2027.png',
      rewardsList: [
        { title: '$100 USD', sub: 'CASH PRIZE POOL', accent: 'red' },
        { title: 'POINTS SYSTEM', sub: 'CHAMPIONSHIP FORMAT', accent: 'white' },
        { title: '2027 SEASON', sub: 'CLANDESTINE LEAGUE', accent: 'white' }
      ]
    }
  }
};
