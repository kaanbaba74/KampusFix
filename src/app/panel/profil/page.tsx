import type { Metadata } from "next";
import { getOwnProfile } from "@/features/profile/own-profile";
import { ProfileForm } from "@/features/profile/profile-form";
import { formatDate } from "@/lib/format-date";
import { roleLabels } from "@/lib/role-labels";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const profile = await getOwnProfile();
  const details = [
    ["E-posta", profile.email],
    ["Hesap türü", roleLabels[profile.role]],
    ["Kayıt tarihi", formatDate(profile.createdAt)],
  ];
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <h1 className="text-title md:col-span-2">Profil</h1>
      <dl className="flex flex-col gap-3 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm">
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
