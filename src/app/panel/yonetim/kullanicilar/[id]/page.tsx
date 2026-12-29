import type { Metadata } from "next";
import Link from "next/link";
import { textLinkClass } from "@/components/ui/text-link-class";
import { RoleForm } from "@/features/admin/role-form";
import { userListHref } from "@/features/admin/user-filter";
import { getManagedUser } from "@/features/admin/users";
import { formatDate } from "@/lib/format-date";
import { roleLabels } from "@/lib/role-labels";

export const metadata: Metadata = { title: "Kullanıcı" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, viewer } = await getManagedUser((await params).id);
  const name = user.full_name ?? "Adı girilmemiş";
  const facts = [
    ["E-posta", `${user.email ?? "yok"}${user.email_confirmed ? "" : " (onaylanmamış)"}`],
    ["Rol", roleLabels[user.role]],
    ["Kayıt tarihi", formatDate(user.created_at)],
  ];
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <Link href={userListHref()} className={textLinkClass}>
          Kullanıcılara dön
        </Link>
        <h1 className="max-w-full text-title wrap-anywhere">{name}</h1>
      </div>
      <dl className="flex flex-col gap-3 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm">
        {facts.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <section
        aria-labelledby="rol-baslik"
        className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm"
      >
        <h2 id="rol-baslik" className="text-heading">
          Rolü değiştir
        </h2>
        {user.id === viewer.id ? (
          <p>Kendi rolünü değiştiremezsin. Gerekiyorsa bunu başka bir yönetici yapar.</p>
        ) : (
          <>
            <p className="text-muted-foreground">
              Adı kişi kendisi yazar; yetki vermeden önce e-postayı kontrol et. Değişiklik denetim kaydına düşer.
            </p>
            {!user.email_confirmed && <p>Bu kişi e-postasını onaylamadığı için yetki verilemez.</p>}
            <RoleForm
              userId={user.id}
              role={user.role}
              person={`${name}${user.email ? ` (${user.email})` : ""}`}
              canGrant={user.email_confirmed}
            />
          </>
        )}
      </section>
    </div>
  );
}
