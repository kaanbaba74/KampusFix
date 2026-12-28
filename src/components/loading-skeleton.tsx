// loading.tsx dosyaları bunu kullanır. Üst klasöre konmaz: orada olursa talep detayı 404 yerine 200 koduyla açılır,
// çünkü iskelet, talebin bulunup bulunmadığı anlaşılmadan gönderilir.
export default function LoadingSkeleton() {
  return (
    <div role="status" className="flex max-w-2xl flex-col gap-3">
      <span className="sr-only">Yükleniyor</span>
      <div aria-hidden="true" className="h-9 w-3/4 animate-pulse rounded-control bg-border" />
      <div aria-hidden="true" className="h-5 w-full animate-pulse rounded-control bg-border" />
      <div aria-hidden="true" className="h-5 w-5/6 animate-pulse rounded-control bg-border" />
    </div>
  );
}
