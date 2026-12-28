const formatter = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });

export const formatDate = (iso: string) => formatter.format(new Date(iso));
