import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';

export const APP_LOCALE = 'es';

let registered = false;

/** Registers Spanish locale data (dates, numbers) once. */
export function registerSpanishLocale(): void {
  if (!registered) {
    registerLocaleData(localeEs, APP_LOCALE);
    registered = true;
  }
}
