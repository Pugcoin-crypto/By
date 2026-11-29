// Formatting for the home page. Outfit renders U+202F badly, so a regular
// no-break space separates thousands here.
export const huf = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} Ft`;
