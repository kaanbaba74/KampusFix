const base = "inline-flex min-h-touch items-center justify-center gap-2 rounded-control px-5 font-semibold shadow-sm transition";

export const buttonClass = `${base} bg-primary text-primary-foreground hover:bg-primary/90`;
export const signInButtonClass = `${base} bg-sign-in text-sign-in-foreground hover:bg-sign-in/90`;
export const secondaryButtonClass = `${base} border border-border bg-card text-card-foreground hover:bg-muted`;

const chip = "inline-flex min-h-touch items-center rounded-full px-4 text-sm font-semibold transition";

/** Süzgeç hapları */
export const chipClass = `${chip} border border-border bg-card text-card-foreground hover:bg-muted`;
export const currentChipClass = `${chip} border border-foreground bg-foreground text-background`;
