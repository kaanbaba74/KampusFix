import type { RoleChangeResult } from "./change-user-role";

export const roleMessages: Record<RoleChangeResult, string> = {
  changed: "Rol değiştirildi.",
  unchanged: "Kişinin rolü zaten bu; değişiklik yapılmadı.",
  invalid: "Form okunamadı. Parolanı yazdığından emin ol; olmazsa sayfayı yenile.",
  wrongPassword: "Parolan yanlış. Rol değiştirilmedi.",
  tooManyRequests: "Kısa sürede çok fazla deneme yaptın. 15 dakika sonra tekrar dene.",
  notAllowed: "Bu işlem için yetkin yok. Sayfayı yenile.",
  ownRole: "Kendi rolünü değiştiremezsin.",
  notFound: "Bu hesap artık yok.",
  changedMeanwhile: "Sen bakarken bu kişinin rolü değişti. İşlemin yapılmadı; ekranda güncel rol var. Kontrol edip tekrar dene.",
  emailNotConfirmed: "Bu kişi e-postasını onaylamadığı için yetki verilemez.",
  failed: "Rol değiştirilemedi. Biraz sonra tekrar dene.",
};
