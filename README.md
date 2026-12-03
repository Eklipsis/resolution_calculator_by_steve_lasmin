# Resolution Calculator by Steve Lasmin

A lightweight ComfyUI custom node that calculates output width and height from a target resolution (longest side), aspect ratio, block-size multiplier, and rounding mode — complete with a live in-node preview.

**Author:** Steve Lasmin  
**Support:** https://boosty.to/stevelasmin

## Features

- Set a **target resolution** (longest side in pixels)
- Choose an **aspect preset** (`1:1`, `3:2`, `4:3`, `16:9`, `16:10`, `21:9`, `2:3`, `3:4`, `9:16`, `9:21`) or define a `custom` ratio via `width_ratio` and `height_ratio`
- Pick a **multiplier** (`16`, `32`, or `64`; default: `32`)
- Select a **rounding mode** (`Nearest`, `Floor`, or `Ceil`; default: `Nearest`) using exact integer arithmetic with the shorter side anchored to the snapped longest side to minimize aspect-ratio drift
- **Live in-node preview** showing calculated dimensions, proportional aspect frame, multiplier, rounding mode, and megapixels directly inside the node before running the queue
- Outputs `width` (`INT`), `height` (`INT`), and `preview` (`STRING`)

Perfect for:
- Creating **Empty Latent Image** nodes with exact VAE/UNet-aligned dimensions
- Resizing images or video frames before diffusion while keeping aspect ratio locked
- Switching cleanly between `16`, `32`, and `64` block-size alignments

## Installation

1. Navigate to your `ComfyUI/custom_nodes/` directory
2. Clone this repository (or extract the release `.zip` into `ComfyUI/custom_nodes/`):
   ```bash
   git clone https://github.com/Eklipsis/resolution_calculator_by_steve_lasmin.git
   ```
3. Restart ComfyUI (and hard-refresh your browser tab so the new JS preview extension loads)

## Usage

The node appears under **utils → Resolution Calculator by Steve Lasmin**.

| Parameter | Description |
|-----------|-------------|
| `resolution` | Target longest side in pixels (`32`–`8192`, default: `1024`) |
| `aspect_preset` | Common aspect presets or `custom` (default: `custom`) |
| `width_ratio` | Custom aspect ratio width component (used when `aspect_preset` is `custom`) |
| `height_ratio` | Custom aspect ratio height component (used when `aspect_preset` is `custom`) |
| `multiplier` | Block size alignment (`16`, `32`, or `64`; default: `32`) |
| `rounding_mode` | Snapping strategy (`Nearest`, `Floor`, or `Ceil`; default: `Nearest`) |

### Rounding Modes

- **Nearest** *(default)*: Snaps the longest side to the nearest multiple of `multiplier` (half-up rounding), then computes and snaps the shorter side from that snapped dimension for the closest match to the selected aspect ratio.
- **Floor**: Rounds down so output dimensions never exceed `resolution` (when `resolution >= multiplier`).
- **Ceil**: Rounds up so the longest side is always at least `resolution`.

### Examples

`resolution = 1024`, `aspect_preset = custom` (`2:3`), `rounding_mode = Nearest`:
- Multiplier `16` → `688 × 1024`
- Multiplier `32` → `672 × 1024`
- Multiplier `64` → `704 × 1024`

`resolution = 1080`, `aspect_preset = 16:9`, `multiplier = 64`:
- `Nearest` → `1088 × 640`
- `Floor` → `1024 × 576`
- `Ceil` → `1088 × 640`

## File Structure

```
resolution_calculator_by_steve_lasmin/
├── __init__.py
├── nodes.py
├── web/
│   └── resolution_calculator_preview.js
├── README.md
├── LICENSE
├── .gitignore
└── pyproject.toml
```

## License

This project is licensed under the **Creative Commons Attribution-NoDerivatives 4.0 International License**.

- ✅ Free to use (personal and commercial)
- ✅ Free to share
- ❌ **Modifications and derivative works are not allowed without permission**

See [LICENSE](LICENSE) for full terms.

To request permission for modifications, contact: **real.eclipse@gmail.com**

## Support

If you find this node useful, consider supporting the author:  
https://boosty.to/stevelasmin
