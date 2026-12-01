// A small set of outline icons drawn for this project. Decorative: the text beside them
// (or the button's label) carries the meaning.
const PATHS = {
  store: 'M4 9l1.5-5h13L20 9M4 9h16M4 9v11h16V9M9 20v-6h6v6',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20h.01M17 20h.01',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  person: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4.5 20c1-4 4-6 7.5-6s6.500 2 7.500 6',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  warning: 'M12 4l9 16H3L12 4zM12 10v4M12 17h.01',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8h.01',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  back: 'M19 12H5M11 6l-6 6 6 6',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
  box: 'M12 3l8 4.500v9L12 21l-8-4.500v-9L12 3zM4 7.500L12 12l8-4.500M12 12v9',
  signOut: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  eyeOff:
    'M4 4l16 16M9.900 5.800A9.800 9.800 0 0112 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 01-2.700 3.400M6.200 7.400A16.500 16.500 0 002.500 12S6 18.500 12 18.500a9.600 9.600 0 003.800-.8M9.900 9.900a3 3 0 004.200 4.200',
  chevron: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  laptop: 'M5 5h14v10H5zM2.500 19h19l-2-4h-15z',
  monitor: 'M3 4h18v12H3zM9 20h6M12 16v4',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M18 10h.01M8 14h8',
  chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2',
  filter: 'M4 6h16M7 12h10M10 18h4',
  home: 'M3.500 11L12 4l8.500 7M6 9.500V20h12V9.500M10 20v-6h4v6',
  gift: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C9 7 7.500 3 10 3s2 4 2 4 .5-4 2-4 1 4-2 4',
  sort: 'M8 5v14M4.500 15.500L8 19l3.500-3.500M16 19V5M12.500 8.500L16 5l3.500 3.500',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  arrowDown: 'M12 5v14M6 13l6 6 6-6',
  letters: 'M4 18l4-12 4 12M5.500 14h5M15 6h5l-5 12h5',
  tag: 'M4 4h7l9 9-7 7-9-9V4zM8.500 8.500h.01',
  truck:
    'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 16.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM17 16.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3z',
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
