"use client";

import { useActionState, useId } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { TextField } from "@/components/ui/text-field";
import { updateProfile } from "./actions";

export function ProfileForm({ fullName }: { fullName: string }) {
  const id = useId();
  const [state, submit, pending] = useActionState(updateProfile, {});
  return (
    <form action={submit} noValidate className="flex flex-col gap-4">
      {state.message && (
        <p role="alert" className="rounded-control border border-destructive p-3 text-destructive">
          {state.message}
        </p>
      )}
      <TextField
        id={id}
        name="fullName"
        type="text"
        label="Ad soyad (isteğe bağlı)"
        hint="Boş bırakıp kaydedersen adın silinir."
        autoComplete="name"
        defaultValue={state.fullName ?? fullName}
        errors={state.errors}
      />
      <button type="submit" disabled={pending} className={`${buttonClass} disabled:opacity-60`}>
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
      {/* Bölge hep sayfada durur; ekran okuyucu içine yazılan metni böyle duyurur. */}
      <p role="status">{state.saved && !pending ? "Profilin kaydedildi." : ""}</p>
    </form>
  );
}
