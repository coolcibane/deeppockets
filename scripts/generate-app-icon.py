#!/usr/bin/env python3
"""
Draws the app icon from design-system values, so the mark is reproducible and
so no colour in it was invented.

The mark is the §7.14 identity glyph `piggy-bank` — Lucide outline, the exact
path data from `lucide-react-native` — in `paper` on a `violet` ground. That
pairing is the system's own: §7.13's centre action is "a violet filled disc
with a paper plus glyph", and §7.3's primary button is a violet fill with a
paper label.

Outputs, all 1024 square:
  assets/images/icon.png                     violet ground, paper glyph
  assets/images/android-icon-foreground.png  paper glyph, transparent ground
  assets/images/android-icon-monochrome.png  white glyph, transparent ground

The Android foreground is transparent because `app.config.ts` supplies the
ground as `adaptiveIcon.backgroundColor`, and its glyph is held well inside the
safe zone so a circular mask cannot clip it.

Run: python3 scripts/generate-app-icon.py
"""

import math
import re
from PIL import Image, ImageDraw

# docs/DESIGN_SYSTEM.md §2.3 `violet` and §2.2 `paper`.
VIOLET = (0x6B, 0x2C, 0xA8, 255)
PAPER = (0xFB, 0xF8, 0xF2, 255)
WHITE = (0xFF, 0xFF, 0xFF, 255)

SIZE = 1024
SS = 4  # supersample factor, for antialiasing

# lucide-react-native v1.44.0, icons/piggy-bank.mjs — copied verbatim.
PIGGY_BANK = [
    "M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z",
    "M16 10h.01",
    "M2 8v1a2 2 0 0 0 2 2h1",
]
VIEW_BOX = 24.0
STROKE = 2.0  # Lucide's own stroke-width on a 24 box

TOKEN = re.compile(r"[MmLlHhVvAaZz]|-?\d*\.?\d+(?:e[-+]?\d+)?")


def flatten(path):
    """SVG path -> list of polylines, in viewBox units. Only the commands
    Lucide's own path data uses; anything else is a bug, not a fallback."""
    tokens = TOKEN.findall(path)
    i = 0
    x = y = 0.0
    start = (0.0, 0.0)
    lines, current = [], []
    command = None

    def number():
        nonlocal i
        value = float(tokens[i])
        i += 1
        return value

    while i < len(tokens):
        if re.match(r"[A-Za-z]", tokens[i]):
            command = tokens[i]
            i += 1
        relative = command.islower()
        upper = command.upper()

        if upper == "M":
            dx, dy = number(), number()
            x, y = (x + dx, y + dy) if relative else (dx, dy)
            if len(current) > 1:
                lines.append(current)
            current = [(x, y)]
            start = (x, y)
            command = "l" if relative else "L"
        elif upper == "L":
            dx, dy = number(), number()
            x, y = (x + dx, y + dy) if relative else (dx, dy)
            current.append((x, y))
        elif upper == "H":
            dx = number()
            x = x + dx if relative else dx
            current.append((x, y))
        elif upper == "V":
            dy = number()
            y = y + dy if relative else dy
            current.append((x, y))
        elif upper == "A":
            rx, ry, rot, large, sweep = number(), number(), number(), number(), number()
            dx, dy = number(), number()
            ex, ey = (x + dx, y + dy) if relative else (dx, dy)
            current.extend(arc(x, y, rx, ry, rot, large, sweep, ex, ey))
            x, y = ex, ey
        elif upper == "Z":
            current.append(start)
            x, y = start
        else:
            raise ValueError(f"unhandled path command {command!r}")

    if len(current) > 1:
        lines.append(current)
    elif len(current) == 1:
        lines.append(current)  # a lone move + tiny line is Lucide's dot idiom
    return lines


def arc(x1, y1, rx, ry, rotation, large, sweep, x2, y2):
    """SVG elliptical arc -> sampled points (W3C implementation notes F.6)."""
    if rx == 0 or ry == 0 or (x1 == x2 and y1 == y2):
        return [(x2, y2)]

    phi = math.radians(rotation)
    cos_phi, sin_phi = math.cos(phi), math.sin(phi)
    dx2, dy2 = (x1 - x2) / 2.0, (y1 - y2) / 2.0
    x1p = cos_phi * dx2 + sin_phi * dy2
    y1p = -sin_phi * dx2 + cos_phi * dy2

    rx, ry = abs(rx), abs(ry)
    lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
    if lam > 1:
        scale = math.sqrt(lam)
        rx, ry = rx * scale, ry * scale

    num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
    den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
    factor = math.sqrt(max(0.0, num / den))
    if large == sweep:
        factor = -factor
    cxp, cyp = factor * rx * y1p / ry, -factor * ry * x1p / rx
    cx = cos_phi * cxp - sin_phi * cyp + (x1 + x2) / 2.0
    cy = sin_phi * cxp + cos_phi * cyp + (y1 + y2) / 2.0

    def angle(ux, uy, vx, vy):
        dot = ux * vx + uy * vy
        mod = math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy))
        value = math.acos(max(-1.0, min(1.0, dot / mod)))
        return -value if ux * vy - uy * vx < 0 else value

    theta = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
    delta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
    if not sweep and delta > 0:
        delta -= 2 * math.pi
    elif sweep and delta < 0:
        delta += 2 * math.pi

    steps = max(4, int(abs(delta) / (math.pi / 32)))
    points = []
    for step in range(1, steps + 1):
        t = theta + delta * step / steps
        px = cos_phi * rx * math.cos(t) - sin_phi * ry * math.sin(t) + cx
        py = sin_phi * rx * math.cos(t) + cos_phi * ry * math.sin(t) + cy
        points.append((px, py))
    return points


def stroke(draw, polylines, width, colour):
    """Round caps and round joins, as §4.3 requires of every Lucide glyph:
    a quad per segment, a disc at every vertex."""
    radius = width / 2.0
    for line in polylines:
        for (x1, y1), (x2, y2) in zip(line, line[1:]):
            dx, dy = x2 - x1, y2 - y1
            length = math.hypot(dx, dy)
            if length > 1e-9:
                nx, ny = -dy / length * radius, dx / length * radius
                draw.polygon(
                    [(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)],
                    fill=colour,
                )
        for px, py in line:
            draw.ellipse([px - radius, py - radius, px + radius, py + radius], fill=colour)


def ink_bounds(polylines):
    """The glyph's drawn extent, stroke included.

    Not the viewBox: Lucide draws `piggy-bank` inside roughly x 2..22, y 3..20
    of its 24 box, so centring on the box would hang the pig low and to the
    right. An app icon is the one place that is obvious."""
    xs = [x for line in polylines for x, _ in line]
    ys = [y for line in polylines for _, y in line]
    radius = STROKE / 2.0
    return min(xs) - radius, min(ys) - radius, max(xs) + radius, max(ys) + radius


def render(background, glyph_colour, glyph_fraction, path):
    """One icon. `glyph_fraction` is the share of the square the glyph's own
    ink occupies along its longer side."""
    canvas = Image.new("RGBA", (SIZE * SS, SIZE * SS), background)
    draw = ImageDraw.Draw(canvas)
    edge = SIZE * SS

    glyph = [flatten(definition) for definition in PIGGY_BANK]
    left, top, right, bottom = ink_bounds([line for lines in glyph for line in lines])
    scale = edge * glyph_fraction / max(right - left, bottom - top)
    dx = (edge - (right - left) * scale) / 2.0 - left * scale
    dy = (edge - (bottom - top) * scale) / 2.0 - top * scale

    for lines in glyph:
        stroke(
            draw,
            [[(dx + px * scale, dy + py * scale) for px, py in line] for line in lines],
            STROKE * scale,
            glyph_colour,
        )

    canvas.resize((SIZE, SIZE), Image.LANCZOS).save(path)
    print("wrote", path)


render(VIOLET, PAPER, 0.52, "assets/images/icon.png")
# Held at 0.42 rather than the safe zone's 0.66: Android masks the foreground
# to a circle, a squircle or a rounded square depending on the launcher, and
# the glyph has to survive the smallest of them.
render((0, 0, 0, 0), PAPER, 0.42, "assets/images/android-icon-foreground.png")
render((0, 0, 0, 0), WHITE, 0.42, "assets/images/android-icon-monochrome.png")
