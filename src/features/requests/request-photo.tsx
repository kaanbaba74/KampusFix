/** Kapalıyken görsel indirilmez. Faz 10'da talep detayında da kullanılacak. */
export function RequestPhoto({ requestId, title }: { requestId: string; title: string }) {
  return (
    <details className="w-full">
      <summary className="w-fit cursor-pointer py-2.5 font-medium text-primary">
        Fotoğraf<span className="sr-only">: {title}</span>
      </summary>
      {/* next/image kullanılmaz: imzalı adresi herkese açık görsel önbelleğine alır ve CSP'nin engellediği satır içi stil yazar. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/panel/talepler/${requestId}/foto`}
        alt={`“${title}” talebine eklenen fotoğraf`}
        loading="lazy"
        className="mt-2 max-h-96 min-h-24 max-w-full rounded-control border border-border object-contain"
      />
    </details>
  );
}
