import type { Metadata } from "next";
import { getOwnProfile } from "@/features/profile/own-profile";
import { ProfileForm } from "@/features/profile/profile-form";
import type { UserRole } from "@/lib/db-enums";
import { formatDate } from "@/lib/format-date";

export const metadata: Metadata = { title: "Profil" };

const roleLabels: Record<UserRole, string> = { student: "Öğrenci", staff: "Personel", admin: "Yönetici" };

export default async function ProfilePage() {
  const profile = await getOwnProfile();
  const details = [
    ["E-posta", profile.email],
    ["Hesap türü", roleLabels[profile.role]],
    ["Kayıt tarihi", formatDate(profile.createdAt)],
  ];
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <h1 className="text-title">Profil</h1>
      <dl className="flex flex-col gap-3 rounded-card border border-border bg-card p-4 text-card-foreground">
        {details.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <ProfileForm fullName={profile.fullName ?? ""} />
    </div>
  );
}
