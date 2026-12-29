import type { Metadata } from "next";
import { textLinkClass } from "@/components/ui/text-link-class";
import { getDataController } from "@/lib/env";

export const metadata: Metadata = { title: "Aydınlatma metni" };

// Süreler koddaki ve belgelerdeki kurallarla aynı olmalı: docs/DATABASE.md, docs/YEDEKLEME.md, src/lib/rate-limit.ts.
const sections: { title: string; items: string[] }[] = [
  {
    title: "Hangi bilgiler işlenir?",
    items: [
      "Hesap: e-posta adresin, parolanın geri çevrilemeyen özeti ve yazarsan adın.",
      "Talep: başlık, açıklama, yer, yorumların ve eklersen fotoğraf. Fotoğraftaki konum ve cihaz bilgisi kaydedilmeden silinir.",
      "İşlem geçmişi: talebin durumunu, önceliğini ve sorumlusunu kimin ne zaman değiştirdiği.",
      "Güvenlik: kötüye kullanımı önlemek için IP adresinin ve e-postanın özeti en çok 15 dakika sayaçta tutulur.",
    ],
  },
  {
    title: "Neden işlenir?",
    items: [
      "Hesabını açmak, arızayı gidermek ve seni sonuçtan haberdar etmek için (KVKK madde 5/2-c, hizmetin sunulması).",
      "Sistemin güvenliğini sağlamak ve yapılan işlemleri denetleyebilmek için (KVKK madde 5/2-f, meşru menfaat).",
      "Bilgilerin reklam için kullanılmaz ve satılmaz.",
    ],
  },
  {
    title: "Kimler görür?",
    items: [
      "Talebini ve fotoğrafını sen, görevli personel ve yöneticiler görür. Diğer öğrenciler göremez.",
      "E-posta adresini yalnızca yöneticiler görür.",
      "Bilgiler, hizmeti çalıştıran şirketlerin sistemlerinde işlenir: Supabase (veritabanı ve fotoğraflar), Vercel (site), Upstash (güvenlik sayacı) ve e-posta gönderim hizmeti. Veritabanı ve site sunucusu Almanya’dadır; bu yüzden bilgilerin yurt dışına aktarılır.",
    ],
  },
  {
    title: "Ne kadar saklanır?",
    items: [
      "Fotoğraf: talep kapandıktan 90 gün sonra kendiliğinden silinir.",
      "Hesap: silinmesini isteyene kadar. Hesabın silinince taleplerin ve yorumların kalır ama hesabınla bağı kopar.",
      "Yedekler: en çok 30 gün. Silinen bilgi bu süre içinde yedekte kalabilir.",
    ],
  },
  {
    title: "Çerezler",
    items: ["Yalnızca girişini sürdüren zorunlu çerez kullanılır. Tema seçimin kendi tarayıcında saklanır. İzleme çerezi yoktur."],
  },
  {
    title: "Hakların",
    items: [
      "KVKK madde 11 uyarınca bilgilerinin işlenip işlenmediğini öğrenebilir; bir kopyasını, düzeltilmesini veya silinmesini isteyebilir, işlenmesine itiraz edebilirsin.",
      "Başvurun en geç 30 gün içinde yanıtlanır. Yanıttan memnun kalmazsan Kişisel Verileri Koruma Kurulu’na şikâyet edebilirsin.",
    ],
  },
];

export default function PrivacyPage() {
  const controller = getDataController();
  return (
    <article className="flex max-w-2xl flex-col gap-section">
      <header className="flex flex-col gap-3">
        <h1 className="text-title">Aydınlatma metni</h1>
        <p className="text-muted-foreground">
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) gereği bilgilerinin nasıl kullanıldığını anlatır.
        </p>
      </header>
      {sections.map(({ title, items }) => (
        <section key={title} className="flex flex-col gap-3">
          <h2 className="text-heading">{title}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading">Veri sorumlusu ve başvuru</h2>
        {controller ? (
          <p className="break-words">
            {controller.name},{" "}
            <a href={`mailto:${controller.email}`} className={`${textLinkClass} break-all`}>
              {controller.email}
            </a>
          </p>
        ) : (
          <p>İletişim bilgisi yayından önce eklenir.</p>
        )}
      </section>
    </article>
  );
}
