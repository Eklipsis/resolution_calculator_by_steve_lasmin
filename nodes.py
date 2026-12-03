# Resolution Calculator by Steve Lasmin
# https://boosty.to/stevelasmin


class Resolution_Calculator_by_Steve_Lasmin:
    """
    Calculates width and height based on a target resolution (longest side),
    aspect ratio (preset or custom width:height), block-size multiplier
    (16, 32, or 64), and rounding mode (Nearest, Floor, or Ceil).
    Ensures both final dimensions are divisible by the selected multiplier
    while keeping the shorter side anchored to the snapped longest side.

    Resolution Calculator by Steve Lasmin
    https://boosty.to/stevelasmin
    """

    ASPECT_PRESETS = [
        "custom",
        "1:1",
        "3:2",
        "4:3",
        "16:9",
        "16:10",
        "21:9",
        "2:3",
        "3:4",
        "9:16",
        "9:21",
    ]
    MULTIPLIERS = ["16", "32", "64"]
    ROUNDING_MODES = ["Nearest", "Floor", "Ceil"]

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "resolution": ("INT", {
                    "default": 1024,
                    "min": 32,
                    "max": 8192,
                    "step": 16,
                    "display": "number",
                }),
                "aspect_preset": (cls.ASPECT_PRESETS, {
                    "default": "custom",
                }),
                "width_ratio": ("INT", {
                    "default": 2,
                    "min": 1,
                    "max": 999999,
                    "step": 1,
                    "display": "number",
                }),
                "height_ratio": ("INT", {
                    "default": 3,
                    "min": 1,
                    "max": 999999,
                    "step": 1,
                    "display": "number",
                }),
                "multiplier": (cls.MULTIPLIERS, {
                    "default": "32",
                }),
                "rounding_mode": (cls.ROUNDING_MODES, {
                    "default": "Nearest",
                }),
            }
        }

    RETURN_TYPES = ("INT", "INT", "STRING")
    RETURN_NAMES = ("width", "height", "preview")
    FUNCTION = "calculate"
    CATEGORY = "utils"
    OUTPUT_NODE = True

    @classmethod
    def VALIDATE_INPUTS(cls, multiplier="32", rounding_mode="Nearest"):
        if str(multiplier).strip() not in cls.MULTIPLIERS:
            return f"Invalid multiplier '{multiplier}'. Expected one of: {', '.join(cls.MULTIPLIERS)}."
        normalized_mode = str(rounding_mode).strip().capitalize()
        if normalized_mode not in cls.ROUNDING_MODES:
            return f"Invalid rounding_mode '{rounding_mode}'. Expected one of: {', '.join(cls.ROUNDING_MODES)}."
        return True

    @staticmethod
    def _snap_rational(numerator, denominator, multiplier, mode):
        """
        Snaps the exact rational value (numerator / denominator) to a multiple of
        `multiplier` using exact integer arithmetic (no floating-point drift).
        """
        step_den = denominator * multiplier
        if mode == "Floor":
            units = numerator // step_den
        elif mode == "Ceil":
            units = (numerator + step_den - 1) // step_den
        else:  # Nearest (standard half-up rounding)
            units = (2 * numerator + step_den) // (2 * step_den)
        return max(1, units) * multiplier

    def calculate(
        self,
        resolution,
        aspect_preset,
        width_ratio,
        height_ratio,
        multiplier,
        rounding_mode="Nearest",
    ):
        # Parse preset if not custom
        if aspect_preset != "custom" and ":" in str(aspect_preset):
            w_str, h_str = str(aspect_preset).split(":", 1)
            w_ratio = max(1, int(w_str))
            h_ratio = max(1, int(h_str))
        else:
            w_ratio = max(1, int(width_ratio))
            h_ratio = max(1, int(height_ratio))

        mult = int(str(multiplier).strip())
        res = max(1, int(resolution))

        mode = str(rounding_mode).strip().capitalize()
        if mode not in self.ROUNDING_MODES:
            mode = "Nearest"

        # Snap the longest side first, then derive and snap the shorter side
        # from the snapped longest side to stay aligned with the target aspect ratio.
        if w_ratio >= h_ratio:
            width = self._snap_rational(res, 1, mult, mode)
            height = self._snap_rational(width * h_ratio, w_ratio, mult, mode)
        else:
            height = self._snap_rational(res, 1, mult, mode)
            width = self._snap_rational(height * w_ratio, h_ratio, mult, mode)

        # Keep shorter side <= longest side if extreme ratios cause ceil overshoot
        if w_ratio > h_ratio and height > width:
            height = width
        elif h_ratio > w_ratio and width > height:
            width = height

        megapixels = (width * height) / 1_000_000.0
        preview_text = (
            f"Width: {width} px  |  Height: {height} px  |  "
            f"Aspect: {w_ratio}:{h_ratio}  |  Multiplier: {mult}  |  "
            f"Mode: {mode}  |  {megapixels:.2f} MP"
        )

        return {
            "ui": {
                "preview": [preview_text],
                "width": [width],
                "height": [height],
                "aspect": [f"{w_ratio}:{h_ratio}"],
                "multiplier": [mult],
                "rounding_mode": [mode],
            },
            "result": (int(width), int(height), preview_text),
        }


NODE_CLASS_MAPPINGS = {
    "Resolution_Calculator_by_Steve_Lasmin": Resolution_Calculator_by_Steve_Lasmin,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "Resolution_Calculator_by_Steve_Lasmin": "Resolution Calculator by Steve Lasmin",
}
