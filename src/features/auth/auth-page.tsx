export const textLinkClass = "inline-flex min-h-touch items-center text-primary underline underline-offset-4";

export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <h1 className="text-title">{title}</h1>
      {children}
    </div>
  );
}
