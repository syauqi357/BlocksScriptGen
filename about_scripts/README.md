# Random Blocks Grid: Script Manual

This manual follows the final script, v6. It starts with the big picture and then goes chapter by chapter. Every algorithm is explained from first principles.

---

## Chapter 0: The big picture

The script has four jobs:

1. **Read** the rectangle you selected, which gives the area to fill.
2. **Ask** you for settings in a dialog.
3. **Build** a group of blocks and plus marks from those settings.
4. **Redo step 3** every time you change a setting. That's the live preview.

The core idea is a function `build()`. It is a **pure recipe**: the same settings and the same seed always give the same picture. Because of that, the preview can delete everything and rebuild it on each change without the picture flickering.

---

## Chapter 1: The wrapper

```js
#target illustrator
(function () { ... })();
```

- `#target illustrator` tells ExtendScript to run the file in Illustrator.
- `(function(){ ... })();` is an **IIFE**, a function that runs itself right away. Everything inside stays private, so the script's variables can't clash with Illustrator's. Think of it as a closed room.

---

## Chapter 2: Reading the rectangle and Illustrator's coordinates

```js
var gb = src.geometricBounds;  // [left, top, right, bottom]
var AL = gb[0], AT = gb[1];
var AW = gb[2] - gb[0];
var AH = gb[1] - gb[3];
```

Illustrator's Y axis points **up**, unlike a screen where Y points down. So "top" has the *bigger* number, and moving down means *subtracting*. This one fact explains why the script does `AT - r * cellH` later.

The script stores **A**rea **L**eft, **T**op, **W**idth and **H**eight. All the grid math uses only these four numbers.

---

## Chapter 3: The dialog (ScriptUI)

A dialog is a tree: window → groups and panels → controls. The script uses two kinds of event:

- `onChanging` on text boxes fires on **every keystroke**.
- `onClick` and `onChange` on checkboxes and dropdowns fire when you pick something.

Every one of them calls `update()`, so the preview follows your input.

---

## Chapter 4: The small helper tools

| Helper | What it does | Analogy |
|---|---|---|
| `num(field, default)` | Reads a text box as a number, or uses the default if you typed junk | A bouncer who rejects bad input |
| `clamp(v, a, b)` | Forces a value into the range a to b | Guardrails |
| `parseHex("#1E3A8A")` | Turns hex text into `[30, 58, 138]` | A translator |
| `mix(a, b, t)` | Blends two colors: t=0 gives a, t=1 gives b | Mixing paint |

`mix` is **linear interpolation (lerp)**, the most important formula in the script:

```
result = a + (b - a) * t
```

You start at `a` and walk a fraction `t` of the distance toward `b`. The gradient, the color blend and the opacity range all use this idea.

---

## Chapter 5: The seeded random number generator

JavaScript's `Math.random()` can't be repeated. If the preview used it, every tweak would reshuffle the whole picture. So the script uses its own generator:

```js
state = (state * 1664525 + 1013904223) % 4294967296;
return state / 4294967296;
```

This is a **Linear Congruential Generator (LCG)**. Each step multiplies the state, adds a constant, and wraps around at 2³². Dividing by 2³² turns the result into a number between 0 and 1.

- **Same seed gives the same sequence**, so the layout is repeatable. This is why you can note a seed you like.
- The **Re-roll** button just picks a new seed.
- **Draw order matters.** For every block the script always draws three randoms (`rEmpty`, `rOp`, `rCol`), whether it needs them or not. If it skipped some, changing "empty chance" would shift every later number and reshuffle the whole grid. Always drawing the same count keeps each block's random values tied to its own position.

---

## Chapter 6: Grid math

```js
cellW = AW / cols;
rows  = round(AH / cellW);   // when "square cells" is on
cellH = AH / rows;
```

- You choose the columns. The cell width is the rectangle width divided by them.
- With square cells on, the row count is however many of those cells fit in the height. `cellH` is then recomputed so the rows **exactly** fill the rectangle (the cells end up *almost* square).

Position of the block in row `r`, column `c`:

```js
left = AL + c * cellW      // moves right
top  = AT - r * cellH      // moves down (Y is up, so subtract)
```

**Plus marks** sit on the grid *intersections*. A grid with `cols` columns has `cols + 1` vertical lines, so the marks form a `(cols+1) × (rows+1)` grid. That's the "fence post" rule: 3 fence sections need 4 posts.

---

## Chapter 7: Position factor *t* (the gradient direction)

Every block gets a number `t` from 0 to 1 that says where it sits along the chosen direction. Position is first normalized to the block center:

```js
u = (c + 0.5) / cols     // 0..1 across
v = (r + 0.5) / rows     // 0..1 down
```

The `+ 0.5` uses the middle of the block, not its edge.

| Direction | Formula | Meaning |
|---|---|---|
| Left > Right | `u` | Grows to the right |
| Right > Left | `1 - u` | Flipped |
| Top > Bottom | `v` | Grows downward |
| Diagonal | `(u + v) / 2` | Average of both axes |
| Radial | distance from (0.5, 0.5), divided by 0.7071 | 0 at the center, 1 at the corners |
| Z pattern | `(r*cols + c) / (total - 1)` | Reading order index |
| Snake | same, but odd rows count backward | Zigzag |

Details:
- **0.7071** is √2/2, the distance from the center to a corner of a unit square. Dividing by it scales the corners to exactly 1.
- **Z pattern** numbers the blocks 0, 1, 2, … like reading a page, then divides by the last index, so the first block is 0 and the last is 1.
- **Snake** reverses the column on odd rows with `nc - 1 - c`, so the end of one row meets the start of the next with no jump.

---

## Chapter 8: `blend()`: gradient plus noise

```js
blend(pos, rv, amt) = pos * (1 - amt) + rv * amt
```

This is another lerp, between the **ordered** value (`pos`) and the **random** value (`rv`). The `amt` is your randomness slider.
- At 0 you get a clean gradient.
- At 100 you get pure noise.
- Around 20–40 you get a "noisy gradient".

---

## Chapter 9: Color

```js
t < 0.5 ? mix(A, M, t*2) : mix(M, B, (t - 0.5)*2)   // 3 colors
mix(A, B, t)                                          // 2 colors
```

With a middle color, the 0..1 range is split in two halves. Each half is rescaled to 0..1 (`t*2` and `(t-0.5)*2`) and blended between its own pair of colors. The color's `t` is `blend(pos, rCol, colRand)`, so "color randomness" works the same way as Chapter 8.

---

## Chapter 10: Opacity and holes

For each block, the order of decisions is:
1. If `rEmpty < emptyChance`, the block becomes a **hole**: no fill, only the thin outline at 40% opacity.
2. Otherwise, `opacity = opMin + t * (opMax - opMin)`, which is a lerp from min to max.

By default `t` is just the random value `rOp`. If you tick "Opacity also follows direction", then `t = blend(pos, rOp, randAmt)`, like the color.

This is the v6 fix. Before, opacity and the gradient were tied together, so early blocks in the Z order faded away.

---

## Chapter 11: Plus marks

Each mark is a group of **two lines** drawn with `setEntirePath`: one horizontal and one vertical, each of length `2 × arm` and centered on the intersection. Grouping them lets one `opacity` value apply to the whole plus. `Math.max(5, …)` keeps the marks from disappearing completely.

---

## Chapter 12: The live preview loop

```
update() → build():
  1. clearCurrent()      // delete the old group
  2. read all settings
  3. create a new group and fill it
  4. app.redraw()        // refresh the screen
```

- All output sits in **one group** (`current`), so removing it is a single `remove()` call.
- **Generate**: keep the group. **Cancel**: remove it.
- If Live preview is off, nothing is built until you press Generate.

Honest limit: `build()` recreates **every object** on every keystroke. The work grows with `rows × cols`. 12×8 is instant; 100×100 is about 10,000 objects plus the plus marks, so it will lag. Turn the preview off for big grids.

---

## Chapter 13: The UI helpers

- **Steppers:** a `keydown` listener checks for Up/Down, adds or subtracts `step` (×10 with Shift), rounds to two decimals, clamps to min/max, then calls `update()`. Setting `text` from code doesn't fire `onChanging`, so `update()` must be called by hand.
- **Swatches:** a custom-drawn button whose `onDraw` fills a rectangle with the color parsed from the hex box. `notify("onDraw")` forces a repaint.
- **Gradient strip:** 60 thin rectangles, each colored by the same `mix` logic as the real build.
- **Color picker:** `$.colorPicker()` returns a number like `0xRRGGBB`. The script shifts bits (`>> 16`, `>> 8`, `& 255`) to pull out the red, green and blue values.

---

## Cheat sheet: "I want to change…"

| Goal | Look at |
|---|---|
| New direction | `gradT()` (add a `case`) and the direction dropdown list |
| Different default look | the numbers in each `addField(...)` / `addColorField(...)` |
| Rounded blocks | where `rect` is created (use `roundedRectangle`) |
| Different random engine | `rnd()` |

The script is untested in a real Illustrator session. If one part misbehaves, say which chapter it belongs to and we'll debug just that piece.

If you want this as a proper PDF or document to keep, I can make one.