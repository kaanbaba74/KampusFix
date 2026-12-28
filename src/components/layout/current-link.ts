export type PanelLink = {
  href: string;
  label: string;
  /** Bağlantının altında sayılan sayfaların ortak adresi; yazılmazsa href */
  section?: string;
  showsUnread?: boolean;
};

export function findCurrent(links: PanelLink[], pathname: string) {
  const exact = links.find(({ href }) => href === pathname);
  if (exact) return exact;
  // "/panel" bütün sayfaların başında olduğu için bölüm sayılmaz.
  return links.find(({ href, section = href }) => section !== "/panel" && pathname.startsWith(`${section}/`));
}
