# Fonts

All the families in the first table are licensed under the SIL Open Font License 1.1 (https://openfontlicense.org) and bundled with the app so it runs offline. Downloaded from Google Fonts on 2026-09-24.

| Family | Files | Designer | Used for |
|---|---|---|---|
| Press Start 2P | `PressStart2P-Regular.ttf` | CodeMan38 | the 16-bit UI kit (menus, HUD, prompts) |
| Anton | `Anton-Regular.ttf` | Vernon Adams | Player Card numbers and names, OVR badge |
| Barlow Condensed | `BarlowCondensed-400/600/700.ttf` | Jeremy Tribby | Player Card labels and first names |
| Chakra Petch | `ChakraPetch-Regular.ttf`, `ChakraPetch-SemiBold.ttf` | Cadson Demak | BRIEF_11's working pick for tables, the strip and body text (the "hybrid" screen face); downloaded from Google Fonts 2026-09-27, adopted by the app in BRIEF_12 |

## Season card frames (V4 P3)

The eleven frames for 2015 to 2025 (`design/cards/frames/`, `packages/app/src/renderer/ui/cards/frames/`) use the faces their designs name. All SIL OFL 1.1, downloaded from Google Fonts on 2026-10-02 as static TrueType files, declared in `ui/cards/frames/fonts.css`. Each covers the accented letters in the player names (Á É Í Ñ Ó Ú, both cases).

| Family | Files | Frame |
|---|---|---|
| IBM Plex Mono | `IBMPlexMono-400/600.ttf` | 2015 Blueprint (notes, tool values) |
| Archivo Narrow | `ArchivoNarrow-700.ttf` | 2015 Blueprint (name) |
| Bebas Neue | `BebasNeue-400.ttf` | 2016 Split Panel (upright name, year) |
| Barlow | `Barlow-500/600/700.ttf` | 2016 Split Panel, 2021 Record Sleeve, 2025 Big Number (small text) |
| Bangers | `Bangers-400.ttf` | 2017 Comic Book (name, numbers, sound effect) |
| Comic Neue | `ComicNeue-700.ttf` | 2017 Comic Book (captions) |
| Archivo Black | `ArchivoBlack-400.ttf` | 2018 Ticket Stub (name) |
| Courier Prime | `CourierPrime-400/700.ttf` | 2018 Ticket Stub (ticket text) |
| Abril Fatface | `AbrilFatface-400.ttf` | 2020 Postage Stamp (name, numbers) |
| Libre Franklin | `LibreFranklin-500/600/700/800.ttf` | 2020 Postage Stamp, 2022 Heritage (small text) |
| Righteous | `Righteous-400.ttf` | 2021 Record Sleeve (name, label) |
| Playfair Display | `PlayfairDisplay-700.ttf`, `PlayfairDisplay-700i.ttf` | 2022 Heritage (name, numbers) |
| Russo One | `RussoOne-400.ttf` | 2023 Chrome Foil (name, year, numbers) |
| DM Serif Display | `DMSerifDisplay-400.ttf` | 2024 Magazine Cover (name, cover line) |
| Archivo | `Archivo-600/800.ttf` | 2024 Magazine Cover (small text) |
| Big Shoulders Display | `BigShouldersDisplay-700/900.ttf` | 2025 Big Number (the number, name, tools) |

2019 Arcade uses Press Start 2P and 2026 Night Game uses Anton and Barlow Condensed, both already above.

The OFL allows bundling, embedding and redistribution with software; the fonts themselves may not be sold on their own. Reserved font names are not used for anything but the original fonts.

# Sounds

Every sound effect and music loop in the demo is synthesised at runtime with the Web Audio API (`packages/app/src/renderer/ui/retro/chip.ts`): square, triangle and noise voices, no samples. Nothing to credit.

# Team marks and headshots

`assets/team-logos/` (club logos and wordmarks) and `assets/headshots/` (official MLB player photos) are for Billy's personal build only; see `plan/CARDS_SPEC.md` §7.
- Old Standard TT 400, 400 italic, 700 (OldStandardTT-*.woff2): The Daily Dinger's newspaper copy (V9 D5). SIL Open Font License 1.1, OFL-OldStandardTT.txt. From @fontsource/old-standard-tt 5.3.0 (latin subset).
