import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel" };

export default async function PanelPage() {
  const user = await requireUser();
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <h1 className="text-title">Panel</h1>
      <p className="break-words">
        <strong>{user.email}</strong> hesabıyla giriş yaptın.
      </p>
      <p className="text-muted-foreground">Taleplerin yakında burada görünecek.</p>
    </div>
  );
}
