import { useCallback, useEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';

const NB = '\u00a0';

const ANCHOR_SCROLL_DURATION = 1.05;
const TAB_SCROLL_DURATION = 0.9;

const TABS = [
  { name: 'saturday', label: 'Saturday' },
  { name: 'sunday', label: 'Sunday' },
  { name: 'plan', label: 'Plan & Book' },
];

const STORAGE_KEYS = {
  cozy: 'anniv2027-cozy',
  checklist: 'anniv2027-checklist-v1',
  tab: 'anniv2027-tab',
  planUnlocked: 'anniv2027-plan-unlocked',
};

// The Plan & Book passphrase is stored ROT13-encoded. ROT13 is a casual
// privacy screen for a static site, not real security.
const PLAN_PASS_ROT13 = 'yrb1234';

const URLS = {
  mta: 'https://www.mta.info/schedules/metro-north/hudson',
  mtaFares: 'https://www.mta.info/fares-tolls',
  trainTime: 'https://www.mta.info/traintime',
  beekmanMap: 'https://www.google.com/maps/search/?api=1&query=Beekman+Ale+House+92+Beekman+Ave+Sleepy+Hollow+NY+10591',
  beekmanSite: 'https://www.beekmanalehouse.com/',
  beekmanMenu: 'https://www.beekmanalehouse.com/copy-of-food',
  riverwalkMap: 'https://www.google.com/maps/search/?api=1&query=Sleepy+Hollow+Lighthouse+Kingsland+Point+Park+Sleepy+Hollow+NY',
  scenicHudson: 'https://www.scenichudson.org/explore-the-valley/scenic-hudson-parks/scenic-hudson-riverwalk-park-at-tarrytown/',
  kingsland: 'https://parks.westchestercountyny.gov/kingsland-point-park',
  lighthouse: 'https://visitsleepyhollow.com/places/sleepy-hollow-lighthouse/',
  estateMap: 'https://www.google.com/maps/search/?api=1&query=Tarrytown+House+Estate+49+East+Sunnyside+Lane+Tarrytown+NY+10591',
  estateSite: 'https://www.tarrytownhouseestate.com/',
  estateOffers: 'https://www.tarrytownhouseestate.com/offers/',
  goosefeatherMap: 'https://www.google.com/maps/search/?api=1&query=Goosefeather+49+East+Sunnyside+Lane+Tarrytown+NY+10591',
  goosefeatherSite: 'https://www.goosefeatherny.com/',
  goosefeatherMenu: 'https://www.goosefeatherny.com/menu',
  sailhouseMap: 'https://www.google.com/maps/search/?api=1&query=The+Sailhouse+238+Green+St+Tarrytown+NY+10591',
  sailhouseSite: 'https://www.thesailhousetarrytown.com/',
  sailhouseMenus: 'https://www.thesailhousetarrytown.com/menus',
  sevenRooms: 'https://www.sevenrooms.com/explore/thesailhousetarrytown/reservations/create/search/',
  piersonMap: 'https://www.google.com/maps/search/?api=1&query=Pierson+Park+Tarrytown+NY',
  uberEstimate: 'https://www.uber.com/global/en/price-estimate/',
  lyftEstimate: 'https://www.lyft.com/ride-with-lyft',
};

const CHECK_ITEMS = [
  {
    id: 'goosefeather',
    task: `Goosefeather — Saturday 8:30${NB}PM booked`,
    note: 'Call (914) 829-5454 to add an anniversary note and request a quiet corner table.',
    defaultChecked: true,
  },
  {
    id: 'hotel',
    task: 'Book or confirm Tarrytown House Estate',
    note: 'Use code HOLIDAY26 (Holiday Stays) or Rise & Shine. Request a King Mansion balcony room and add the anniversary note.',
    defaultChecked: false,
  },
  {
    id: 'sailhouse',
    task: `Reserve The Sailhouse indoor brunch — Sunday 12:00${NB}PM`,
    note: 'Book inside dining via SevenRooms or (866) 646-1186. Ask for a window table and note the anniversary — bags are welcome at the table, so nothing extra to arrange.',
    defaultChecked: false,
  },
  {
    id: 'confirm-hotel',
    task: 'Confirm the little things at the hotel',
    note: 'Indoor pool & sauna hours, room service hours, and whether the room might be ready early on Saturday (subject to availability).',
    defaultChecked: false,
  },
  {
    id: 'transit',
    task: 'Buy Metro-North tickets in TrainTime',
    note: `All weekend trains are off-peak. Re-check the Hudson Line schedule 48–72 hours before and confirm the 11:25${NB}AM Saturday train.`,
    defaultChecked: false,
  },
  {
    id: 'beekman',
    task: 'Check Beekman Ale House for bags & holiday hours',
    note: 'Walk-in only, no reservations. Call (845) 827-3505 to confirm they can seat us with a small bag, and confirm hours for Jan 2.',
    defaultChecked: false,
  },
  {
    id: 'weather',
    task: 'Check the weather & plan for ice',
    note: "48–72 hours before. If it's icy, windy or stormy, flip on Cozy plan — the harbor walks swap for warm rides, and the estate stroll swaps for extra room time.",
    defaultChecked: false,
  },
  {
    id: 'pack',
    task: 'Pack for a cozy winter weekend',
    note: 'Swimsuits for the indoor pool, warm layers, hand warmers, shoes with grip, a festive dinner outfit, a favorite board game or deck of cards, and an anniversary card.',
    defaultChecked: false,
  },
];

const CHECK_DEFAULTS = Object.fromEntries(
  CHECK_ITEMS.map((item) => [item.id, item.defaultChecked]),
);

const TRAIN_GROUPS = [
  {
    title: 'Saturday · Grand Central → Tarrytown',
    rows: [
      { depart: '10:53', arrive: '11:42', tag: 'Earlier' },
      { depart: '11:25', arrive: '12:18', tag: 'Local · chosen', chosen: true },
      { depart: '11:53', arrive: '12:42', tag: 'Backup' },
      { depart: '12:56', arrive: '1:35', tag: 'Express · later' },
    ],
  },
  {
    title: 'Sunday · Tarrytown → Grand Central',
    rows: [
      { depart: '2:03', arrive: '2:52', tag: 'Express · early' },
      { depart: '3:03', arrive: '3:52', tag: 'Express · chosen', chosen: true },
      { depart: '3:50', arrive: '4:44', tag: 'Local · backup' },
      { depart: '4:18', arrive: '5:19', tag: 'Later' },
      { depart: '4:46', arrive: '5:44', tag: 'Later' },
    ],
  },
];

const COST_TOTALS = [
  {
    label: 'Core weekend · hotel $325 all-in',
    amount: '≈ $740–820',
    sub: 'Midpoint ≈ $780 · hotel, train, three meals, two core Ubers & extras',
  },
  {
    label: 'Core weekend · hotel $325 pre-tax',
    amount: '≈ $805–895',
    sub: 'Midpoint ≈ $850 · hotel ≈ $390–400 with tax & resort fee',
  },
];

const COST_ADDONS = [
  { amount: '+$16–21', label: 'Short-hop Ubers, if needed' },
  { amount: '+$45–50', label: 'Pre-dinner cocktails for two' },
];

const COST_ITEMS = [
  {
    name: 'Hotel · Tarrytown House Estate',
    detail: 'King Mansion room · 1 night',
    amount: '$325',
    amountNote: 'all-in, or ≈ $390–400 pre-tax',
    basis: 'Quoted ~$325 for the King Mansion room. If that is pre-tax, add 8.375% NY sales tax (~$27), 3% Westchester County room occupancy tax (~$10; a 3% Village of Tarrytown hotel tax may also apply), and the mandatory $25 resort fee + tax (~$27). No buffet breakfast planned — room service is extra if used.',
    links: [
      { label: 'Hotel website', href: URLS.estateSite, icon: 'arrow' },
      { label: 'Offers & packages', href: URLS.estateOffers, icon: 'arrow' },
    ],
  },
  {
    name: 'Metro-North · 2 round trips',
    detail: 'Grand Central ↔ Tarrytown · weekend off-peak',
    amount: '≈ $31.50',
    amountNote: '≈ $15.75 per person after 33% discount',
    basis: '$23.50 off-peak round trip per person ($47 for two), less a 33% discount since the tickets are bought with other funds. All weekend trains are off-peak, so every train in the plan qualifies. Buy tickets in TrainTime or at the station.',
    links: [
      { label: 'MTA fares', href: URLS.mtaFares, icon: 'arrow' },
      { label: 'TrainTime', href: URLS.trainTime, icon: 'arrow' },
    ],
  },
  {
    name: 'Saturday lunch · Beekman Ale House',
    detail: 'Walk-in · pizza, starter, tiramisu, drinks',
    amount: '$75–95',
    basis: 'One tavern pizza ($14–25), a starter or salad ($7–16), tiramisu ($9), and two beers or cocktails (~$20–28), plus 8.375% sales tax and 20% tip.',
    links: [{ label: 'Beekman menu', href: URLS.beekmanMenu, icon: 'arrow' }],
  },
  {
    name: 'Saturday dinner · Goosefeather',
    detail: 'Booked · 8:30 PM · King Mansion',
    amount: '≈ $200',
    amountNote: 'for two · your estimate',
    basis: 'Your estimate — about $200 for dinner for two. Menu: starters $18.50–26.50 · large plates $26.50–52.50 · noodles & rice $30.50–46.50 · dessert $19.50–20.50 · cocktails $19–22. Paying cash, debit, or room charge takes 3% off; $0.50 per food item supports the kitchen.',
    links: [{ label: 'Goosefeather menu', href: URLS.goosefeatherMenu, icon: 'arrow' }],
  },
  {
    name: 'Sunday brunch · The Sailhouse',
    detail: 'Indoor dining · two entrées + coffee or cocktails',
    amount: '$65–90',
    basis: 'Entrées $14–22; two entrées ($36–44) with coffees or two cocktails (~$10–30), plus 8.375% sales tax and 20% tip.',
    links: [
      { label: 'Sailhouse menus', href: URLS.sailhouseMenus, icon: 'arrow' },
      { label: 'Reserve indoor dining', href: URLS.sevenRooms, icon: 'calendar' },
    ],
  },
  {
    name: 'Uber / Lyft · planned rides',
    detail: 'Sat Beekman Ave → estate · Sun estate → Sailhouse',
    amount: '$26–36',
    basis: 'Two core rides: Beekman Ave → the estate (~3.2 mi, ~10 min) $12–16; estate → The Sailhouse (~3.3 mi, 10–12 min) $14–18. Allow +10–20% for demand.',
    links: [
      { label: 'Uber price estimate', href: URLS.uberEstimate, icon: 'arrow' },
      { label: 'Lyft rides', href: URLS.lyftEstimate, icon: 'arrow' },
    ],
  },
  {
    name: 'Extras / slush',
    detail: 'Lobby coffees, anniversary card, snacks',
    amount: '$20–45',
    basis: 'Caffè Vergnano coffees, a card, and small extras. Pre-dinner drinks are listed with the optional add-ons below.',
  },
  {
    name: 'Short-hop Ubers',
    detail: 'Station → Beekman with rolling bags, or Sailhouse → station',
    optional: true,
    amount: '+$16–21',
    basis: 'Station → Beekman (~0.6 mi) $8–11; Sailhouse → station (~0.7 mi) $8–10. Only if you are not walking either leg.',
  },
  {
    name: 'Pre-dinner cocktails',
    detail: 'Two rounds for two at Goosefeather, 7:45 PM',
    optional: true,
    amount: '+$45–50',
    basis: 'Optional toast before dinner, including tax and tip.',
  },
];

const TIPS = [
  {
    strong: 'No hotel shuttle.',
    text: `Tarrytown station is about 2.8 miles / 9 minutes from the estate — plan on short Ubers or Lyfts. Everything else this weekend is in Tarrytown or Sleepy Hollow, or right on the estate.`,
  },
  {
    strong: `Check-in opens at 4:00${NB}PM.`,
    text: `With the 11:25${NB}AM train you'll reach the estate around 3:15${NB}PM — settle in with lobby coffee or a grounds stroll. Front desk is staffed 8${NB}AM–11${NB}PM.`,
  },
  {
    strong: 'King Mansion rooms are a treat.',
    text: 'Only ten rooms, queen beds and antique furnishings; upper floors are stairs only, and some rooms have Hudson-view balconies.',
  },
  {
    strong: 'Bags stay with you.',
    text: 'No hotel bag drop — pack light (backpack or weekender). The Sailhouse allows bags at the table, so bring them to brunch and walk or ride straight to the station.',
  },
  {
    strong: 'Two different waterfronts.',
    text: "Saturday is Sleepy Hollow's north RiverWalk — Beekman Ave to the 1883 lighthouse and Kingsland Point Park, an unhurried out-and-back with room to linger. Sunday is Tarrytown Harbor itself — the marina, Pierson Park and the Scenic Hudson esplanade, ending right at Tarrytown station.",
  },
  {
    strong: 'Saturday night is yours.',
    text: 'A dedicated sauna & pool block sits before dinner, and after Goosefeather the night winds down with board games and relaxation back at the hotel.',
  },
  {
    strong: 'Sunday stays flexible.',
    text: 'No buffet breakfast planned — order room service or save room for the 12:00 Sailhouse brunch. If brunch runs long, the 3:50, 4:18 and 4:46 trains all work.',
  },
  {
    strong: 'Anniversary touches:',
    text: 'add a note to the hotel and Goosefeather reservations, bring a card, and ask for a quiet corner table.',
  },
];

const CONTACTS = [
  {
    name: 'Tarrytown House Estate',
    sub: `49 E Sunnyside Ln · front desk 8${NB}AM–11${NB}PM`,
    href: URLS.estateSite,
    cta: 'Website',
  },
  {
    name: 'Goosefeather',
    sub: 'King Mansion · dinner booked',
    href: 'tel:+19148295454',
    cta: '(914) 829-5454',
  },
  {
    name: 'The Sailhouse',
    sub: '238 Green St · brunch reservation',
    href: 'tel:+18666461186',
    cta: '(866) 646-1186',
  },
  {
    name: 'Beekman Ale House',
    sub: '92 Beekman Ave · walk-in only',
    href: 'tel:+18458273505',
    cta: '(845) 827-3505',
  },
];

/* ---------- Storage & small helpers ---------- */

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Storage can be unavailable in private or locked-down browsers. */
  }
}

function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* Ignore unavailable storage. */
  }
}

function rot13(value) {
  return value.replace(/[a-z]/gi, (char) => {
    const code = char.charCodeAt(0);
    const base = code >= 97 ? 97 : 65;
    return String.fromCharCode(((code - base + 13) % 26) + base);
  });
}

function readCozy() {
  return readStorage(STORAGE_KEYS.cozy) === '1';
}

function readUnlocked() {
  return readStorage(STORAGE_KEYS.planUnlocked) === '1';
}

function readInitialTab() {
  const hash = window.location.hash.replace('#', '');
  if (TABS.some((tab) => tab.name === hash)) return hash;
  const saved = readStorage(STORAGE_KEYS.tab);
  if (TABS.some((tab) => tab.name === saved)) return saved;
  return 'saturday';
}

function readChecks() {
  const defaults = { ...CHECK_DEFAULTS };
  const raw = readStorage(STORAGE_KEYS.checklist);
  if (!raw) return defaults;
  try {
    const saved = JSON.parse(raw);
    if (saved && typeof saved === 'object') {
      CHECK_ITEMS.forEach((item) => {
        if (item.id in saved) defaults[item.id] = !!saved[item.id];
      });
    }
  } catch {
    /* Ignore malformed saved state and fall back to defaults. */
  }
  return defaults;
}

function makeFlakes() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return [];
  }
  const count = window.innerWidth < 700 ? 18 : 34;
  return Array.from({ length: count }, (_, index) => {
    const size = `${(Math.random() * 3 + 1.8).toFixed(1)}px`;
    return {
      id: index,
      style: {
        width: size,
        height: size,
        left: `${(Math.random() * 100).toFixed(2)}%`,
        opacity: (Math.random() * 0.45 + 0.22).toFixed(2),
        animationDuration: `${(Math.random() * 16 + 14).toFixed(1)}s`,
        animationDelay: `${(-Math.random() * 30).toFixed(1)}s`,
        '--drift': `${(Math.random() * 90 - 45).toFixed(0)}px`,
      },
    };
  });
}

/* ---------- Shared UI pieces ---------- */

function Icon({ name, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

function IconSprite() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="sr-only" aria-hidden="true" focusable="false">
      <symbol id="i-toast" viewBox="0 0 48 48">
        <g transform="rotate(12 10.5 38.5)">
          <path d="M2.5 11h16c-.8 6.1-3.6 9.6-8 9.6s-7.2-3.5-8-9.6Z" />
          <path d="M4.1 15.2c1.9 1.2 4.2 1.8 6.4 1.8s4.5-.6 6.4-1.8" />
          <path d="M10.5 20.6v17M5 38.5h11" />
        </g>
        <g transform="rotate(-12 37.5 38.5)">
          <path d="M29.5 11h16c-.8 6.1-3.6 9.6-8 9.6s-7.2-3.5-8-9.6Z" />
          <path d="M31.1 15.2c1.9 1.2 4.2 1.8 6.4 1.8s4.5-.6 6.4-1.8" />
          <path d="M37.5 20.6v17M32 38.5h11" />
        </g>
        <path d="M24 2.4l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3Z" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-heart" viewBox="0 0 24 24">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </symbol>
      <symbol id="i-star" viewBox="0 0 24 24">
        <path d="M12 2.5c.7 4.9 2.6 6.8 7.5 7.5-4.9.7-6.8 2.6-7.5 7.5-.7-4.9-2.6-6.8-7.5-7.5 4.9-.7 6.8-2.6 7.5-7.5Z" fill="currentColor" stroke="none" />
        <path d="M19 16.5c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9Z" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-printer" viewBox="0 0 24 24">
        <path d="M6 9V3h12v6" />
        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <rect x="6" y="14" width="12" height="7" rx="1" />
      </symbol>
      <symbol id="i-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></symbol>
      <symbol id="i-train" viewBox="0 0 24 24">
        <rect x="5" y="3" width="14" height="15" rx="3" />
        <path d="M5 11h14M8 21l2-3M16 21l-2-3M9 7h6" />
        <circle cx="9" cy="14.5" r="1" fill="currentColor" stroke="none" />
        <circle cx="15" cy="14.5" r="1" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-utensils" viewBox="0 0 24 24">
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
        <path d="M7 2v20" />
        <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
      </symbol>
      <symbol id="i-waves" viewBox="0 0 24 24">
        <path d="M2 7.5c2.3-1.9 4.7-1.9 7 0s4.7 1.9 7 0 4.7-1.9 7 0" />
        <path d="M2 12.5c2.3-1.9 4.7-1.9 7 0s4.7 1.9 7 0 4.7-1.9 7 0" />
        <path d="M2 17.5c2.3-1.9 4.7-1.9 7 0s4.7 1.9 7 0 4.7-1.9 7 0" />
      </symbol>
      <symbol id="i-coffee" viewBox="0 0 24 24">
        <path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z" />
        <path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3M2 21h16" />
      </symbol>
      <symbol id="i-key" viewBox="0 0 24 24">
        <circle cx="7.5" cy="16.5" r="4.2" />
        <path d="m10.5 13.5 8-8 2.2 2.2-2 2 1.8 1.8-2.7 2.7-1.8-1.8-1.3 1.3" />
      </symbol>
      <symbol id="i-sunset" viewBox="0 0 24 24">
        <path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M16 6l-4-4-4 4M16 18a4 4 0 0 0-8 0" />
      </symbol>
      <symbol id="i-sparkles" viewBox="0 0 24 24">
        <path d="M12 3l1.7 5.8L19.5 10.5l-5.8 1.7L12 18l-1.7-5.8L4.5 10.5l5.8-1.7L12 3Z" />
        <path d="M19 15.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3Z" />
      </symbol>
      <symbol id="i-flame" viewBox="0 0 24 24">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
      </symbol>
      <symbol id="i-moon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></symbol>
      <symbol id="i-cocktail" viewBox="0 0 24 24">
        <path d="M4 4h16l-8 9-8-9Z M12 13v7M8 20h8M7.5 8h9" />
      </symbol>
      <symbol id="i-cloche" viewBox="0 0 24 24">
        <path d="M4 17a8 8 0 0 1 16 0M3 17h18M12 6v3M10 6h4" />
      </symbol>
      <symbol id="i-suitcase" viewBox="0 0 24 24">
        <rect x="5" y="7" width="14" height="13" rx="2.5" />
        <path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7M9 20v1.5M15 20v1.5M9 11v5M15 11v5" />
      </symbol>
      <symbol id="i-leaf" viewBox="0 0 24 24">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </symbol>
      <symbol id="i-snowflake" viewBox="0 0 24 24">
        <path d="M12 2v20M4.2 6.5l15.6 9M4.2 17.5l15.6-9" />
        <path d="M12 6 9.5 3.5M12 6l2.5-2.5M12 18l-2.5 2.5M12 18l2.5 2.5M6.2 10.2 3 10M6.2 13.8 3 14M17.8 10.2 21 10M17.8 13.8 21 14" />
      </symbol>
      <symbol id="i-car" viewBox="0 0 24 24">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
        <circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /><path d="M9 17h6" />
      </symbol>
      <symbol id="i-compass" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" />
      </symbol>
      <symbol id="i-map-pin" viewBox="0 0 24 24">
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
      </symbol>
      <symbol id="i-phone" viewBox="0 0 24 24">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" />
      </symbol>
      <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9" /></symbol>
      <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 4.5 4.5L19 7" /></symbol>
      <symbol id="i-calendar" viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
      </symbol>
      <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <rect x="4" y="10" width="16" height="11" rx="2.5" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-receipt" viewBox="0 0 24 24">
        <path d="M5 3h14v18l-2.3-1.5L14.4 21l-2.4-1.5L9.6 21l-2.3-1.5L5 21V3Z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </symbol>
      <symbol id="i-dice" viewBox="0 0 24 24">
        <rect x="4" y="4" width="16" height="16" rx="3.5" />
        <circle cx="8.6" cy="8.6" r="1.1" fill="currentColor" stroke="none" />
        <circle cx="15.4" cy="15.4" r="1.1" fill="currentColor" stroke="none" />
        <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      </symbol>
    </svg>
  );
}

function Badge({ tone, icon, children }) {
  return (
    <span className={`badge badge-${tone}`}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </span>
  );
}

function Facts({ items }) {
  return (
    <dl className="facts-list">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Note({ children }) {
  return <p className="note">{children}</p>;
}

function Links({ links }) {
  return (
    <div className="stop-links">
      {links.map((link) => {
        const external = link.href.startsWith('http');
        return (
          <a
            key={link.label}
            className={`pill-link${link.primary ? ' primary' : ''}`}
            href={link.href}
            {...(external ? { target: '_blank', rel: 'noopener' } : {})}
          >
            <Icon name={link.icon || 'arrow'} />
            {link.label}
          </a>
        );
      })}
    </div>
  );
}

function StopCard({ time, ampm, icon, badge, title, sub, weather, signature, children }) {
  return (
    <article className={`stop-row${signature ? ' is-signature' : ''}`} data-weather={weather}>
      <div className="stop-time"><span className="time">{time}</span><span className="ampm">{ampm}</span></div>
      <div className="stop-rail" aria-hidden="true"><span className="dot" /></div>
      <details className="stop-card">
        <summary>
          <span className="stop-icon"><Icon name={icon} className="ic" /></span>
          <span className="stop-main">
            <span className="badge-row">{badge}</span>
            <span className="stop-title">{title}</span>
            <span className="stop-sub">{sub}</span>
          </span>
          <span className="chev" aria-hidden="true"><Icon name="chevron" /></span>
        </summary>
        <div className="stop-body">{children}</div>
      </details>
    </article>
  );
}

function CozyBanner({ children, onOff }) {
  return (
    <div className="cozy-banner" role="status">
      <p><Icon name="snowflake" />{children}</p>
      <button type="button" className="js-cozy-off" onClick={onOff}>Switch to clear-weather plan</button>
    </div>
  );
}

/* ---------- Header & hero ---------- */

function Hero() {
  const [flakes] = useState(makeFlakes);
  return (
    <section className="hero" id="top" aria-labelledby="heroTitle">
      <div className="hero-moon" aria-hidden="true" />
      <div className="hero-snow" id="heroSnow" aria-hidden="true">
        {flakes.map((flake) => <span key={flake.id} className="flake" style={flake.style} />)}
      </div>
      <div className="hero-inner">
        <p className="hero-eyebrow"><span>January 2–3, 2027</span> · <span>Tarrytown-on-Hudson</span></p>
        <h1 className="hero-title" id="heroTitle">Our <em>Anniversary</em> Weekend</h1>
        <div className="hero-ornament" aria-hidden="true">
          <Icon name="heart" />
        </div>
        <p className="hero-copy">Two slow winter days on the Hudson — pizza in Sleepy Hollow, a golden sunset from the estate, dinner at Goosefeather, and a waterfront brunch before the train home.</p>
        <div className="hero-facts" aria-label="Weekend highlights">
          <span className="fact"><Icon name="cloche" /><span><strong>Goosefeather</strong><span className="sep"> · </span>8:30&nbsp;PM</span></span>
          <span className="fact"><Icon name="waves" /><span><strong>Sailhouse brunch</strong><span className="sep"> · </span>12:00&nbsp;PM</span></span>
          <span className="fact"><Icon name="suitcase" /><span><strong>Checkout</strong><span className="sep"> · </span>11:00&nbsp;AM</span></span>
        </div>
        <a className="hero-scroll" href="#itinerary"><span>Open the weekend</span><Icon name="chevron" /></a>
      </div>

      {/* Stylized Hudson River + lighthouse landscape */}
      <svg className="hero-landscape" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#33294a" />
            <stop offset="1" stopColor="#1a2037" />
          </linearGradient>
          <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2338" />
            <stop offset="1" stopColor="#0a1322" />
          </linearGradient>
          <linearGradient id="riverGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#35405f" />
            <stop offset="0.55" stopColor="#1a2740" />
            <stop offset="1" stopColor="#0a1322" />
          </linearGradient>
          <linearGradient id="lightBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffe7b8" stopOpacity=".55" />
            <stop offset="1" stopColor="#ffe7b8" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffe8b9" stopOpacity=".8" />
            <stop offset="1" stopColor="#ffe8b9" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="warmShore" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#e8c896" stopOpacity="0" />
            <stop offset="0.45" stopColor="#e8c896" stopOpacity=".25" />
            <stop offset="1" stopColor="#e8c896" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* distant hills */}
        <path fill="url(#hillBack)" d="M0 152 C150 118 290 108 440 132 C590 156 680 94 840 106 C990 117 1100 158 1250 134 C1340 120 1400 128 1440 122 L1440 260 L0 260 Z" />
        <path fill="url(#hillFront)" d="M0 188 C170 166 300 180 460 190 C630 201 760 152 930 166 C1080 178 1210 204 1440 174 L1440 260 L0 260 Z" />
        {/* river */}
        <rect x="0" y="198" width="1440" height="62" fill="url(#riverGrad)" />
        <rect x="0" y="198" width="1440" height="7" fill="url(#warmShore)" opacity=".7" />
        {/* moon / light reflections on water */}
        <g fill="#f4d6a3" opacity=".35">
          <rect x="1040" y="210" width="120" height="2" rx="1" />
          <rect x="1058" y="219" width="84" height="2" rx="1" opacity=".7" />
          <rect x="1072" y="228" width="56" height="2" rx="1" opacity=".5" />
          <rect x="1084" y="237" width="32" height="2" rx="1" opacity=".4" />
        </g>
        {/* shoreline lights */}
        <g fill="#f6d69f">
          <circle cx="260" cy="186" r="2" opacity=".8" />
          <circle cx="289" cy="181" r="1.4" opacity=".6" />
          <circle cx="318" cy="185" r="1.8" opacity=".7" />
          <circle cx="610" cy="179" r="1.5" opacity=".55" />
          <circle cx="645" cy="184" r="2" opacity=".7" />
          <circle cx="918" cy="172" r="1.5" opacity=".55" />
          <circle cx="948" cy="176" r="1.8" opacity=".65" />
        </g>
        {/* lighthouse on the right shore */}
        <g>
          <circle cx="1224" cy="148" r="42" fill="url(#lampGlow)" opacity=".65" />
          <polygon className="beam" points="1232,148 1440,116 1440,160" fill="url(#lightBeam)" />
          <polygon className="beam" points="1216,148 1020,126 1020,166" fill="url(#lightBeam)" opacity=".45" />
          <path d="M1215 150h18l-2 46h-14z" fill="#0a1322" />
          <path d="M1218 150h12v-8h-12z" fill="#0f1a2c" />
          <path d="M1216 142h16l-3-7h-10z" fill="#0a1322" />
          <rect x="1221" y="136" width="6" height="6" rx="1" fill="#ffe6b3" />
          <path d="M1224 131v5" stroke="#0a1322" strokeWidth="2" strokeLinecap="round" />
          <path d="M1210 196h28" stroke="#0a1322" strokeWidth="3" strokeLinecap="round" />
        </g>
        {/* foreground */}
        <path fill="#080f1c" d="M0 222 C120 208 230 218 360 230 C520 244 700 226 860 232 C1040 239 1240 222 1440 234 L1440 260 L0 260 Z" opacity=".82" />
      </svg>
    </section>
  );
}

/* ---------- Saturday ---------- */

function SaturdayPanel({ hidden, onCozyOff }) {
  return (
    <section className="panel" id="panel-saturday" role="tabpanel" aria-labelledby="tab-saturday" tabIndex={0} hidden={hidden}>
      <header className="panel-head">
        <p className="eyebrow">Day One · Saturday, January 2</p>
        <h2>Arrival, sunset&nbsp;&amp; <em>Goosefeather</em></h2>
        <p className="panel-lede">A gentle pace from Grand Central to the Hudson: a cozy pizza lunch in Sleepy Hollow, a flexible wander along Sleepy Hollow's RiverWalk to the 1883 lighthouse and Kingsland Point Park, check-in at the estate, sunset, a dedicated sauna &amp; pool block, an anniversary dinner in the King Mansion, and board games back at the hotel.</p>
        <div className="meta-chips">
          <span className="chip"><Icon name="train" />11:25&nbsp;AM train · arrives 12:18&nbsp;PM</span>
          <span className="chip"><Icon name="key" />Check-in 4:00&nbsp;PM</span>
          <span className="chip"><Icon name="sunset" />Sunset 4:38&nbsp;PM</span>
          <span className="chip accent"><Icon name="cloche" />Goosefeather · 8:30&nbsp;PM booked</span>
        </div>
      </header>

      <CozyBanner onOff={onCozyOff}>Cozy plan is on — outdoor strolls are swapped for warm indoor backups.</CozyBanner>

      <div className="timeline" aria-label="Saturday timeline">
        <StopCard
          time="11:25"
          ampm="AM"
          icon="train"
          badge={<Badge tone="transit">Transit</Badge>}
          title="Metro-North to Tarrytown"
          sub="Grand Central → Tarrytown · 53 min · Hudson Line"
        >
          <p>Board the <strong>11:25&nbsp;AM local</strong> at Grand Central and step off in Tarrytown at <strong>12:18&nbsp;PM</strong> — right around noon. Every weekend train is off-peak; tickets are in the MTA TrainTime app or at the station.</p>
          <Facts items={[
            ['Departs', `Grand Central · 11:25${NB}AM`],
            ['Arrives', `Tarrytown · 12:18${NB}PM`],
            ['Ride', '53 min · Hudson Line local'],
            ['Tickets', 'TrainTime app or station machine'],
          ]} />
          <Links links={[{ label: 'Hudson Line schedule', href: URLS.mta, icon: 'arrow' }]} />
        </StopCard>

        <StopCard
          time="12:35"
          ampm="PM"
          icon="utensils"
          badge={<Badge tone="walkin">Walk-in</Badge>}
          title="Lunch at Beekman Ale House"
          sub="Sleepy Hollow · cozy booths, tavern pizza & tiramisu"
        >
          <p>Walk 12–15 minutes north from the station and settle into a booth at <strong>Beekman Ale House</strong>. It's walk-in only, opens at noon, and gets busier after 2&nbsp;PM — arriving around 12:35 is an easy, relaxed time to walk in. Share a tavern-style pizza with wings or a salad, and save room for tiramisu.</p>
          <Facts items={[
            ['Where', '92 Beekman Ave, Sleepy Hollow'],
            ['Hours', `Noon–midnight · kitchen until 11${NB}PM`],
            ['Good to know', 'Walk-in only · opens at noon'],
            ['Phone', '(845) 827-3505'],
          ]} />
          <Note><strong>Luggage tip:</strong> you'll have your bags until the 4:00&nbsp;PM check-in, so a small weekender or backpack makes this stop easiest. With a rolling suitcase, take the 3-minute Uber from the station instead of walking.</Note>
          <Links links={[
            { label: 'Map', href: URLS.beekmanMap, icon: 'map-pin', primary: true },
            { label: 'Call', href: 'tel:+18458273505', icon: 'phone' },
            { label: 'Website', href: URLS.beekmanSite, icon: 'arrow' },
          ]} />
        </StopCard>

        <StopCard
          time="1:50"
          ampm="PM"
          icon="waves"
          weather="outdoor"
          badge={<Badge tone="outdoor">Outdoor</Badge>}
          title="Sleepy Hollow RiverWalk to the Lighthouse"
          sub="Beekman Ave → Edge-on-Hudson → 1883 lighthouse → Kingsland Point Park · out-and-back"
        >
          <p>Walk west on Beekman Avenue to the river and join the <strong>Edge-on-Hudson RiverWalk</strong> — a waterfront promenade and lawns with an amphitheater-style overlook facing the Cuomo Bridge and the Manhattan skyline. Head north along the flat paved path to the <strong>1883 Sleepy Hollow Lighthouse</strong>, a cast-iron “sparkplug” light restored in 2024 (tours run seasonally, so January is exterior-only), then on to <strong>Kingsland Point Park</strong> at the mouth of the Pocantico River — lawns, picnic areas and restrooms — before strolling back south to Beekman Avenue. About 2.5 miles out and back in all.</p>
          <p>The afternoon has room to breathe. Linger at the overlook and on the Kingsland Point lawns, browse along Beekman Avenue on the way back, or turn at the lighthouse and finish early — the walk leaves a long, comfortable buffer before 4:00&nbsp;PM check-in, and a short Uber from Beekman Avenue takes you to the estate.</p>
          <Facts items={[
            ['Route', 'Beekman Ave → Edge-on-Hudson → Lighthouse → Kingsland Point → back'],
            ['Time', '~2.5 mi out-and-back · 65–75 min with lingering'],
            ['Views', 'Edge-on-Hudson Overlook · 1883 lighthouse · Pocantico mouth'],
            ['Good to know', 'Flat paved path · restrooms at Kingsland Point · lighthouse tours seasonal'],
          ]} />
          <Note><strong>Bags &amp; layers:</strong> a small weekender or backpack makes this easy; with a rolling suitcase, turn at the lighthouse and Uber to the estate from Beekman Avenue. The path is fully exposed to the wind, so hats, gloves and grip soles are on the packing list.</Note>
          <Links links={[
            { label: 'Map', href: URLS.riverwalkMap, icon: 'map-pin', primary: true },
            { label: 'Lighthouse guide', href: URLS.lighthouse, icon: 'arrow' },
            { label: 'Kingsland Point Park', href: URLS.kingsland, icon: 'arrow' },
          ]} />
        </StopCard>

        <StopCard
          time="1:50"
          ampm="PM"
          icon="coffee"
          weather="cozy"
          badge={<Badge tone="cozy">Cozy plan</Badge>}
          title="Dessert, then coffee in the lobby"
          sub="Linger over tiramisu · warm Uber to the estate"
        >
          <p>Trade the waterfront walk for a second coffee and tiramisu at Beekman, then order a warm Uber to <strong>Tarrytown House Estate</strong> — you'll arrive around 3:15&nbsp;PM. Check-in opens at 4&nbsp;PM, so settle into the lobby with a Caffè Vergnano coffee and enjoy the mansions from the inside.</p>
          <Facts items={[
            ['First stop', 'Beekman Ale House · dessert & coffee'],
            ['Then', 'Uber to the estate (~9–10 min)'],
            [`Before 4${NB}PM`, 'Lobby coffee · mansions & grounds'],
          ]} />
        </StopCard>

        <StopCard
          time="3:15"
          ampm="PM"
          icon="coffee"
          badge={<Badge tone="morning">Before check-in</Badge>}
          title="Arrive early & settle in with coffee"
          sub="Caffè Vergnano in the lobby · mansions & grounds · room at 4:00 PM"
        >
          <p>You'll reach the estate around <strong>3:15&nbsp;PM</strong>, while check-in opens at 4:00&nbsp;PM. Keep your bags with you, order a Caffè Vergnano coffee in the lobby, and take a first slow look around the mansions and grounds.</p>
          <Facts items={[
            ['Arrive', `~3:15${NB}PM · bags stay with you`],
            ['Lobby', 'Caffè Vergnano coffee · mansions'],
            ['Grounds', 'Terrace · Statue Garden · lawns'],
            ['Check-in', `Opens 4:00${NB}PM`],
          ]} />
        </StopCard>

        <StopCard
          time="4:00"
          ampm="PM"
          icon="key"
          badge={<Badge tone="morning">Check-in</Badge>}
          title="Check in at Tarrytown House Estate"
          sub="49 E Sunnyside Lane · front desk at 4:00 PM"
        >
          <p>At 4:00&nbsp;PM, check in at the front desk and head up to your room in the <strong>King Mansion</strong> — only ten rooms, stairs only, antique furnishings, and a private Hudson-view balcony in some.</p>
          <Facts items={[
            ['Check-in', `4:00${NB}PM · checkout 11:00${NB}AM`],
            ['Rooms', 'King Mansion · stairs only · some balconies'],
            ['Amenities', 'Heated indoor pool · sauna · Peloton'],
            ['Offer', 'HOLIDAY26 or Rise & Shine'],
          ]} />
          <Note><strong>Hotel note:</strong> no shuttle — the estate is about 2.8 miles from Tarrytown station. Front desk is staffed 8&nbsp;AM–11&nbsp;PM.</Note>
          <Links links={[
            { label: 'Map', href: URLS.estateMap, icon: 'map-pin', primary: true },
            { label: 'Hotel website', href: URLS.estateSite, icon: 'arrow' },
          ]} />
        </StopCard>

        <StopCard
          time="4:15"
          ampm="PM"
          icon="sunset"
          badge={<Badge tone="golden">Golden hour</Badge>}
          title="Sunset on the Hudson"
          sub="Sunset at 4:38 PM · terrace, Statue Garden or your balcony"
        >
          <p>Drop your bags and head out for golden hour — the sun slips behind the Hudson at <strong>4:38&nbsp;PM</strong>. The terrace and Statue Garden overlook the river, and a King Mansion balcony is the spot to open a bottle of something cold and watch the sky turn.</p>
          <Facts items={[
            ['Sunset', `4:38${NB}PM`],
            ['Best spots', 'Terrace · Statue Garden · balcony'],
            ['Bring', 'Warm layers — January on the water'],
          ]} />
        </StopCard>

        <StopCard
          time="4:50"
          ampm="PM"
          icon="waves"
          badge={<Badge tone="golden">Wellness</Badge>}
          title="Sauna & pool time"
          sub="Heated indoor pool & sauna · a dedicated block before dinner"
        >
          <p>This block is just for the <strong>heated indoor pool and sauna</strong> — no sightseeing, no rush. Bring swimsuits, soak, float and thaw out, then head back to the room with plenty of time to shower and dress for dinner.</p>
          <Facts items={[
            ['Where', 'Indoor pool & sauna · on property'],
            ['When', `4:50–6:00${NB}PM · dedicated block`],
            ['Pack', 'Swimsuits · room key'],
            ['Then', 'Back to the room to change'],
          ]} />
        </StopCard>

        <StopCard
          time="6:00"
          ampm="PM"
          icon="heart"
          badge={<Badge tone="ustime">Us time</Badge>}
          title="Us time at the estate"
          sub="Fire pits, balcony views & a slow toast in the room"
        >
          <p>After the pool and sauna, the rest of the late afternoon is unhurried and on property. Claim seats at the <strong>fire pits at the Goosefeather lounge</strong>, open a bottle in the room and watch the blue hour settle over the Hudson from the balcony, or stay cozy inside — a snack or cocktail in the lounge hits the spot if you're peckish.</p>
          <Facts items={[
            ['Plan', 'Unhurried time together — just us'],
            ['At the estate', 'Fire pits · lounge · balcony · room'],
            ['Pre-dinner', 'Snack or cocktail at Goosefeather lounge'],
            ['Next', `Rest & dress at 6:45${NB}PM`],
          ]} />
        </StopCard>

        <StopCard
          time="6:45"
          ampm="PM"
          icon="moon"
          badge={<Badge tone="morning">Downtime</Badge>}
          title="Rest, dress & recharge"
          sub="Back to the room · anniversary outfit · no rush"
        >
          <p>Head back to the room to unwind, change for dinner and enjoy a little quiet time together. Dinner isn't until 8:30&nbsp;PM, so there's no need to rush — put on something festive, play a little music and toast the weekend before heading over to the King Mansion.</p>
          <Facts items={[
            ['Dinner', `8:30${NB}PM · Goosefeather`],
            ['Dress', 'Festive smart-casual'],
            ['Bring', 'Anniversary card'],
          ]} />
        </StopCard>

        <StopCard
          time="7:45"
          ampm="PM"
          icon="cocktail"
          badge={<Badge tone="golden">Before dinner</Badge>}
          title="Cocktails by the fire pits"
          sub="Goosefeather lounge · pre-dinner toast"
        >
          <p>Walk over to Goosefeather a little early and start the evening with a cocktail by the fire pits or in the lounge. It's a relaxed way to ease into dinner.</p>
          <Facts items={[
            ['Where', 'Goosefeather lounge · fire pits'],
            ['When', `About 7:45–8:30${NB}PM`],
            ['Order', 'A pre-dinner cocktail or mocktail'],
          ]} />
        </StopCard>

        <StopCard
          time="8:30"
          ampm="PM"
          icon="cloche"
          signature
          badge={<Badge tone="booked" icon="check">Booked</Badge>}
          title="Anniversary dinner at Goosefeather"
          sub="King Mansion · Chef Dale Talde's Cantonese kitchen · Michelin Guide listed"
        >
          <p>Your table is booked for <strong>8:30&nbsp;PM</strong>. Goosefeather is Chef Dale Talde's Cantonese restaurant inside the estate's historic King Mansion — 2026 Michelin Guide listed, and a space that manages to feel both grand and intimate. Jan 2 is the last dinner service before a short renovation closure (Jan 3–8), so the room should have a festive buzz.</p>
          <Facts items={[
            ['Reserved', `8:30${NB}PM · booked`],
            ['Where', 'King Mansion · on property'],
            ['Phone', '(914) 829-5454'],
            ['Good to know', 'Last service before Jan 3–8 closure'],
          ]} />
          <Note><strong>After dinner:</strong> take a slow stroll of the lit grounds or linger by the fire pits, then head back to the hotel for board games and relaxation.</Note>
          <Links links={[
            { label: 'Map', href: URLS.goosefeatherMap, icon: 'map-pin', primary: true },
            { label: 'Call', href: 'tel:+19148295454', icon: 'phone' },
            { label: 'Website', href: URLS.goosefeatherSite, icon: 'arrow' },
          ]} />
        </StopCard>

        <StopCard
          time="10:15"
          ampm="PM"
          icon="dice"
          badge={<Badge tone="ustime">Us time</Badge>}
          title="Board games & relaxation at the hotel"
          sub="Back to the room or lounge · games, a nightcap, nowhere to be"
        >
          <p>The night winds down at the hotel — pull out a board game or a deck of cards in the room or a lounge corner, pour a nightcap, and let the evening stretch as long as it wants. Nothing is scheduled after dinner; this is the slow, cozy ending to day one.</p>
          <Facts items={[
            ['Where', 'Room or hotel lounge'],
            ['Bring', 'A favorite board game or cards'],
            ['When', `After dinner · ~10:15${NB}PM onward`],
            ['Mood', 'Relaxed, unhurried, no alarm'],
          ]} />
        </StopCard>
      </div>
    </section>
  );
}

/* ---------- Sunday ---------- */

function SundayPanel({ hidden, onCozyOff }) {
  return (
    <section className="panel" id="panel-sunday" role="tabpanel" aria-labelledby="tab-sunday" tabIndex={0} hidden={hidden}>
      <header className="panel-head">
        <p className="eyebrow">Day Two · Sunday, January 3</p>
        <h2>A slow morning&nbsp;&amp; <em>waterfront brunch</em></h2>
        <p className="panel-lede">No alarm, no agenda. Sleep in, linger over coffee, take one last wander around the estate, check out at 11 with your bags in hand, then settle into a window table at The Sailhouse — brunch on the Hudson, a slow harbor walk to the station, and the 3:03 express home.</p>
        <div className="meta-chips">
          <span className="chip"><Icon name="coffee" />No alarm · slow start</span>
          <span className="chip"><Icon name="suitcase" />Checkout 11:00&nbsp;AM</span>
          <span className="chip"><Icon name="waves" />Sailhouse brunch · 12:00&nbsp;PM</span>
          <span className="chip"><Icon name="waves" />Harbor walk · 1:40&nbsp;PM</span>
          <span className="chip accent"><Icon name="train" />Home on the 3:03&nbsp;PM express</span>
        </div>
      </header>

      <CozyBanner onOff={onCozyOff}>Cozy plan is on — the estate stroll becomes extra room time, and the harbor walk becomes a short Uber to the station.</CozyBanner>

      <div className="timeline" aria-label="Sunday timeline">
        <StopCard
          time="9:15"
          ampm="AM"
          icon="coffee"
          badge={<Badge tone="morning">Slow morning</Badge>}
          title="Wake up slowly"
          sub="No alarm · room-service coffee or save room for brunch"
        >
          <p>Let yourselves sleep in — this morning has nothing on the schedule except brunch at noon. There's no buffet breakfast on the plan: order room-service coffee or a light bite in bed if you like, or keep it simple and save your appetite for The Sailhouse.</p>
          <Facts items={[
            ['Wake', 'Whenever you like — no alarm'],
            ['In-room', 'Room-service coffee or breakfast (optional)'],
            ['Brunch', `Save room — The Sailhouse at 12:00${NB}PM`],
          ]} />
        </StopCard>

        <StopCard
          time="9:45"
          ampm="AM"
          icon="heart"
          badge={<Badge tone="morning">Downtime</Badge>}
          title="Enjoy the room & pack slowly"
          sub="Balcony views · long shower · no rush"
        >
          <p>This is the part Sunday is for: enjoying the room you came for. Linger over coffee, take in the view or balcony, and pack at an unhurried pace. Checkout is at 11:00&nbsp;AM and you'll take your bags with you when you go — no front desk drop — so keep everything together and easy to carry.</p>
          <Facts items={[
            ['Checkout', `By 11:00${NB}AM`],
            ['Bags', 'With you when you leave — no bag drop'],
            ['Before you leave', 'Double-check the room for chargers & jewelry'],
          ]} />
        </StopCard>

        <StopCard
          time="10:15"
          ampm="AM"
          icon="leaf"
          weather="outdoor"
          badge={<Badge tone="outdoor">Outdoor</Badge>}
          title="One last estate stroll"
          sub="Statue Garden, terrace & lawns · before checkout"
        >
          <p>Before you check out, take a gentle loop of the 26-acre estate: the <strong>Statue Garden</strong>, the terrace overlooking the Hudson and the lawns around the historic mansions. It's a quiet, romantic way to say goodbye to the property — and much easier without bags.</p>
          <Facts items={[
            ['Where', 'Statue Garden · terrace · lawns'],
            ['Time', '20–30 minutes, unhurried'],
            ['Why now', 'Bags stay in the room until checkout'],
            ['Watch for', 'Ice on paths — wear shoes with grip'],
          ]} />
        </StopCard>

        <StopCard
          time="10:15"
          ampm="AM"
          icon="coffee"
          weather="cozy"
          badge={<Badge tone="cozy">Cozy plan</Badge>}
          title="Extra room time & slow coffee"
          sub="Stay cozy · enjoy the room and the view a little longer"
        >
          <p>The cozy plan trades the walk for a few more minutes in the room — a slow coffee, the view from the window or balcony, and a relaxed finish to packing before checkout. You'll still have plenty of time to get to The Sailhouse for a noon table.</p>
          <Facts items={[
            ['Instead of walking', 'Extra time in the room'],
            ['Then', `Finish packing & check out at 11:00${NB}AM`],
            ['Uber', '~10 min to The Sailhouse'],
          ]} />
        </StopCard>

        <StopCard
          time="11:00"
          ampm="AM"
          icon="suitcase"
          badge={<Badge tone="transit">Checkout</Badge>}
          title="Check out with bags in hand"
          sub="11:00 AM checkout · no bag drop · everything comes with you"
        >
          <p>Check out by 11:00&nbsp;AM and keep your bags with you — no front desk drop, no coming back. Linger over a Caffè Vergnano coffee in the lobby or take one more look at the terrace, then at <strong>11:35&nbsp;AM</strong> take an Uber with your bags to The Sailhouse (~10 minutes, about 3 miles), arriving just before noon with time to settle in.</p>
          <Facts items={[
            ['Checkout', `By 11:00${NB}AM`],
            ['Bags', 'With you — no front desk drop'],
            ['Uber', `~11:35${NB}AM · ~10 min to The Sailhouse`],
            ['Arrive', `The Sailhouse ~11:45${NB}AM`],
          ]} />
        </StopCard>

        <StopCard
          time="12:00"
          ampm="PM"
          icon="waves"
          signature
          badge={<Badge tone="target" icon="heart">Anniversary brunch</Badge>}
          title="Waterfront brunch at The Sailhouse"
          sub="238 Green St, Tarrytown · window table · heated dining room"
        >
          <p>Sunday's finale: brunch at <strong>The Sailhouse</strong> on the Tarrytown waterfront, with a window table in the heated indoor dining room and views across the Hudson toward the Mario Cuomo Bridge. You'll arrive with your bags — The Sailhouse allows bags at the table, so tuck them beside you while you settle in.</p>
          <p>Brunch is served <strong>11&nbsp;AM–4&nbsp;PM</strong>, with our table at <strong>12:00&nbsp;PM</strong> by the windows in the heated indoor dining room and an anniversary note on the reservation.</p>
          <Facts items={[
            ['Where', '238 Green St, Tarrytown'],
            ['Brunch', `Sat & Sun · 11${NB}AM–4${NB}PM`],
            ['Table', `12:00${NB}PM · indoor dining · window seat`],
            ['Bags', 'Welcome at the table — beside you'],
          ]} />
          <Note><strong>Order:</strong> share something sweet (French toast or the Sailhouse Stack) and something savory (Dockside Avo Smash or The Hudson Fold), with coffee or a celebratory drink to toast the weekend.</Note>
          <Links links={[
            { label: 'Map', href: URLS.sailhouseMap, icon: 'map-pin', primary: true },
            { label: 'Call', href: 'tel:+18666461186', icon: 'phone' },
            { label: 'Website', href: URLS.sailhouseSite, icon: 'arrow' },
          ]} />
        </StopCard>

        <StopCard
          time="1:40"
          ampm="PM"
          icon="waves"
          weather="outdoor"
          badge={<Badge tone="outdoor">Outdoor</Badge>}
          title="Tarrytown Harbor walk to the station"
          sub="Sailhouse → marina → Pierson Park → Scenic Hudson esplanade → station · ~0.9 mi"
        >
          <p>Walk off brunch along the water. This is Tarrytown Harbor itself — Saturday's walk stays up in Sleepy Hollow, so this south esplanade is entirely new. From The Sailhouse, follow Green Street past the <strong>Tarrytown Marina</strong> to <strong>Pierson Park</strong> — lawns, a boardwalk and a viewing platform facing the Cuomo Bridge — then continue onto the <strong>Scenic Hudson RiverWalk Park</strong> esplanade: a 5.2-acre riverfront with native-plant gardens, grass terraces and a prominent overlook toward the Manhattan skyline. It's about 0.9 miles on flat pavement, 20–25 minutes with photo stops, ending right at Tarrytown station with an easy buffer for the 3:03&nbsp;PM express.</p>
          <Facts items={[
            ['Route', 'Sailhouse → marina → Pierson Park → Scenic Hudson esplanade → station'],
            ['Distance', '~0.9 mi · 20–25 min with stops'],
            ['Views', 'Tarrytown Harbor · river esplanade · Cuomo Bridge · skyline'],
            ['Good to know', 'Flat paved path · bags stay with you · dress warm'],
          ]} />
          <Note><strong>Bags:</strong> the whole route is flat and paved, so roll or carry them straight to the platform at the end of the esplanade.</Note>
          <Links links={[
            { label: 'Map', href: URLS.piersonMap, icon: 'map-pin', primary: true },
            { label: 'RiverWalk park', href: URLS.scenicHudson, icon: 'arrow' },
          ]} />
        </StopCard>

        <StopCard
          time="1:40"
          ampm="PM"
          icon="car"
          weather="cozy"
          badge={<Badge tone="cozy">Cozy plan</Badge>}
          title="Uber with bags to Tarrytown station"
          sub={`Straight from The Sailhouse · ~4–5 min · platform by ~1:50${NB}PM`}
        >
          <p>The cozy plan calls an Uber from The Sailhouse straight to Tarrytown station (~0.7 miles, 4–5 minutes), landing on the platform by around 1:50&nbsp;PM with an easy buffer for the 3:03&nbsp;PM express. The 2:03&nbsp;PM express is the earlier option for a quick finish.</p>
          <Facts items={[
            ['Sailhouse → station', '~0.7 mi · 4–5 min Uber'],
            ['Hotel stop', 'None — bags stay with you'],
            ['Buffer', `Platform by ~1:50${NB}PM for the 3:03${NB}PM train`],
            ['Earlier option', `2:03${NB}PM express`],
          ]} />
        </StopCard>

        <StopCard
          time="3:03"
          ampm="PM"
          icon="train"
          badge={<Badge tone="transit">Transit</Badge>}
          title="Metro-North express home"
          sub="Tarrytown → Grand Central · 3:03–3:52 PM"
        >
          <p>The <strong>3:03&nbsp;PM express</strong> gets you back to Grand Central at <strong>3:52&nbsp;PM</strong>. Later trains run at 3:50&nbsp;PM local (arr. 4:44), 4:18&nbsp;PM (arr. 5:19) and 4:46&nbsp;PM (arr. 5:44).</p>
          <Facts items={[
            ['Departs', `Tarrytown · 3:03${NB}PM`],
            ['Arrives', `Grand Central · 3:52${NB}PM`],
            ['Later trains', '3:50 local · 4:18 · 4:46'],
            ['Tickets', 'TrainTime app or station machine'],
          ]} />
          <Links links={[{ label: 'Hudson Line schedule', href: URLS.mta, icon: 'arrow' }]} />
        </StopCard>
      </div>
    </section>
  );
}

/* ---------- Plan & Book (passphrase-gated) ---------- */

function PlanGate({ onUnlock }) {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  function handleSubmit(event) {
    event.preventDefault();
    const attempt = passphrase.trim().toLowerCase();
    if (attempt && rot13(attempt) === PLAN_PASS_ROT13) {
      setPassphrase('');
      setError('');
      onUnlock();
      return;
    }
    setError('That passphrase doesn’t match. Try again.');
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }

  return (
    <div className="plan-gate no-print">
      <header className="panel-head">
        <p className="eyebrow">Private · Passphrase required</p>
        <h2>Plan, book &amp; <em>breathe easy</em></h2>
        <p className="panel-lede">Bookings, trains, contacts, and the cost estimate are kept behind a passphrase. Unlock once and this device remembers you.</p>
      </header>
      <form className="lg-card gate-card" onSubmit={handleSubmit} aria-labelledby="gateTitle">
        <h3 id="gateTitle"><Icon name="lock" />Unlock Plan &amp; Book</h3>
        <p className="gate-sub">Enter the passphrase to see the booking checklist, train options, contacts, and cost estimate.</p>
        <div className="gate-form">
          <label className="gate-label" htmlFor="planPassphrase">Passphrase</label>
          <div className="gate-row">
            <input
              ref={inputRef}
              className="gate-input"
              id="planPassphrase"
              name="plan-passphrase"
              type="password"
              value={passphrase}
              onChange={(event) => {
                setPassphrase(event.target.value);
                if (error) setError('');
              }}
              placeholder="Passphrase"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby="gateError"
            />
            <button className="gate-submit" type="submit"><Icon name="lock" />Unlock</button>
          </div>
          <p className="gate-error" id="gateError" role="alert">{error}</p>
        </div>
        <p className="gate-hint"><strong>Saved on this device</strong> once unlocked. You can lock it again at any time.</p>
      </form>
    </div>
  );
}

function PlanPanel({ onLock }) {
  const [checks, setChecks] = useState(readChecks);

  function toggleCheck(id) {
    const next = { ...checks, [id]: !checks[id] };
    setChecks(next);
    writeStorage(STORAGE_KEYS.checklist, JSON.stringify(next));
  }

  function resetChecks() {
    setChecks({ ...CHECK_DEFAULTS });
    removeStorage(STORAGE_KEYS.checklist);
  }

  const total = CHECK_ITEMS.length;
  const done = CHECK_ITEMS.filter((item) => checks[item.id]).length;
  const left = total - done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  let statusMessage = '';
  if (done === total) statusMessage = 'Everything’s ready — enjoy the weekend ♥';
  else if (done === 0) statusMessage = 'Start with the two anchors: Goosefeather and the hotel.';
  else if (left === 1) statusMessage = 'One last thing to go.';
  else if (done === 1) statusMessage = 'One down — the big one’s booked.';
  else statusMessage = `Nice progress — ${left} to go.`;

  return (
    <>
      <header className="panel-head">
        <p className="eyebrow">Before we go · The details</p>
        <h2>Plan, book &amp; <em>breathe easy</em></h2>
        <p className="panel-lede">Everything still to book or confirm, the trains that work, who to call, and a rough cost estimate for the weekend. Tick things off as you go — the checklist remembers your progress on this device.</p>
        <div className="meta-chips">
          <span className="chip"><Icon name="cloche" />Goosefeather booked</span>
          <span className="chip"><Icon name="calendar" />Sailhouse indoor brunch to book</span>
          <span className="chip"><Icon name="receipt" />Cost estimate · for two</span>
          <span className="chip accent"><Icon name="suitcase" />Bags stay with you</span>
        </div>
        <div className="plan-lock-row no-print">
          <button type="button" className="plan-lock-btn" onClick={onLock}><Icon name="lock" />Lock Plan &amp; Book</button>
        </div>
      </header>

      <div className="logi-grid">
        <div className="logi-col">
          <section className="lg-card" aria-labelledby="checklistTitle">
            <h3 id="checklistTitle"><Icon name="check" />Booking checklist</h3>
            <p className="lg-sub">The two big anchors are set; the rest is easy. Progress saves automatically.</p>
            <div className="progress-wrap" aria-hidden="true">
              <div className="progress-track"><div className="progress-bar" id="progressBar" style={{ width: `${pct}%` }} /></div>
              <span className="progress-text" id="progressText">{done} of {total} ready</span>
            </div>
            <ul className="checklist" id="checklist">
              {CHECK_ITEMS.map((item) => (
                <li className="check-item" key={item.id}>
                  <input
                    type="checkbox"
                    id={`ck-${item.id}`}
                    data-check={item.id}
                    checked={!!checks[item.id]}
                    onChange={() => toggleCheck(item.id)}
                  />
                  <label className="check-label" htmlFor={`ck-${item.id}`}>
                    <span className="task">{item.task}</span>
                    <span className="task-note">{item.note}</span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="checklist-foot">
              <span className="checklist-msg" id="checklistMsg" role="status">{statusMessage}</span>
              <button type="button" className="link-btn" id="resetChecklist" onClick={resetChecks}>Reset checklist</button>
            </div>
            <Links links={[
              { label: 'Reserve Sailhouse indoor dining', href: URLS.sevenRooms, icon: 'calendar', primary: true },
              { label: 'The Sailhouse website', href: URLS.sailhouseSite, icon: 'arrow' },
            ]} />
          </section>

          <section className="lg-card" aria-labelledby="tipsTitle">
            <h3 id="tipsTitle"><Icon name="heart" />Good to know</h3>
            <p className="lg-sub">Small things that make the weekend smoother.</p>
            <ul className="tip-list">
              {TIPS.map((tip) => (
                <li key={tip.strong}><strong>{tip.strong}</strong> {tip.text}</li>
              ))}
            </ul>
          </section>
        </div>

        <div className="logi-col">
          <section className="lg-card" aria-labelledby="trainsTitle">
            <h3 id="trainsTitle"><Icon name="train" />Trains that work</h3>
            <p className="lg-sub">Metro-North Hudson Line, from the official Jan 2–3, 2027 schedule. Re-verify in TrainTime.</p>
            {TRAIN_GROUPS.map((group) => (
              <div className="train-group" key={group.title}>
                <h4><Icon name="calendar" />{group.title}</h4>
                <div className="train-list">
                  {group.rows.map((row) => (
                    <div className={`train-row${row.chosen ? ' is-chosen' : ''}`} key={`${group.title}-${row.depart}-${row.arrive}`}>
                      <span className="times">{row.depart} <span className="arr">→</span> {row.arrive}</span>
                      <span className="tag">{row.tag}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <p className="train-foot">Every weekend train is off-peak. Buy tickets in the MTA TrainTime app or at the station.</p>
            <Links links={[{ label: 'Hudson Line schedule', href: URLS.mta, icon: 'arrow' }]} />
          </section>

          <section className="lg-card" aria-labelledby="contactsTitle">
            <h3 id="contactsTitle"><Icon name="phone" />Who to call</h3>
            <p className="lg-sub">Tap a number on your phone to dial.</p>
            <ul className="contact-list">
              {CONTACTS.map((contact) => {
                const external = contact.href.startsWith('http');
                return (
                  <li className="contact-item" key={contact.name}>
                    <div className="ci-main"><strong>{contact.name}</strong><span className="ci-sub">{contact.sub}</span></div>
                    <a href={contact.href} {...(external ? { target: '_blank', rel: 'noopener' } : {})}>{contact.cta}</a>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <section className="lg-card cost-card" aria-labelledby="costTitle">
        <h3 id="costTitle"><Icon name="receipt" />Cost estimate</h3>
        <p className="lg-sub">Rough estimate for two, one night (Sat Jan 2 – Sun Jan 3, 2027). Meals include 8.375% NY sales tax and 20% tip where noted. Estimates, not quotes — re-verify prices 48–72 hours before booking.</p>
        <div className="cost-layout">
          <div className="cost-summary">
            {COST_TOTALS.map((total) => (
              <div className="cost-total" key={total.label}>
                <span className="cost-kicker">{total.label}</span>
                <strong>{total.amount}</strong>
                <span className="cost-sub">{total.sub}</span>
              </div>
            ))}
            <div className="cost-total is-optional">
              <span className="cost-kicker">Optional add-ons</span>
              {COST_ADDONS.map((addon) => (
                <div className="cost-addon" key={addon.label}>
                  <span>{addon.label}</span>
                  <strong>{addon.amount}</strong>
                </div>
              ))}
            </div>
          </div>
          <ul className="cost-list">
            {COST_ITEMS.map((item) => (
              <li className={`cost-item${item.optional ? ' is-optional' : ''}`} key={item.name}>
                <div className="cost-item-head">
                  <div className="cost-item-title">
                    <strong>{item.name}</strong>
                    {item.optional ? <span className="cost-tag">Optional</span> : null}
                    <span>{item.detail}</span>
                  </div>
                  <div className="cost-amount">
                    <strong>{item.amount}</strong>
                    {item.amountNote ? <span>{item.amountNote}</span> : null}
                  </div>
                </div>
                <p className="cost-basis">{item.basis}</p>
                {item.links ? <Links links={item.links} /> : null}
              </li>
            ))}
          </ul>
          <p className="cost-fine">Core planning range ≈ $740–895 (midpoint ≈ $820). Rideshare fares are typical UberX/Lyft estimates for Westchester — surge can add 10–20%. Not included: shopping, extra drinks, room service (18% service + $10 in-room fee), or hotel incidentals.</p>
        </div>
      </section>
    </>
  );
}

/* ---------- App shell ---------- */

function AnniversaryWeekend() {
  const lenis = useLenis();
  const [activeTab, setActiveTab] = useState(readInitialTab);
  const [cozy, setCozy] = useState(readCozy);
  const [unlocked, setUnlocked] = useState(readUnlocked);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24);
  const tabRefs = useRef({});
  const printSnapshotRef = useRef(null);

  useEffect(() => {
    document.body.classList.toggle('cozy', cozy);
    writeStorage(STORAGE_KEYS.cozy, cozy ? '1' : '0');
    return () => {
      document.body.classList.remove('cozy');
    };
  }, [cozy]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function onDocumentClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }
      const link = event.target.closest('a[href^="#"]');
      // The skip link keeps native focus handling; all other in-page links ease over.
      if (!link || link.classList.contains('skip-link')) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      event.preventDefault();
      const offset = window.innerWidth <= 1040 ? 126 : 86;
      const top = Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - offset);
      if (lenis) {
        lenis.scrollTo(top, { duration: ANCHOR_SCROLL_DURATION });
      } else {
        window.scrollTo({ top, behavior: 'smooth' });
      }
      try {
        window.history.pushState(null, '', hash);
      } catch {
        /* Ignore history restrictions in embedded or sandboxed contexts. */
      }
    }
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, [lenis]);

  const openForPrint = useCallback(() => {
    if (printSnapshotRef.current) return;
    const cards = document.querySelectorAll('details.stop-card');
    printSnapshotRef.current = Array.from(cards, (card) => [card, card.open]);
    cards.forEach((card) => {
      card.open = true;
    });
  }, []);

  const restoreAfterPrint = useCallback(() => {
    if (!printSnapshotRef.current) return;
    printSnapshotRef.current.forEach(([card, wasOpen]) => {
      card.open = wasOpen;
    });
    printSnapshotRef.current = null;
  }, []);

  useEffect(() => {
    window.addEventListener('beforeprint', openForPrint);
    window.addEventListener('afterprint', restoreAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', openForPrint);
      window.removeEventListener('afterprint', restoreAfterPrint);
    };
  }, [openForPrint, restoreAfterPrint]);

  function handlePrint() {
    openForPrint();
    window.print();
  }

  function selectTab(name, focusTab = false) {
    setActiveTab(name);
    writeStorage(STORAGE_KEYS.tab, name);
    try {
      window.history.replaceState(null, '', `#${name}`);
    } catch {
      /* Ignore history restrictions in embedded or sandboxed contexts. */
    }
    const target = tabRefs.current[name];
    if (focusTab && target) target.focus();
    const main = document.getElementById('itinerary');
    if (main) {
      const mainTop = main.getBoundingClientRect().top + window.pageYOffset;
      const offset = window.innerWidth <= 1040 ? 126 : 86;
      if (window.pageYOffset > mainTop + 8) {
        const top = mainTop - offset;
        if (lenis) {
          lenis.scrollTo(top, { duration: TAB_SCROLL_DURATION });
        } else {
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }
    }
  }

  function handleTabKeyDown(event, name) {
    const index = TABS.findIndex((tab) => tab.name === name);
    let next = null;
    if (event.key === 'ArrowRight') next = TABS[(index + 1) % TABS.length];
    else if (event.key === 'ArrowLeft') next = TABS[(index - 1 + TABS.length) % TABS.length];
    else if (event.key === 'Home') next = TABS[0];
    else if (event.key === 'End') next = TABS[TABS.length - 1];
    if (next) {
      event.preventDefault();
      selectTab(next.name, true);
    }
  }

  function handleUnlock() {
    setUnlocked(true);
    writeStorage(STORAGE_KEYS.planUnlocked, '1');
  }

  function handleLock() {
    setUnlocked(false);
    removeStorage(STORAGE_KEYS.planUnlocked);
  }

  return (
    <>
      <IconSprite />
      <a className="skip-link" href="#itinerary">Skip to itinerary</a>

      <header className={`site-nav${scrolled ? ' scrolled' : ''}`} id="siteNav">
        <div className="nav-inner">
          <a className="brand" href="#top" aria-label="Back to top">
            <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true"><use href="#i-toast" /></svg>
            <span className="brand-text">
              <span className="brand-title">Our Weekend</span>
              <span className="brand-sub">Tarrytown · Jan 2–3, 2027</span>
            </span>
          </a>
          <nav className="tabs" role="tablist" aria-label="Weekend views">
            {TABS.map((tab) => (
              <button
                key={tab.name}
                ref={(node) => { tabRefs.current[tab.name] = node; }}
                className="tab"
                role="tab"
                id={`tab-${tab.name}`}
                data-tab={tab.name}
                aria-controls={`panel-${tab.name}`}
                aria-selected={activeTab === tab.name}
                tabIndex={activeTab === tab.name ? 0 : -1}
                type="button"
                onClick={() => selectTab(tab.name)}
                onKeyDown={(event) => handleTabKeyDown(event, tab.name)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          <div className="nav-actions">
            <button
              className="cozy-toggle"
              id="cozyToggle"
              type="button"
              aria-pressed={cozy}
              aria-label="Cozy weather plan"
              title="Swap outdoor strolls for warm indoor backups"
              onClick={() => setCozy((value) => !value)}
            >
              <span className="switch" aria-hidden="true" />
              <span className="cozy-label"><span className="cl-long">Cozy plan</span><span className="cl-short">Cozy</span></span>
            </button>
            <button className="btn-pdf" id="printBtn" type="button" aria-label="Save itinerary as PDF" onClick={handlePrint}>
              <Icon name="printer" className="ic" />
              <span>Save PDF</span>
            </button>
          </div>
        </div>
      </header>

      <Hero />

      <main id="itinerary">
        <div className="main-inner">
          <SaturdayPanel hidden={activeTab !== 'saturday'} onCozyOff={() => setCozy(false)} />
          <SundayPanel hidden={activeTab !== 'sunday'} onCozyOff={() => setCozy(false)} />
          <section
            className={`panel${unlocked ? '' : ' is-locked'}`}
            id="panel-plan"
            role="tabpanel"
            aria-labelledby="tab-plan"
            tabIndex={0}
            hidden={activeTab !== 'plan'}
          >
            {unlocked ? <PlanPanel onLock={handleLock} /> : <PlanGate onUnlock={handleUnlock} />}
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div className="foot-inner">
          <Icon name="heart" className="foot-heart" />
          <p className="foot-title">Our Anniversary Weekend · Tarrytown-on-Hudson</p>
          <p>Saturday, January 2 – Sunday, January 3, 2027 · made with love, for us.</p>
          <p className="foot-small">Save PDF above for an offline copy</p>
        </div>
      </footer>
    </>
  );
}

export default AnniversaryWeekend;
