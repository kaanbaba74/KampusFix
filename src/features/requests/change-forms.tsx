"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button-class";
import { SelectField } from "@/components/ui/text-field";
import { requestPriorities, type RequestPriority, type RequestStatus } from "@/lib/db-enums";
import type { ChangeFormState } from "./form-state";
import { priorityLabels } from "./labels";
import { statusTransitions } from "./status-transitions";
import { changeAssignee, changePriority, changeStatus } from "./team-actions";

type FormProps = {
  action: (state: ChangeFormState, formData: FormData) => Promise<ChangeFormState>;
  requestId: string;
  label: string;
  onSubmit?: () => void;
  children: (state: ChangeFormState, pending: boolean) => React.ReactNode;
};

function ChangeForm({ action, requestId, label, onSubmit, children }: FormProps) {
  const message = useRef<HTMLParagraphElement>(null);
  const [state, submit, pending] = useActionState(action, {});

  // Odak sonuç mesajına gelir; ekran okuyucu sonucu okur.
  useEffect(() => {
    if (!pending && state.message) message.current?.focus();
  }, [state, pending]);

  return (
    <form action={submit} onSubmit={onSubmit} aria-label={label} className="flex flex-col items-start gap-3">
      {!pending && state.message && (
        <p
          ref={message}
          role={state.done ? "status" : "alert"}
          tabIndex={-1}
          className={`rounded-control border p-3 ${state.done ? "border-border" : "border-destructive text-destructive"}`}
        >
          {state.message}
        </p>
      )}
      <input type="hidden" name="requestId" value={requestId} />
      {children(state, pending)}
    </form>
  );
}

const statusAction = (from: RequestStatus, to: RequestStatus) =>
  to === "resolved" ? "Çözüldü olarak işaretle" : from === "new" ? "İşleme al" : "Yeniden aç";

export function StatusForm({ requestId, status }: { requestId: string; status: RequestStatus }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <ChangeForm action={changeStatus} requestId={requestId} label="Durumu değiştir" onSubmit={() => dialog.current?.close()}>
      {(_state, pending) => (
        <>
          <input type="hidden" name="from" value={status} />
          <div className="flex flex-wrap gap-3">
            {statusTransitions[status].map((to) =>
              to === "closed" ? (
                <button
                  key={to}
                  type="button"
                  disabled={pending}
                  onClick={() => dialog.current?.showModal()}
                  className={`${secondaryButtonClass} disabled:opacity-60`}
                >
                  Talebi kapat
                </button>
              ) : (
                <button key={to} type="submit" name="to" value={to} disabled={pending} className={`${buttonClass} disabled:opacity-60`}>
                  {statusAction(status, to)}
                </button>
              ),
            )}
          </div>
          <dialog
            ref={dialog}
            aria-labelledby={`${id}-baslik`}
            aria-describedby={`${id}-aciklama`}
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-border bg-card p-4 text-card-foreground"
          >
            <div className="flex flex-col gap-4">
              <h3 id={`${id}-baslik`} className="text-heading">
                Talep kapatılsın mı?
              </h3>
              <p id={`${id}-aciklama`}>
                Kapanan talebe kimse yorum yazamaz. Yanlışlıkla kapatırsan talebi yeniden açabilirsin.
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => dialog.current?.close()} className={secondaryButtonClass}>
                  Vazgeç
                </button>
                <button type="submit" name="to" value="closed" className={buttonClass}>
                  Evet, kapat
                </button>
              </div>
            </div>
          </dialog>
        </>
      )}
    </ChangeForm>
  );
}

export function PriorityForm({ requestId, priority }: { requestId: string; priority: RequestPriority }) {
  const id = useId();
  return (
    <ChangeForm action={changePriority} requestId={requestId} label="Önceliği değiştir">
      {({ chosen }, pending) => (
        <>
          <input type="hidden" name="from" value={priority} />
          <SelectField id={`${id}-oncelik`} name="to" label="Öncelik" defaultValue={chosen ?? priority}>
            {requestPriorities.map((value) => (
              <option key={value} value={value}>
                {priorityLabels[value]}
              </option>
            ))}
          </SelectField>
          <button type="submit" disabled={pending} className={`${secondaryButtonClass} disabled:opacity-60`}>
            {pending ? "Kaydediliyor…" : "Önceliği kaydet"}
          </button>
        </>
      )}
    </ChangeForm>
  );
}

type AssigneeFormProps = {
  requestId: string;
  version: string;
  assigneeId: string | null;
  people: { id: string; label: string }[];
};

export function AssigneeForm({ requestId, version, assigneeId, people }: AssigneeFormProps) {
  const id = useId();
  return (
    <ChangeForm action={changeAssignee} requestId={requestId} label="Atamayı değiştir">
      {({ chosen }, pending) => (
        <>
          <input type="hidden" name="from" value={assigneeId ?? ""} />
          <input type="hidden" name="version" value={version} />
          <SelectField id={`${id}-atanan`} name="to" label="Atanan" defaultValue={chosen ?? assigneeId ?? ""}>
            <option value="">Atanmamış</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.label}
              </option>
            ))}
          </SelectField>
          <button type="submit" disabled={pending} className={`${secondaryButtonClass} disabled:opacity-60`}>
            {pending ? "Kaydediliyor…" : "Atamayı kaydet"}
          </button>
        </>
      )}
    </ChangeForm>
  );
}
