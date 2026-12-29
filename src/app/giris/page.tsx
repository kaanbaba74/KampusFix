import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { signInButtonClass } from "@/components/ui/button-class";
import { textLinkClass } from "@/components/ui/text-link-class";
import { AuthPage } from "@/features/auth/auth-page";
import { ClearDraft, DraftNotice } from "@/features/requests/draft-notice";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Giriş yap" };

// Adresteki değer yalnızca bu listeden metin seçer; kendisi sayfaya yazılmaz.
const notices = new Map([
  ["giris-gerekli", "Bu sayfayı görmek için giriş yap. Daha önce giriş yaptıysan oturumunun süresi dolmuş olabilir."],
  ["cikis", "Çıkış yaptın."],
  ["parola-yenilendi", "Parolan değişti ve bütün cihazlardaki oturumların kapandı. Yeni parolanla giriş yap."],
]);

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (await getCurrentUser()) redirect("/panel");
  const { durum } = await searchParams;
  const notice = notices.get(String(durum));

  return (
    <AuthPage title="Giriş yap">
      {notice && (
        <p role="status" className="rounded-control bg-accent p-3 text-accent-foreground">
          {notice}
        </p>
      )}
      <AuthForm
        action={signIn}
        submitLabel="Giriş yap"
        submitClass={signInButtonClass}
        fields={[
          { name: "email", label: "E-posta", autoComplete: "email" },
          { name: "password", label: "Parola", autoComplete: "current-password" },
        ]}
      >
        {durum === "cikis" ? <ClearDraft /> : <DraftNotice>Talebin hazır. Göndermek için giriş yap; hesabın yoksa önce kayıt ol.</DraftNotice>}
      </AuthForm>
      <Link href="/parolami-unuttum" className={textLinkClass}>
        Parolamı unuttum
      </Link>
      <p>
        Hesabın yok mu?{" "}
        <Link href="/kayit" className={textLinkClass}>
          Kayıt ol
        </Link>
      </p>
    </AuthPage>
  );
}
