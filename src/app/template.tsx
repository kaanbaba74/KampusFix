/** Her sayfa geçişinde yeniden kurulur; sayfa yumuşakça belirir. "Hareketi azalt" ayarında animasyon çalışmaz (globals.css). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
