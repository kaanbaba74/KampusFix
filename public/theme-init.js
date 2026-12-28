// İlk boyamadan önce çalışır; kayıtlı temayı uygulayarak yanlış tema parlamasını önler.
try {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {
  // Depolama kapalıysa sistem teması kullanılır.
}
