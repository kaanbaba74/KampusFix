import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { textLinkClass } from "@/components/ui/text-link-class";
import { AuthPage } from "@/features/auth/auth-page";

export const metadata: Metadata = { title: "Parolamı unuttum" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage title="Parolamı unuttum">
      <p className="text-muted-foreground">Hesabının e-posta adresini yaz, yeni parola belirleme bağlantısı gönderelim.</p>
      <AuthForm
        action={requestPasswordReset}
        submitLabel="Bağlantı gönder"
        fields={[{ name: "email", label: "E-posta", autoComplete: "email" }]}
      />
      <Link href="/giris" className={textLinkClass}>
        Girişe dön
      </Link>
    </AuthPage>
  );
}
