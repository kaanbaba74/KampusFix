import type { Metadata } from "next";
import Link from "next/link";
import { signInButtonClass } from "@/components/ui/button-class";
import { AuthPage } from "@/features/auth/auth-page";

export const metadata: Metadata = { title: "E-posta onayı" };

// Onayı Supabase yapar ve buraya ?code ya da ?error ile yönlendirir. Oturum bilerek açılmaz: hesabı başkası
// bu e-postayla açtıysa, bağlantıya tıklayan kişi onun parolasıyla açılmış bir hesaba girmiş olmaz.
export default async function SignUpConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { code } = await searchParams;
  return (
    <AuthPage title="E-posta onayı">
      {code ? (
        <p role="status">E-posta adresin onaylandı. Artık e-posta ve parolanla giriş yapabilirsin.</p>
      ) : (
        <p role="alert">
          Bu bağlantı geçersiz, süresi dolmuş ya da daha önce kullanılmış. Hesabını onayladıysan giriş yapabilirsin;
          onaylamadıysan aynı adresle yeniden kayıt olup yeni bağlantı iste.
        </p>
      )}
      <Link href="/giris" className={signInButtonClass}>
        Giriş yap
      </Link>
    </AuthPage>
  );
}
