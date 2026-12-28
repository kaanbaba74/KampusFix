import Form from "next/form";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { SelectField, TextField } from "@/components/ui/text-field";
import { textLinkClass } from "@/components/ui/text-link-class";
import type { TeamMember } from "@/features/requests/team-requests";
import { memberLabel } from "@/features/requests/team-text";
import { auditActionParams, auditActions, auditHref, auditPath, type AuditFilter } from "./audit-filter";
import { auditActionLabels } from "./audit-text";

// GET formu: süzgeç adreste durur, JavaScript kapalıyken de çalışır. Sayfa numarası gönderilmez, ilk sayfaya dönülür.
export function AuditFilterForm({ filter, members }: { filter: AuditFilter; members: TeamMember[] }) {
  const { action, actor, from, to } = filter;
  return (
    <Form action={auditPath} aria-label="Denetim kaydını süz" className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField id="suzgec-islem" name="islem" label="İşlem" defaultValue={action ? auditActionParams[action] : ""}>
          <option value="">Tümü</option>
          {auditActions.map((value) => (
            <option key={value} value={auditActionParams[value]}>
              {auditActionLabels[value]}
            </option>
          ))}
        </SelectField>
        <SelectField id="suzgec-kisi" name="kisi" label="İşlemi yapan" defaultValue={actor ?? ""}>
          <option value="">Tümü</option>
          {actor && !members.some(({ id }) => id === actor) && <option value={actor}>Listede olmayan kişi</option>}
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {memberLabel(member)}
            </option>
          ))}
        </SelectField>
        <TextField key={`baslangic-${from}`} id="suzgec-baslangic" name="baslangic" type="date" label="İlk gün" defaultValue={from} />
        <TextField key={`bitis-${to}`} id="suzgec-bitis" name="bitis" type="date" label="Son gün" defaultValue={to} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClass}>
          Süz
        </button>
        {(action || actor || from || to) && (
          <Link href={auditHref()} className={textLinkClass}>
            Süzgeci temizle
          </Link>
        )}
      </div>
    </Form>
  );
}
