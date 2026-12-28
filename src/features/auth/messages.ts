import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";
import { logEvent } from "@/lib/log";

export const authMessages = {
  tooManyRequests: "Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene.",
  unavailable: "Şu anda işlem yapılamıyor. Biraz sonra tekrar dene.",
  weakPassword: "Bu parola kolay tahmin edilebilir. Daha uzun veya farklı bir parola seç.",
  // Hesap yok, parola yanlış ve e-posta onaysız durumlarında aynı metin
  signInFailed: "E-posta veya parola hatalı. Yeni kayıt olduysan önce e-postandaki onay bağlantısına tıkla.",
  resetRequested:
    "İsteğini aldık. Bu adresle bir hesap varsa birkaç dakika içinde parola yenileme bağlantısı gelecek. " +
    "Bağlantıyı bu tarayıcıda aç. Gelmezse istenmeyen klasörüne bak.",
  resetLinkInvalid: "Bağlantı geçersiz, süresi dolmuş ya da başka bir tarayıcıda istenmiş. Aşağıdan yeni bağlantı iste.",
  resetFailed: "Parola değiştirilemedi. Aşağıdan yeni bağlantı isteyip farklı bir parola dene.",
  signUpDone:
    "İsteğini aldık. Bu adresle onaylanmış bir hesap yoksa birkaç dakika içinde bir onay bağlantısı gelecek. " +
    "Gelmezse istenmeyen klasörüne bak. Hesabın zaten varsa giriş yap veya parolanı sıfırla.",
};

// Yalnızca hesaptan bağımsız hatalar kullanıcıya söylenir. Kalan her hata (hesap var, e-posta gönderilemedi,
// e-posta sınırı doldu) hesabın varlığını belli edebileceği için null döner ve başarıyla aynı yanıt verilir.
export function accountNeutralProblem(error: AuthError) {
  if (error.code === "over_request_rate_limit") return authMessages.tooManyRequests;
  if (error.code === "signup_disabled" || error.code === "email_provider_disabled") return authMessages.unavailable;
  // status 0: sunucuya hiç ulaşılamadı.
  if (isAuthRetryableFetchError(error) && error.status === 0) return authMessages.unavailable;
  return null;
}

// Supabase'in hata metni e-posta içerebilir; loga yalnızca kod yazılır.
export function logAuthError(operation: string, error: AuthError) {
  logEvent("error", `auth.${operation}`, { code: error.code ?? error.name, http: error.status });
}
