export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm sm:my-6 sm:p-8">
      <h1 className="text-title">{title}</h1>
      {children}
    </div>
  );
}
