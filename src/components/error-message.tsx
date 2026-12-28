"use client";

import { buttonClass } from "@/components/ui/button-class";

// Hatanın mesajı gösterilmez; yalnızca sunucu loguyla eşleşen kod paylaşılır.
function getDigest(error: unknown) {
  if (!(error instanceof Error) || !("digest" in error)) return null;
  return typeof error.digest === "string" ? error.digest : null;
}

export function ErrorMessage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = getDigest(error);
  return (
    <div role="alert" className="flex max-w-2xl flex-col items-start gap-3">
      <h1 className="text-title">Bir şeyler ters gitti</h1>
      <p className="text-muted-foreground">
        Sayfa şu anda açılamadı. Tekrar dene; sorun sürerse biraz sonra yeniden gel.
      </p>
      {digest && <p className="text-sm text-muted-foreground">Hata kodu: {digest}</p>}
      <button
        type="button"
        onClick={() => {
          // Düğme birazdan kaybolur; klavye kullanıcısı sayfanın başına atılmasın diye odak içeriğe geçer.
          document.getElementById("icerik")?.focus();
          retry();
        }}
        className={buttonClass}
      >
        Tekrar dene
      </button>
    </div>
  );
}
