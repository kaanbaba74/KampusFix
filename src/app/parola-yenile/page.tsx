import type { Metadata } from "next";
import Link from "next/link";
import { resetPassword } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { textLinkClass } from "@/components/ui/text-link-class";
import { AuthPage } from "@/features/auth/auth-page";
import { authMessages } from "@/features/auth/messages";
import { minPasswordLength } from "@/features/auth/schemas";

export const metadata: Metadata = { title: "Yeni parola" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { code } = await searchParams;
  return (
    <AuthPage title="Yeni parola belirle">
      {typeof code === "string" && code ? (
        <>
          <p className="text-muted-foreground">Bu sayfayı açtıktan sonra 5 dakika içinde yeni parolanı kaydet.</p>
          <AuthForm
            action={resetPassword}
            submitLabel="Parolayı kaydet"
            hidden={{ code }}
            fields={[
              {
                name: "password",
                label: "Yeni parola",
                autoComplete: "new-password",
                hint: `En az ${minPasswordLength} karakter. Bütün cihazlardaki oturumların kapanır.`,
              },
            ]}
          />
        </>
      ) : (
        <p role="alert">{authMessages.resetLinkInvalid}</p>
      )}
      <Link href="/parolami-unuttum" className={textLinkClass}>
        Yeni bağlantı iste
      </Link>
    </AuthPage>
  );
}
