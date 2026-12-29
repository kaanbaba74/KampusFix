import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { FilterButton } from "@/components/ui/filter-button";
import { LinkPending } from "@/components/ui/link-pending";
import { Pager } from "@/components/ui/pager";
import { SelectField } from "@/components/ui/text-field";
import { textLinkClass } from "@/components/ui/text-link-class";
import { parseUserFilter, userHref, userListHref, userListPath, type UserFilter } from "@/features/admin/user-filter";
import { getUserPage } from "@/features/admin/users";
import { TimelineSkeleton } from "@/features/requests/request-timeline";
import { requireRole } from "@/lib/auth";
import { userRoles } from "@/lib/db-enums";
import { formatDate } from "@/lib/format-date";
import { roleLabels } from "@/lib/role-labels";

export const metadata: Metadata = { title: "Kullanıcılar" };

const cardClass = "flex flex-col items-start gap-2 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm";

// Bu klasöre loading.tsx konmaz: konursa yetkisiz istek 404 yerine 200 koduyla yanıtlanır.
export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireRole("admin");
  const filter = parseUserFilter(await searchParams);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title">Kullanıcılar</h1>
      <Form action={userListPath} aria-label="Kullanıcıları süz" className="flex flex-wrap items-end gap-3 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm">
        <SelectField id="suzgec-rol" name="rol" label="Rol" defaultValue={filter.role ?? ""}>
          <option value="">Tümü</option>
          {userRoles.map((role) => (
            <option key={role} value={role}>
              {roleLabels[role]}
            </option>
          ))}
        </SelectField>
        <FilterButton />
      </Form>
      {/* key: süzgeç veya sayfa değişince iskelet yeniden gösterilir. */}
      <Suspense key={userListHref(filter)} fallback={<TimelineSkeleton label="Kullanıcılar yükleniyor" />}>
        <UserList filter={filter} viewerId={viewer.id} />
      </Suspense>
    </div>
  );
}

async function UserList({ filter, viewerId }: { filter: UserFilter; viewerId: string }) {
  const { users, hasNext } = await getUserPage(filter);
  if (users.length === 0) {
    return (
      <div className={cardClass}>
        <p>{filter.page > 1 ? "Bu sayfada kullanıcı yok." : "Bu süzgece uyan kullanıcı yok."}</p>
        <Link href={userListHref()} className={textLinkClass}>
          Bütün kullanıcıları göster
        </Link>
      </div>
    );
  }
  return (
    <>
      <ul aria-label="Kullanıcı listesi" className="flex flex-col gap-3">
        {users.map((user) => (
          <li key={user.id} className={cardClass}>
            {/* prefetch kapalı: 20 satırlık liste 20 ek istek göndermesin. */}
            <Link href={userHref(user.id)} prefetch={false} className={`${textLinkClass} max-w-full font-semibold wrap-anywhere`}>
              {user.full_name ?? "Adı girilmemiş"}
              {user.id === viewerId && " (sen)"}
              <LinkPending />
            </Link>
            <p className="max-w-full text-sm wrap-anywhere">
              {user.email}
              {!user.email_confirmed && " · e-posta onaylanmamış"}
            </p>
            <p className="text-sm text-muted-foreground">
              {roleLabels[user.role]} · Kayıt: <time dateTime={user.created_at}>{formatDate(user.created_at)}</time>
            </p>
          </li>
        ))}
      </ul>
      <Pager label="Kullanıcı sayfaları" page={filter.page} hasNext={hasNext} href={(page) => userListHref({ ...filter, page })} />
    </>
  );
}
