/** A location is named by its address alone (owner, 2026-11-29): everything from the first comma is dropped ("Cl 12B #3-30, calle angosta" is "Cl 12B #3-30"). Applied where locations are loaded, so every screen shows the same; the stored data is unchanged. */
export const shortAddress = (location: string) => location.split(',')[0].trim()
