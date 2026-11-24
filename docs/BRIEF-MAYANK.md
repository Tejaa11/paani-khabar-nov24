# Paani Khabar | Mayank
Surat landmark data and multilingual aliases
Estimated effort: 60-90 minutes / Branch: mayank-landmarks
A caller reports a flooded street by name. Your two files let Tejas put that report on the map and help
Parth recognise the same place in another language.
1. Verify the 12 map locations
src/core/landmarks.ts
Export LANDMARKS: Landmark[] and getLandmark(name): Landmark using the shared Landmark
type from Tejas. For each name below, verify latitude and longitude against OpenStreetMap or
Google Maps. For Ring Road, choose an identifiable junction and name it in your handoff.
Udhna Station
Udhna Darwaja
Surat Railway Station
Majura Gate
Athwa Gate
Ring Road
Varachha
Adajan
Katargam
Piplod
Sarthana
Sachin GIDC
2. Record the names callers use
src/core/aliases.ts
Export ALIASES: Record<string, string[]> keyed by the exact canonical names above. Write the
spellings by hand. Include English, Gujarati script, Devanagari and common Roman Hindi or Gujarati
variants for each place.
Start with Udhna Station and Udhna Darwaja. Include variants such as "Udna station" and "Udhana
darwaja". Leave bare "Udhna" ambiguous so Parth can ask the caller which place they mean. Parth
owns the matching logic and its tests.
Check both files and hand them over
Check that all 12 names are unique, every coordinate points to its intended place and the alias keys
match the landmark names exactly. Check the two Udhna entries side by side.
Commit the two files on your branch using your own GitHub account. Share the branch or commit
with Tejas for the map and with Parth for parsing and route matching. Point out the Ring Road
junction and the ambiguous Udhna example.
