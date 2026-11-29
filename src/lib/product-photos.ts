// Built-in photos for the seed menu (public/menu/<id>.webp, cut from the
// restaurant's own menu). An imageUrl set in the admin always wins.

import type { Product } from "./types";

const PHOTO_IDS = new Set([
  "andalouse-szosz",
  "antalya-durum",
  "antalya-pita",
  "antalya-tal",
  "asvanyviz",
  "ayran",
  "cheddar-sajtszosz",
  "chili-cheese-nuggets-tal",
  "classic-nuggets-tal",
  "csipos-szosz",
  "csokis-baklava",
  "curry-szosz",
  "dios-baklava",
  "extra-borjuhus",
  "extra-csirkehus",
  "falafel-durum",
  "falafel-pita",
  "falafel-tal",
  "feta-durum",
  "feta-pita",
  "feta-tal",
  "fokhagymas-szosz",
  "hannibal-szosz",
  "hasabburgonya",
  "hell-025",
  "hell-05",
  "istanbul-durum",
  "istanbul-pita",
  "istanbul-tal",
  "jazmin-rizs",
  "mix-durum",
  "mix-pita",
  "mix-tal",
  "pisztacias-baklava",
  "pita-kenyer",
  "rantott-csirkemell-tal",
  "rantott-sajt-tal",
  "samurai-szosz",
  "sima-durum",
  "sima-pita",
  "sima-tal",
  "tartarmartas",
  "udito-033",
  "udito-05",
  "xixo-025",
]);

export function productImage(p: Pick<Product, "id" | "imageUrl">): string | undefined {
  if (p.imageUrl) return p.imageUrl;
  return PHOTO_IDS.has(p.id) ? `/menu/${p.id}.webp` : undefined;
}
