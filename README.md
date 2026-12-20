<!--
  PLACEHOLDER GUIDE
  Replace every value in ALL_CAPS_WITH_UNDERSCORES, for example:
    BANNER_IMAGE_URL     -> link to your banner image
    BUY_LINK_URL         -> link to your store / donate page
    YOUR_NAME            -> your name or handle
  Search this file for "PLACEHOLDER" to find image spots quickly.
-->

<p align="center">
  <img src="BANNER_IMAGE_URL" alt="Random Blocks Grid banner" width="100%">
  <!-- PLACEHOLDER: banner image (recommended ~1600x600) -->
</p>

<h1 align="center">Blocks Script Gen</h1>

<p align="center">
  A script for Adobe Illustrator that turns any rectangle into a grid of random-opacity blocks, with color gradients.
  <br>
  Live preview. Pay what you want.
</p>

<p align="center">
  <a href="BUY_LINK_URL"><img src="BUY_BADGE_IMAGE_URL" alt="Get the script" height="48"></a>
  <!-- PLACEHOLDER: main "Get it / Buy" button image -->
</p>

<p align="center">
  <img src="BADGE_VERSION_IMAGE_URL" alt="version">
  <img src="BADGE_ILLUSTRATOR_IMAGE_URL" alt="Adobe Illustrator">
  <img src="BADGE_LICENSE_IMAGE_URL" alt="license">
  <!-- PLACEHOLDER: small badges (version / Illustrator / license) -->
</p>

---

## Preview

<p align="center">
  <img src="PREVIEW_IMAGE_1_URL" alt="Preview 1" width="48%">
  <img src="PREVIEW_IMAGE_2_URL" alt="Preview 2" width="48%">
  <!-- PLACEHOLDER: two example results side by side -->
</p>

<p align="center">
  <img src="DIALOG_SCREENSHOT_URL" alt="Settings dialog" width="60%">
  <!-- PLACEHOLDER: screenshot of the settings dialog -->
</p>

<p align="center">
  <img src="DEMO_GIF_URL" alt="Live preview demo" width="80%">
  <!-- PLACEHOLDER: short GIF showing the live preview while changing settings -->
</p>

---

## Features

- **Rectangle-driven**: select any rectangle, and the grid fills its exact size and position.
- **Live preview**: the artboard updates while you type or change a setting. Cancel removes everything.
- **Color gradients**: two or three colors, with adjustable color randomness.
- **Layout patterns**: left/right, top/bottom, diagonal, radial, **Z pattern** (reading order) and **Snake** (zigzag rows).
- **Random opacity** with a minimum and maximum range, plus an optional percentage of empty cells.
- **"+" marks** on every grid corner with their own random opacity, color and size.
- **Seeded randomness**: note the seed number to get the same layout again, or press **Re-roll** for a new one.
- **Easy editing**: output is one named, grouped layer of normal vector objects.
- **Number boxes** respond to the Up/Down arrow keys (hold Shift for steps of 10).

---

## Support the project

This script is **pay what you want**. Pick the amount that feels right for you. Every contribution helps me keep making tools like this while I look for work.

<p align="center">
  <a href="BUY_LINK_URL_1"><img src="SUPPORT_BUTTON_1_IMAGE_URL" alt="Support on PLATFORM_1" height="44"></a>
  &nbsp;
  <a href="BUY_LINK_URL_2"><img src="SUPPORT_BUTTON_2_IMAGE_URL" alt="Support on PLATFORM_2" height="44"></a>
  &nbsp;
  <a href="BUY_LINK_URL_3"><img src="SUPPORT_BUTTON_3_IMAGE_URL" alt="Support on PLATFORM_3" height="44"></a>
  <!-- PLACEHOLDER: up to three support/buy buttons (for example Trakteer, Saweria, Gumroad) -->
</p>

<p align="center">
  <img src="QRIS_IMAGE_URL" alt="QRIS" width="220">
  <!-- PLACEHOLDER: QRIS or payment QR code image (optional) -->
</p>

Suggested price: **PRICE_SUGGESTION** (you can pay more or less).

---

## Installation

1. Download `scriptBlocksGen.jsx`.
2. Put it somewhere easy to find. Optional: copy it into Illustrator's `Presets/Scripts` folder so it appears in the menu after a restart.
3. Open Illustrator. That's all you need.

---

## How to use

1. **Draw a rectangle** (`M`) the size you want the grid to be.
2. **Keep it selected**, then go to `File > Scripts > Other Script...` and choose the `.jsx` file.
3. **Tweak the settings.** The artboard updates live.
4. Press **Generate** to keep the result, or **Cancel** to remove the preview.

Your original rectangle is never modified. The grid is placed on top of it, so hide or delete the rectangle afterward if you don't want it showing.

<p align="center">
  <img src="HOWTO_IMAGE_URL" alt="How to use" width="80%">
  <!-- PLACEHOLDER: step-by-step image (4 small screenshots) -->
</p>

---

## Video Tutorial
[![Watch the tutorial](https://img.youtube.com/vi/VIDEO_ID/hqdefault.jpg)](https://www.youtube.com/watch?v=VIDEO_ID)

---

## Settings reference
### Grid
| Setting | What it does | Default |
|---|---|---|
| Columns | Number of columns. Width of a cell = rectangle width / columns | 12 |
| Square cells | Calculates the rows so cells stay (almost) square | On |
| Rows | Used only when "Square cells" is off | 8 |
| Grid line width | Thickness of the lines around the blocks (px) | 0.5 |

### Opacity
| Setting | What it does | Default |
|---|---|---|
| Min opacity | Lowest opacity a block can get (%) | 35 |
| Max opacity | Highest opacity a block can get (%) | 100 |
| Empty cells chance | Percentage of blocks left unfilled (only the line shows) | 5 |

### Layout / gradient direction
| Setting | What it does | Default |
|---|---|---|
| Direction | The order that drives the color gradient (see below) | Z pattern |
| Opacity also follows direction | Makes opacity follow the direction too, not just color | Off |
| Randomness when following | Noise mixed into the opacity gradient when the box above is on | 40 |

**Directions:** None (pure random) · Left > Right · Right > Left · Top > Bottom · Bottom > Top · Diagonal · Radial (center > edge) · Radial (edge > center) · **Z pattern** · **Snake**

### Block color
| Setting | What it does | Default |
|---|---|---|
| Mode | Single color (A) or Gradient (A > B) | Gradient |
| Color A / Color B | Gradient start and end (hex) | `#1E3A8A` / `#F97316` |
| Use middle color | Adds a third color between A and B | Off |
| Color randomness | 0 = clean gradient, 100 = fully random colors | 20 |
| Grid line color | Color of the outlines (hex) | `#000000` |

Click a color swatch to open the color picker, or type a hex code. The strip under the color fields shows the gradient.

### Plus (+) marks
| Setting | What it does | Default |
|---|---|---|
| Add + on every corner | Turns the marks on or off | On |
| Arm length | Size of each plus (px) | 6 |
| Stroke | Line thickness (px) | 1 |
| Color | Color of the plus marks (hex) | `#FFFFFF` |

### Background and seed
| Setting | What it does | Default |
|---|---|---|
| Show background | Draws a filled rectangle behind the blocks | On |
| Background color | Hex color of that rectangle | `#7A7A7A` |
| Seed / Re-roll | The number behind the randomness. Same seed gives the same layout | Random |

---

## Tips

- **Solid, vivid look:** raise *Min opacity* to 60 to 70 and set *Empty cells* to 0.
- **High contrast:** lower *Min opacity* to around 20.
- **Clean gradient with just a bit of noise:** set *Color randomness* to 10 to 20.
- **Big grids:** with 80x80 or more, turn **Live preview** off first. Thousands of objects take time to redraw.
- **Found a layout you love?** Write down the **seed** number.

---

## Compatibility

- Adobe Illustrator: **Adobe Illustrator 2021**
- Operating system: **Windows 11 25H2** 
   > expected works in windows 10
- Works in RGB and CMYK documents.

> Found a bug? Please open an issue or message me with your Illustrator version and the error text.

---

## FAQ

**The script says "Select a rectangle first".**
Make sure the rectangle is selected (not grouped or a live shape that is locked) and run the script again.

**The preview is slow.**
Reduce the number of columns, or turn off Live preview and press Generate when you're ready.

**Can I use the result in commercial work?**
LICENSE_ANSWER_PLACEHOLDER

**Can I resell or redistribute the script?**
REDISTRIBUTION_ANSWER_PLACEHOLDER

---

## Changelog

| Version | Notes |
|---|---|
| v1.0 | First release: random-opacity grid, "+" marks, live preview, color gradients, Z pattern and Snake layouts, seed and Re-roll |

---

## License

LICENSE_NAME_PLACEHOLDER. See `LICENSE` for details.

---

## Contact and credits

<p align="center">
  <a href="INSTAGRAM_URL"><img src="INSTAGRAM_ICON_IMAGE_URL" alt="Instagram" height="32"></a>
  <a href="https://github.com/syauqi357"><img src="GITHUB_ICON_IMAGE_URL" alt="GitHub" height="32"></a>
  <!-- PLACEHOLDER: social icons -->
</p>

Made by **Syauqi Husin**. Thank you for supporting independent tools.