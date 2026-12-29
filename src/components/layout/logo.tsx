import { Icon } from "@/components/ui/icon";
import { appName } from "@/lib/app-info";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight">
      <span className="inline-flex size-9 items-center justify-center rounded-control bg-primary text-primary-foreground shadow-sm">
        <Icon name="wrench" />
      </span>
      {/* Ad iki renkle yazılır; ekran okuyucu tek kelime okur. */}
      <span className="sr-only">{appName}</span>
      <span aria-hidden="true">
        {appName.slice(0, -3)}
        <span className="text-primary">{appName.slice(-3)}</span>
      </span>
    </span>
  );
}
