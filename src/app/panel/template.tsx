/** Panel menüsü yerinde kalır, yalnızca altındaki sayfa yumuşakça değişir. */
export default function PanelTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
