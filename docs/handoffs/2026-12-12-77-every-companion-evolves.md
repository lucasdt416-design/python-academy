# Handoff 77: every companion evolves

Date: 2026-12-12 (America/Toronto)  
Status: **in_review**. One pull request from `game/more-evolutions`, **stacked on #92**. Frontend art and data only.

![Rows: first look, at Friendly, at Bonded. Embi, Glint, Mallet, Bristle, Lumen, Shard, Riffle](images/77-evolutions.png)

Handoff 72 gave evolved looks to Pip, Wick, Nori and Quill. Now the other seven have them too, at the same bond levels (Friendly and Bonded), cosmetic only as before:

| Companion | At Friendly | At Bonded |
| --- | --- | --- |
| Embi | Coralflare: coral wings, a flame-tipped tail | Reefdrake: great coral wings and antlers |
| Glint | Sparkhorn: a lightning crest | Tempestusk: a tall crest and an aurora trail |
| Mallet | Hammerjaw: sharp new fins | Anvilshark: a gold-studded armoured hammer head |
| Bristle | Cinderquill: flames on its quills | Kilnspine: a full ring of fire |
| Lumen | Lanternlot: rising bubbles | Abyssglow: a ring of light |
| Shard | Keyward: floating shoulder stones | Archsentinel: a floating arch with the keystone gem |
| Riffle | Foldfox: a wider fan of cards | Archivulpine: a ribbon bookmark and a quill pen |

## Decisions and why

- **Grown from the first look, not redrawn.** The sculptor now has a scale transform (`Canvas.T`, `identity()`): an evolved look is the first look drawn larger about its feet, plus new parts. Faces keep their pixel size, so eyes stay crisp. This keeps each line recognisably the same creature, as an evolution should be, and took minutes per line instead of hours.
- **No nine-tailed fox.** Riffle's last look adds a ribbon and a quill instead of more tails, to stay clear of a well-known franchise creature.

## How it was tested

- `sprites.spec.ts` now checks that every companion in `EVOLUTIONS` has both evolved drawings; `battle-rules.spec.ts` checks that every companion has an evolution line. 25 of 25 pass with `creatures.spec.ts`. Typecheck passes. Checked by eye in the sheet above.
