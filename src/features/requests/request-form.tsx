"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button-class";
import { SelectField, TextAreaField, TextField } from "@/components/ui/text-field";
import { useResultFocus } from "@/components/ui/use-result-focus";
import { requestCategories, requestPriorities } from "@/lib/db-enums";
import { createRequest } from "./actions";
import type { RequestFormState } from "./form-state";
import { categoryLabels, priorityLabels } from "./labels";
import { requestMessages } from "./messages";
import { photoProblem, photoTypes } from "./photo-rules";
import { requestFieldErrors, requestFields, requestLimits, requestSchema, type RequestField } from "./schemas";
import { shrinkPhoto } from "./shrink-photo";

type Problem = Pick<RequestFormState, "fieldErrors" | "message">;

export function RequestForm({ submissionId }: { submissionId: string }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(createRequest, { submissionId });
  const [clientProblem, setClientProblem] = useState<Problem | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preparing, setPreparing] = useState(false);
  const lastChoice = useRef(0);
  // null: sunucunun son yanıtı geçerli, "": sorun yok
  const [clientPhotoError, setClientPhotoError] = useState<string | null>(null);
  const photoError = pending ? "" : (clientPhotoError ?? state.photoError);
  const problem: Problem = pending ? {} : (clientProblem ?? state);

  useResultFocus(form, clientProblem ?? state, pending);

  function putPhoto(file: File | null) {
    const input = form.current?.querySelector<HTMLInputElement>("[name=photo]");
    if (!input) return;
    const files = new DataTransfer();
    if (file) files.items.add(file);
    input.files = files.files;
  }

  async function choosePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    setPhoto(file);
    setClientPhotoError("");
    const choice = ++lastChoice.current;
    setPreparing(file !== null);
    if (!file) return;
    const ready = await shrinkPhoto(file);
    // Bu sırada başka fotoğraf seçildiyse sonuç eskidir.
    if (choice !== lastChoice.current) return;
    putPhoto(ready);
    setPhoto(ready);
    setPreparing(false);
    setClientPhotoError(photoProblem(ready) ?? "");
  }

  // React, gönderimden sonra formu sıfırlar; hatada seçilen fotoğraf geri konur.
  useEffect(() => {
    if (!pending && photo && state.message) putPhoto(photo);
  }, [state, pending, photo]);

  // Yalnızca hızlı geri bildirim içindir; asıl denetim sunucudadır.
  function check(event: React.FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const result = requestSchema.safeParse(Object.fromEntries(requestFields.map((name) => [name, data.get(name)])));
    const problemWithPhoto = photo && photoProblem(photo);
    setClientPhotoError(result.success && !problemWithPhoto ? null : (problemWithPhoto ?? ""));
    if (result.success && !problemWithPhoto) return setClientProblem(null);
    event.preventDefault();
    setClientProblem({
      message: requestMessages.checkFields,
      fieldErrors: result.error && requestFieldErrors(result.error),
    });
  }

  const field = (name: RequestField) => {
    const error = problem.fieldErrors?.[name];
    return { id: `${id}-${name}`, name, required: true, defaultValue: state.values?.[name], errors: error ? [error] : undefined };
  };

  return (
    <form ref={form} action={submit} onSubmit={check} noValidate className="grid grid-cols-1 gap-5 md:grid-cols-2 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6">
      {problem.message && (
        <p
          role="alert"
          tabIndex={-1}
          data-message
          className="rounded-control border border-destructive p-3 text-destructive md:col-span-2"
        >
          {problem.message}
        </p>
      )}
      <input type="hidden" name="submissionId" value={state.submissionId} />
      <SelectField {...field("category")} label="Kategori" defaultValue={state.values?.category ?? ""}>
        <option value="">Kategori seç</option>
        {requestCategories.map((category) => (
          <option key={category} value={category}>
            {categoryLabels[category]}
          </option>
        ))}
      </SelectField>
      <TextField
        {...field("location")}
        type="text"
        label="Konum"
        hint="Bina, kat ve oda yaz. Örnek: A Blok, 2. kat, 214 numaralı oda"
        autoComplete="off"
        maxLength={requestLimits.location}
      />
      <div className="md:col-span-2">
        <TextField
          {...field("title")}
          type="text"
          label="Başlık"
          hint="Sorunu birkaç kelimeyle yaz. Örnek: Koridor lambası yanmıyor"
          autoComplete="off"
          maxLength={requestLimits.title}
        />
      </div>
      <div className="md:col-span-2">
        <TextAreaField
          {...field("description")}
          label="Açıklama"
          hint={`En fazla ${requestLimits.description} karakter. Telefon veya kimlik numarası gibi kişisel bilgi yazma.`}
          rows={6}
        />
      </div>
      <SelectField {...field("priority")} label="Öncelik" defaultValue={state.values?.priority ?? "normal"}>
        {requestPriorities.map((priority) => (
          <option key={priority} value={priority}>
            {priorityLabels[priority]}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-col items-start gap-2">
        <div className="w-full">
          <TextField
            id={`${id}-photo`}
            name="photo"
            type="file"
            accept={photoTypes.join(",")}
            label="Fotoğraf (isteğe bağlı)"
            hint="Bir JPEG, PNG veya WebP fotoğraf, en fazla 3 MB. Kişilerin yüzü veya belge görünmesin. Konum bilgisi silinir."
            errors={photoError ? [photoError] : undefined}
            onChange={choosePhoto}
          />
        </div>
        {photo && !pending && (
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => {
              lastChoice.current++;
              setPreparing(false);
              putPhoto(null);
              setPhoto(null);
              setClientPhotoError("");
              form.current?.querySelector<HTMLInputElement>("[name=photo]")?.focus();
            }}
          >
            Fotoğrafı kaldır
          </button>
        )}
      </div>
      <button type="submit" disabled={pending || preparing} className={`${buttonClass} disabled:opacity-60 md:col-span-2 md:justify-self-end`}>
        {preparing ? "Fotoğraf hazırlanıyor…" : pending ? "Gönderiliyor…" : "Talebi gönder"}
      </button>
    </form>
  );
}
