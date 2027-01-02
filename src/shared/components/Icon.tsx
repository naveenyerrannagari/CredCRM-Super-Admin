const paths = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  building: 'M3 21h18M5 21V3h10v18M15 9h4v12M8 7h1m2 0h1M8 11h1m2 0h1M9 21v-6h2v6',
  card: 'M3 5h18v14H3zM3 10h18',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  history: 'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
  bill: 'M5 3h14v18H5zM8 7h8M8 12h8M8 17h5',
  settings:
    'M10 2h4l1 3 3 1 2-1 2 4-2 2v3l2 2-2 3-3-1-2 1-1 3h-4l-1-3-3-1-2 1-2-3 2-2v-3L2 9l2-4 2 1 3-1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  logout: 'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  menu: 'M2 5h20M2 12h20M2 19h20',
  search: 'M16 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  check: 'M3 12l6 6L21 5',
  bell: 'M3 18h18c-5-4 1-14-9-15-10 1-4 11-9 15M10 21h4',
  down: 'M5 9l7 7 7-7',
  calendar: 'M3 5h18v16H3zM7 2v6M17 2v6M3 11h18',
  plus: 'M4 12h16M12 4v16',
  download: 'M12 3v13m-6-6 6 6 6-6M3 15v6h18v-6',
  users: 'M14 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM1 22a8 7 0 0 1 16 0M18 3a5 5 0 0 1 0 10m1 3q4 2 4 6',
  active: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12l4 4 6-8',
  add: 'M13 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM1 22a7 7 0 0 1 14 0M18 8v9m-4-4h9',
  filter: 'M2 4h20l-8 9v8l-4-3v-5z',
  more: 'M3 12h1m7 0h1m7 0h1',
  back: 'M19 12H5m6-6-6 6 6 6',
  upload: 'M12 16V3m-6 6 6-6 6 6M2 14v7h20v-7',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.5',
  person: 'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22a9 8 0 0 1 18 0',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  message: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.8A8 8 0 1 1 21 12z',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  file: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h4',
  phone:
    'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  home: 'M3 10.5L12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5',
  right: 'M9 6l6 6-6 6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff:
    'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  cube: 'M12 2l8.5 5v10L12 22l-8.5-5V7L12 2zM12 22V12M20.5 7L12 12 3.5 7',
  gem: 'M6 3h12l4 6-10 12L2 9l4-6zM2 9h20M12 21L8 9l4-6 4 6-4 12z',
  shield: 'M12 2l8 3.5v6c0 5-3.5 9-8 10.5-4.5-1.5-8-5.5-8-10.5v-6L12 2zM9 12l2 2 4-4',
  crown: 'M3 18h18M4 15l-1-8 5.5 4L12 5l3.5 6L21 7l-1 8H4z',
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 4 : 1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
