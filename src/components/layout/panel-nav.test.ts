import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findCurrent, type PanelLink } from "./current-link";
import { PanelNav } from "./panel-nav";

const path = vi.hoisted(() => ({ current: "/panel" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.current }));

const links: PanelLink[] = [
  { href: "/panel", label: "Özet" },
  { href: "/panel/personel", label: "Talepler", section: "/panel/talepler" },
  { href: "/panel/bildirimler", label: "Bildirimler", showsUnread: true },
  { href: "/panel/yonetim/kullanicilar", label: "Kullanıcılar" },
];

describe("bulunulan bölüm", () => {
  it.each([
    ["/panel", "Özet"],
    ["/panel/personel", "Talepler"],
    ["/panel/talepler/1", "Talepler"],
    ["/panel/yonetim/kullanicilar/1", "Kullanıcılar"],
    ["/panel/yonetim/denetim", undefined],
    ["/panel/personel-yok", undefined],
  ])("%s -> %s", (pathname, label) => expect(findCurrent(links, pathname)?.label).toBe(label));
});

describe("panel menüsü (JavaScript çalışmadan önceki HTML)", () => {
  beforeEach(() => {
    path.current = "/panel/yonetim/kullanicilar/1";
  });
  const render = (count: number | null) => renderToStaticMarkup(createElement(PanelNav, { links, unread: { count } }));

  it("kapalı bir details içinde bütün bağlantıları taşır", () => {
    const menu = /<details(.*?)<\/details>/.exec(render(0))![1];
    expect(menu).not.toMatch(/^[^>]*\sopen/);
    for (const { href } of links) expect(menu).toContain(`href="${href}"`);
    expect(menu).toContain("Panel menüsü: Kullanıcılar");
  });

  it("alt sayfada bölümü işaretler ama sayfanın kendisi saymaz", () => {
    expect(render(0)).toContain('aria-current="true"');
    expect(render(0)).not.toContain('aria-current="page"');
  });

  it("okunmamış sayısını kapalı menüde de gösterir, sayı okunamazsa göstermez", () => {
    expect(/<summary.*?<\/summary>/.exec(render(120))![0]).toContain("99+");
    expect(render(null)).not.toContain("okunmamış");
  });
});
