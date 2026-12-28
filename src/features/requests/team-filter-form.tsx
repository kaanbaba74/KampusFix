import Form from "next/form";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { SelectField } from "@/components/ui/text-field";
import { textLinkClass } from "@/components/ui/text-link-class";
import { requestCategories, requestPriorities, requestStatuses } from "@/lib/db-enums";
import { categoryLabels, priorityLabels, statusLabels } from "./labels";
import { assigneeParam, assigneeParams, teamListHref, teamListPath, type TeamFilter } from "./team-filter";
import type { TeamMember } from "./team-requests";
import { memberLabel } from "./team-text";

type Props = { filter: TeamFilter; members: TeamMember[]; viewerId: string };

const options = <Value extends string>(values: readonly Value[], labels: Record<Value, string>) => [
  <option key="" value="">
    Tümü
  </option>,
  ...values.map((value) => (
    <option key={value} value={value}>
      {labels[value]}
    </option>
  )),
];

// GET formu: süzgeç adreste durur, JavaScript kapalıyken de çalışır. Sayfa numarası gönderilmez, ilk sayfaya dönülür.
export function TeamFilterForm({ filter, members, viewerId }: Props) {
  const { status, category, priority, assignee } = filter;
  const selected = assigneeParam(assignee);
  const known = !selected || selected === assigneeParams.mine || selected === assigneeParams.none || members.some(({ id }) => id === selected);
  return (
    <Form action={teamListPath} aria-label="Talepleri süz" className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField id="suzgec-durum" name="durum" label="Durum" defaultValue={status ?? ""}>
          {options(requestStatuses, statusLabels)}
        </SelectField>
        <SelectField id="suzgec-kategori" name="kategori" label="Kategori" defaultValue={category ?? ""}>
          {options(requestCategories, categoryLabels)}
        </SelectField>
        <SelectField id="suzgec-oncelik" name="oncelik" label="Öncelik" defaultValue={priority ?? ""}>
          {options(requestPriorities, priorityLabels)}
        </SelectField>
        <SelectField id="suzgec-atanan" name="atanan" label="Atanan" defaultValue={selected}>
          <option value="">Tümü</option>
          <option value={assigneeParams.mine}>Bana atananlar</option>
          <option value={assigneeParams.none}>Atanmamış</option>
          {!known && <option value={selected}>Listede olmayan kişi</option>}
          {members
            .filter(({ id }) => id !== viewerId)
            .map((member) => (
              <option key={member.id} value={member.id}>
                {memberLabel(member)}
              </option>
            ))}
        </SelectField>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClass}>
          Süz
        </button>
        {(status || category || priority || assignee) && (
          <Link href={teamListHref()} className={textLinkClass}>
            Süzgeci temizle
          </Link>
        )}
      </div>
    </Form>
  );
}
