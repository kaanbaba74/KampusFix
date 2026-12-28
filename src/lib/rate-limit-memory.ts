// Sayaç servisi yokken kullanılan yedek. Her sunucu kopyası kendi belleğinde sayar, yeniden başlayınca sıfırlanır.
const maxKeys = 50_000;
let currentPeriod = 0;
const counters = new Map<string, number>();

export function countInMemory(key: string, period: number) {
  if (period !== currentPeriod) counters.clear();
  currentPeriod = period;
  const count = (counters.get(key) ?? 0) + 1;
  // Bellek dolmasın diye en eski anahtar atılır.
  if (count === 1 && counters.size >= maxKeys) counters.delete(counters.keys().next().value!);
  counters.set(key, count);
  return count;
}

export const clearMemoryCounters = () => counters.clear();
