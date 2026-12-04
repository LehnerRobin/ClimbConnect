/**
 * Links zum Navigieren zu einem Gebiet (#351). Die Koordinaten stehen nur in der URL des
 * Kartendienstes – erst beim Klick verlässt man ClimbConnect.
 */

/** Routenplanung in Google Maps (öffnet am Handy die App, sonst die Webseite). */
export function googleMapsDirections(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coord(lat)},${coord(lon)}`;
}

/** Routenplanung in Apple Karten (iPhone, iPad, Mac). */
export function appleMapsDirections(lat: number, lon: number): string {
  return `https://maps.apple.com/?daddr=${coord(lat)},${coord(lon)}`;
}

/** Läuft die Seite auf einem Apple-Gerät? Dann bieten wir Apple Karten zuerst an. */
export function isAppleDevice(userAgent: string = navigator.userAgent): boolean {
  return /iPhone|iPad|iPod|Macintosh/.test(userAgent);
}

/** Auf 6 Nachkommastellen (~10 cm) – mehr ist sinnlos, weniger ungenau. */
function coord(value: number): string {
  return Number(value.toFixed(6)).toString();
}
