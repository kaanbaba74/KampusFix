import { SelectField, TextAreaField, TextField } from "@/components/ui/text-field";
import { requestCategories } from "@/lib/db-enums";
import { categoryLabels } from "./labels";
import { requestLimits, type RequestField } from "./schemas";

export type FieldProps = { id: string; name: string; required: boolean; defaultValue?: string; errors?: string[] };

/** Ana sayfadaki hızlı form ile yeni talep formunun ortak alanları */
export function RequestContentFields({ field, rows }: { field: (name: RequestField) => FieldProps; rows: number }) {
  const category = field("category");
  return (
    <>
      <SelectField {...category} label="Kategori" defaultValue={category.defaultValue ?? ""}>
        <option value="">Kategori seç</option>
        {requestCategories.map((value) => (
          <option key={value} value={value}>
            {categoryLabels[value]}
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
          rows={rows}
        />
      </div>
    </>
  );
}
