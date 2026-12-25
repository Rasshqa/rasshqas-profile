/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    locale: import('./data/portfolio').Locale;
  }
}
