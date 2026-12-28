import type { UserRole } from "./db-enums";

export const roleLabels: Record<UserRole, string> = { student: "Öğrenci", staff: "Personel", admin: "Yönetici" };
