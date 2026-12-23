"""Draws the logo paths into PNG and ICO files with the Python standard library only (zlib, struct).

The paths use absolute M L H V Q C Z, as README.md requires. Each layer is a path, a colour and a fill rule; the
coverage of a pixel is exact across and sampled at 16 rows down, so an edge is smooth and a pixel fully inside a
shape has exactly the shape's colour.
"""
import re, struct, zlib

ROWS = 16  # samples per pixel, top to bottom


def subpaths(d, scale, dx=0.0, dy=0.0, steps=24):
    """the path as closed polygons in pixels: x' = x * scale + dx; curves become `steps` straight pieces."""
    out, pts, cur = [], [], (0.0, 0.0)
    for c, nums in re.findall(r"([MLHVQCZ])([^MLHVQCZ]*)", d):
        n = [float(v) for v in re.findall(r"-?\d*\.?\d+", nums)]
        if c == "M":
            if pts: out.append(pts)
            cur = (n[0], n[1]); pts = [cur]
        elif c == "L": cur = (n[0], n[1]); pts.append(cur)
        elif c == "H": cur = (n[0], cur[1]); pts.append(cur)
        elif c == "V": cur = (cur[0], n[0]); pts.append(cur)
        elif c == "Q":
            for i in range(1, steps + 1):
                t = i / steps; u = 1 - t
                pts.append((u * u * cur[0] + 2 * u * t * n[0] + t * t * n[2], u * u * cur[1] + 2 * u * t * n[1] + t * t * n[3]))
            cur = (n[2], n[3])
        elif c == "C":
            for i in range(1, steps + 1):
                t = i / steps; u = 1 - t
                pts.append((u ** 3 * cur[0] + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4],
                            u ** 3 * cur[1] + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5]))
            cur = (n[4], n[5])
        elif c == "Z" and pts:
            out.append(pts); cur = pts[0]; pts = []
    if pts: out.append(pts)
    return [[(x * scale + dx, y * scale + dy) for x, y in p] for p in out]


def coverage(polys, size, evenodd):
    """a size by size list of rows, each value the share of the pixel inside the shape (0 to 1)."""
    edges = []
    for p in polys:
        for a, b in zip(p, p[1:] + p[:1]):
            if a[1] == b[1]: continue
            w = 1 if b[1] > a[1] else -1
            (x0, y0), (x1, y1) = (a, b) if a[1] < b[1] else (b, a)
            edges.append((y0, y1, x0, (x1 - x0) / (y1 - y0), w))
    grid = []
    for row in range(size):
        whole = [0] * (size + 1)   # a difference list: pixels a sample row covers from edge to edge
        part = [0.0] * (size + 1)  # the share of the two end pixels a sample row covers
        live = [e for e in edges if e[0] < row + 1 and e[1] > row]
        for j in range(ROWS):
            y = row + (j + 0.5) / ROWS
            xs = sorted((e[2] + (y - e[0]) * e[3], e[4]) for e in live if e[0] <= y < e[1])
            wind = 0
            for k in range(len(xs) - 1):
                wind += xs[k][1]
                if (wind % 2 == 1) if evenodd else wind != 0:
                    span(whole, part, xs[k][0], xs[k + 1][0], size)
        out, run = [], 0
        for i in range(size):
            run += whole[i]
            out.append(min(1.0, (run + part[i]) / ROWS))
        grid.append(out)
    return grid


def span(whole, part, x0, x1, size):
    """one sample row from x0 to x1: whole pixels go to the difference list, the two ends to their shares."""
    x0, x1 = max(0.0, x0), min(float(size), x1)
    if x1 <= x0: return
    a, b = int(x0), int(x1)
    if a == b:
        part[a] += x1 - x0
        return
    part[a] += a + 1 - x0
    if b < size: part[b] += x1 - b
    if b > a + 1:
        whole[a + 1] += 1
        whole[b] -= 1


def draw(size, layers, background=None):
    """layers: (polys, "#RRGGBB", evenodd), painted in order over a clear (or solid) ground; returns RGBA rows."""
    px = [[(0.0, 0.0, 0.0, 0.0)] * size for _ in range(size)]
    if background:
        c = rgb(background)
        px = [[(c[0], c[1], c[2], 1.0)] * size for _ in range(size)]
    for polys, colour, evenodd in layers:
        cov = coverage(polys, size, evenodd)
        c = rgb(colour)
        for y in range(size):
            row, cr = px[y], cov[y]
            for x in range(size):
                a = cr[x]
                if a <= 0: continue
                r0, g0, b0, a0 = row[x]
                ao = a + a0 * (1 - a)
                row[x] = tuple((c[k] * a + v * a0 * (1 - a)) / ao for k, v in enumerate((r0, g0, b0))) + (ao,)
    return [bytes(v for p in row for v in (round(p[0]), round(p[1]), round(p[2]), round(p[3] * 255))) for row in px]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def png(rows):
    size = len(rows)
    raw = b"".join(b"\x00" + r for r in rows)
    chunk = lambda t, data: struct.pack(">I", len(data)) + t + data + struct.pack(">I", zlib.crc32(t + data))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def ico(pngs):
    """an ICO file whose images are PNG files (read by every current browser and by Windows since Vista)."""
    head = struct.pack("<HHH", 0, 1, len(pngs))
    offset, entries, body = 6 + 16 * len(pngs), b"", b""
    for size, data in pngs:
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), offset + len(body))
        body += data
    return head + entries + body
