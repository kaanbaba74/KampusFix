"use client";

import { useId, useRef, useState } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button-class";
import { ChangeForm } from "@/components/ui/change-form";
import { dialogClass } from "@/components/ui/dialog-class";
import { TextField } from "@/components/ui/text-field";
import { userRoles, type UserRole } from "@/lib/db-enums";
import { roleLabels } from "@/lib/role-labels";
import { changeRole } from "./actions";

const effects: Record<UserRole, string> = {
  student: "Bu kişi başkalarının taleplerini göremez ve talepleri yönetemez. Üzerindeki atamalar kendiliğinden kalkmaz.",
  staff: "Bu kişi bütün talepleri görür; durum, öncelik ve atama değiştirir.",
  admin: "Bu kişi bütün kullanıcıları ve denetim kaydını görür, başkalarının rolünü değiştirir. Senin rolünü de değiştirebilir.",
};

type Props = { userId: string; role: UserRole; person: string; canGrant: boolean };

export function RoleForm({ userId, role, person, canGrant }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<UserRole>();
  // Pencere kapanınca yazılan parola ekranda kalmaz.
  const [opened, setOpened] = useState(0);
  const options = userRoles.filter((value) => value !== role && (canGrant || value === "student"));

  return (
    <ChangeForm action={changeRole} fields={{ userId, from: role, to: chosen ?? role }} label="Rolü değiştir" onSubmit={() => dialog.current?.close()}>
      {(_state, pending) => (
        <>
          <div className="flex flex-wrap gap-3">
            {options.map((value) => (
              <button
                key={value}
                type="button"
                disabled={pending}
                onClick={() => {
                  setChosen(value);
                  setOpened((count) => count + 1);
                  dialog.current?.showModal();
                }}
                className={`${secondaryButtonClass} disabled:opacity-60`}
              >
                {roleLabels[value]} yap
              </button>
            ))}
          </div>
          <dialog ref={dialog} aria-labelledby={`${id}-baslik`} aria-describedby={`${id}-aciklama`} className={dialogClass}>
            {chosen && (
              <div className="flex flex-col gap-4">
                <h3 id={`${id}-baslik`} className="text-heading">
                  Rol “{roleLabels[chosen]}” olsun mu?
                </h3>
                <div id={`${id}-aciklama`} className="flex flex-col gap-2">
                  <p className="wrap-anywhere">
                    {person} · şu anki rolü: {roleLabels[role]}
                  </p>
                  <p>{effects[chosen]}</p>
                </div>
                <TextField
                  key={opened}
                  id={`${id}-parola`}
                  name="password"
                  type="password"
                  label="Kendi parolan"
                  hint="Bu işlemi gerçekten senin yaptığını doğrulamak için."
                  autoComplete="current-password"
                  maxLength={200}
                  required
                />
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => dialog.current?.close()} className={secondaryButtonClass}>
                    Vazgeç
                  </button>
                  <button type="submit" className={buttonClass}>
                    Evet, değiştir
                  </button>
                </div>
              </div>
            )}
          </dialog>
        </>
      )}
    </ChangeForm>
  );
}
