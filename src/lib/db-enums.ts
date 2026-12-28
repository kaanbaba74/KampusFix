// Veritabanındaki enum'ların tek TypeScript karşılığı. Değer eklemek için önce yeni migration yazılır.
export const userRoles = ["student", "staff", "admin"] as const;
export const requestCategories = ["electrical", "plumbing", "furniture", "internet", "cleaning", "other"] as const;
export const requestPriorities = ["low", "normal", "high"] as const;
export const requestStatuses = ["new", "progress", "resolved", "closed"] as const;
export const notificationKinds = ["request_status_changed", "request_assigned"] as const;

export type UserRole = (typeof userRoles)[number];
export type RequestCategory = (typeof requestCategories)[number];
export type RequestPriority = (typeof requestPriorities)[number];
export type RequestStatus = (typeof requestStatuses)[number];
export type NotificationKind = (typeof notificationKinds)[number];
