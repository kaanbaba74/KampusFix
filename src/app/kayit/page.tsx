import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { textLinkClass } from "@/components/ui/text-link-class";
import { AuthPage } from "@/features/auth/auth-page";
import { minPasswordLength } from "@/features/auth/schemas";
import { DraftNotice } from "@/features/requests/draft-notice";

export const metadata: Metadata = { title: "Kayıt ol" };

export default function SignUpPage() {
  return (
    <AuthPage title="Kayıt ol">
      <AuthForm
        action={signUp}
        submitLabel="Kayıt ol"
        fields={[
          { name: "email", label: "E-posta", autoComplete: "email" },
          {
            name: "password",
            label: "Parola",
            autoComplete: "new-password",
            hint: `En az ${minPasswordLength} karakter. Başka yerde kullanmadığın bir parola seç.`,
          },
        ]}
      >
        <DraftNotice>Yazdığın talep bu sekmede bekliyor. E-postanı onayladıktan sonra bu sekmeye dönüp giriş yap.</DraftNotice>
      </AuthForm>
      <p>
        Kayıt olunca bilgilerinin nasıl kullanılacağını{" "}
        <Link href="/aydinlatma" className={textLinkClass}>
          aydınlatma metninde
        </Link>{" "}
        okuyabilirsin.
      </p>
      <p>
        Hesabın var mı?{" "}
        <Link href="/giris" className={textLinkClass}>
          Giriş yap
        </Link>
      </p>
    </AuthPage>
  );
}
