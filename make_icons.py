from PIL import Image, ImageDraw
import os

def make_icon(size, maskable=False):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # deep navy vertical gradient
    for y in range(S):
        t = y / (S - 1)
        r = int(7 + 14 * t)
        g = int(13 + 30 * t)
        b = int(40 + 78 * t)
        d.line([(0, y), (S, y)], fill=(r, g, b, 255))

    # spectrum bars
    heights = [0.10, 0.17, 0.13, 0.27, 0.19, 0.52, 0.31, 0.21, 0.13, 0.08]
    n = len(heights)
    bw = S * 0.045
    gap = S * 0.028
    total_w = n * bw + (n - 1) * gap
    x0 = (S - total_w) / 2
    base = S * (0.78 if not maskable else 0.755)
    peak_i = 5
    for i, h in enumerate(heights):
        x1 = x0 + i * (bw + gap)
        hh = h * S
        col = (255, 176, 32, 255) if i == peak_i else (123, 212, 255, 240)
        d.rounded_rectangle([x1, base - hh, x1 + bw, base], radius=bw / 2, fill=col)

    # baseline
    d.line(
        [(x0 - S * 0.02, base + S * 0.02), (x0 + total_w + S * 0.02, base + S * 0.02)],
        fill=(150, 170, 215, 130),
        width=max(2, int(S * 0.008)),
    )

    # peak marker dot above the amber bar
    px = x0 + peak_i * (bw + gap) + bw / 2
    py = base - heights[peak_i] * S
    rr = S * 0.024
    d.ellipse([px - rr, py - rr - S * 0.055, px + rr, py + rr - S * 0.055], fill=(255, 207, 122, 255))

    img = img.resize((size, size), Image.LANCZOS)

    if not maskable:
        mask = Image.new("L", (S, S), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
        mask = mask.resize((size, size), Image.LANCZOS)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(img, (0, 0), mask)
        return out
    return img

if __name__ == "__main__":
    base = os.path.dirname(os.path.abspath(__file__))
    icons = os.path.join(base, "icons")
    os.makedirs(icons, exist_ok=True)
    make_icon(192).save(os.path.join(icons, "icon-192.png"))
    make_icon(512).save(os.path.join(icons, "icon-512.png"))
    make_icon(512, maskable=True).save(os.path.join(icons, "icon-maskable-512.png"))
    make_icon(180).save(os.path.join(icons, "apple-touch-icon.png"))
    make_icon(32).save(os.path.join(base, "favicon.png"))
    print("icons written")
