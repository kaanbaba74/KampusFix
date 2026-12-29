// Süs amaçlı simgeler: yanlarında hep metin bulunur, ekran okuyucu okumaz. Dışarıdan yüklenmez (CSP).
const paths = {
  wrench: "M14.5 6.5a4 4 0 0 0-5.2 5.2L4 17v3h3l5.3-5.3a4 4 0 0 0 5.2-5.2L15 12l-3-3 2.5-2.5Z",
  plus: "M12 5v14M5 12h14",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6l1-7Z",
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
  chair: "M7 3v18M7 13h10v8M7 17h10",
  wifi: "M3 9.5a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0M9 16.5a4 4 0 0 1 6 0M12 20h.01",
  sparkle: "M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8L11 4ZM19 16v5M16.5 18.5h5",
  tag: "M4 4h8l8 8-8 8-8-8V4ZM8 8h.01",
  pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  check: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12l3 3 5-6",
  megaphone: "M4 10v4h3l9 5V5l-9 5H4ZM7 14v5h3v-3.5M19.5 9.5a4 4 0 0 1 0 5",
  inbox: "M4 13 6 5h12l2 8v6H4v-6ZM4 13h5l1 3h4l1-3h5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** Renkli kare zemin üstünde simge */
export function IconTile({ name }: { name: IconName }) {
  return (
    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-control bg-accent text-accent-foreground">
      <Icon name={name} />
    </span>
  );
}
