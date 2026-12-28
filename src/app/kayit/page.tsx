import type { Metadata } from "next";
import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { AuthPage } from "@/features/auth/auth-page";
import { minPasswordLength } from "@/features/auth/schemas";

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
      />
    </AuthPage>
  );
}
