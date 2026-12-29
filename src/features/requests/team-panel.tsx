import { AssigneeForm, PriorityForm, StatusForm } from "./change-forms";
import type { RequestDetail } from "./request-detail";
import { getRequestAssignee, getTeamMembers } from "./team-requests";
import { formerMemberLabel, memberLabel } from "./team-text";

// Yalnızca personel ve yönetici için çizilir; okuduğu fonksiyonlar rolü ayrıca denetler.
export async function TeamPanel({ request, viewerId }: { request: RequestDetail; viewerId: string }) {
  const [assignee, members] = await Promise.all([getRequestAssignee(request.id), getTeamMembers()]);
  const { assignee_id: assigneeId } = assignee;
  const people = [
    ...members.filter(({ id }) => id === viewerId).map(({ id }) => ({ id, label: "Ben" })),
    ...members.filter(({ id }) => id !== viewerId).map((member) => ({ id: member.id, label: memberLabel(member) })),
  ];
  if (assigneeId && !people.some(({ id }) => id === assigneeId)) people.push({ id: assigneeId, label: formerMemberLabel(assignee) });

  return (
    <section
      aria-labelledby="islemler-baslik"
      className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm"
    >
      <h2 id="islemler-baslik" className="text-heading">
        İşlemler
      </h2>
      <StatusForm requestId={request.id} status={request.status} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PriorityForm requestId={request.id} priority={request.priority} />
        <AssigneeForm requestId={request.id} version={request.updated_at} assigneeId={assigneeId} people={people} />
      </div>
    </section>
  );
}
