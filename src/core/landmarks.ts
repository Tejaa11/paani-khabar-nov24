import type { Landmark } from "./types";

// Coordinates from © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
// A locality pin represents the named reference point given beside it.
export const LANDMARKS: Landmark[] = [
  // Udhna Junction railway station. https://www.openstreetmap.org/node/4730516847
  { name: "Udhna Station", lat: 21.1704267, lng: 72.8509905 },
  // Udhna Main Road at the Darwaja junction. https://www.openstreetmap.org/node/5334039317
  { name: "Udhna Darwaja", lat: 21.1836771, lng: 72.8308378 },
  // Surat mainline station (ST). https://www.openstreetmap.org/node/414782961
  { name: "Surat Railway Station", lat: 21.2050293, lng: 72.8407427 },
  // Surface junction beneath Majura Gate Flyover. https://www.openstreetmap.org/node/391278841
  { name: "Majura Gate", lat: 21.1808523, lng: 72.8184301 },
  // Centre of Athwa Gate Circle. https://www.openstreetmap.org/way/34113410
  { name: "Athwa Gate", lat: 21.1857316, lng: 72.8107597 },
  // Sahara Darwaja junction on Ring Road. https://www.openstreetmap.org/node/2629377328
  { name: "Ring Road", lat: 21.1945721, lng: 72.8437904 },
  // Mini Bazar on the Varachha Road corridor. https://www.openstreetmap.org/node/6181546635
  { name: "Varachha", lat: 21.2103907, lng: 72.8512421 },
  // Adajan Gam, near LP Savani Road. https://www.openstreetmap.org/node/7944681327
  { name: "Adajan", lat: 21.1901059, lng: 72.7890318 },
  // Naginawadi Road near Katargam Lake. https://www.openstreetmap.org/node/8867153428
  { name: "Katargam", lat: 21.2230254, lng: 72.837555 },
  // Piplod Main Road at Piplod Bypass Street. https://www.openstreetmap.org/node/3170063544
  { name: "Piplod", lat: 21.1571599, lng: 72.7785435 },
  // Sarthana Jakatnaka. https://www.openstreetmap.org/node/6179391942
  { name: "Sarthana", lat: 21.2301328, lng: 72.9008193 },
  // Road No. 2 junction at the GIDC estate. https://www.openstreetmap.org/node/1523431602
  { name: "Sachin GIDC", lat: 21.0982065, lng: 72.8632033 },
];

// Callers resolve aliases and ambiguity before looking up a canonical name.
export function getLandmark(name: string): Landmark {
  const landmark = LANDMARKS.find((place) => place.name === name);
  if (!landmark) throw new RangeError(`Unknown Surat landmark: ${name}`);
  return landmark;
}
