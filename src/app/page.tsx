import { ThemeSelect } from "@/components/theme/theme-select";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-3 px-gutter">
      <h1 className="text-title">KampüsFix</h1>
      <p className="text-muted-foreground">Kampüs arıza ve talep sistemi.</p>
      <ThemeSelect />
    </main>
  );
}
