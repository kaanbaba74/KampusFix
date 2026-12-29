import { Icon, type IconName } from "@/components/ui/icon";
import type { RequestCategory } from "@/lib/db-enums";
import { categoryLabels } from "./labels";

const icons: Record<RequestCategory, IconName> = {
  electrical: "bolt",
  plumbing: "drop",
  furniture: "chair",
  internet: "wifi",
  cleaning: "sparkle",
  other: "tag",
};

export function CategoryChip({ category }: { category: RequestCategory }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-control bg-accent px-2.5 py-1 text-sm font-medium text-accent-foreground">
      <Icon name={icons[category]} className="size-4" />
      {categoryLabels[category]}
    </span>
  );
}
