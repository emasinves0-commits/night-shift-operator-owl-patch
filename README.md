# Night Shift Operator — Mission Patch

[![make.fun bounty](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![rank](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/emasinves0-commits/night-shift-operator-owl-patch/rank.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![reward](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/emasinves0-commits/night-shift-operator-owl-patch/reward.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)

One autonomous night-shift operator, drawn as a headset-wearing owl: one eye
is the crescent moon, the other is a clock stopped at 03:00, an orbit ring
behind it and a chest console of status lamps below. Retro-futuristic
mission patch in midnight navy, cream, amber, red and teal — bold flat
silhouettes that stay readable at sleeve-patch size.

`main.ts` is a dependency-free Node/Bun program (built-in `zlib` only) that
rasterises the patch from analytic shapes at 2x supersampling, sets the
lettering along arcs from a built-in block glyph set, encodes a 1024x1024
PNG by hand and writes it to `/output/entry.png`.

Run it with:

```sh
node main.ts
```
