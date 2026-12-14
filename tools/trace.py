"""Raster line art -> SVG path data (filled outlines), via OpenCV contours.

Contours are simplified lightly and smoothed with Catmull-Rom -> cubic Bezier,
so the hand-drawn wobble survives but the pixel stairs do not.
"""
import cv2, numpy as np

def smooth_path(pts, closed=True):
    n = len(pts)
    if n < 3:
        return ""
    d = [f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"]
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n]; p1 = pts[i]; p2 = pts[(i + 1) % n]; p3 = pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d.append(f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}")
    if closed:
        d.append("Z")
    return "".join(d)

def trace(mask, scale=1.0, ox=0, oy=0, eps=0.9, min_area=6, upsample=3):
    """mask: uint8 0/255 ink. Returns list of (path_d, bbox, area) per outer shape (holes included)."""
    big = cv2.resize(mask, None, fx=upsample, fy=upsample, interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), upsample * 0.6)
    _, big = cv2.threshold(big, 127, 255, cv2.THRESH_BINARY)
    cnts, hier = cv2.findContours(big, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    if hier is None:
        return out
    hier = hier[0]
    k = scale / upsample
    def pd(c):
        c = cv2.approxPolyDP(c, eps * upsample, True)[:, 0, :].astype(float)
        pts = [((x) * k + ox, (y) * k + oy) for x, y in c]
        return smooth_path(pts)
    for i, c in enumerate(cnts):
        if hier[i][3] != -1:
            continue
        a = cv2.contourArea(c) / upsample ** 2
        if a < min_area:
            continue
        d = pd(c)
        j = hier[i][2]
        while j != -1:
            if cv2.contourArea(cnts[j]) / upsample ** 2 >= 2:
                d += pd(cnts[j])
            j = hier[j][0]
        x, y, w, h = cv2.boundingRect(c)
        out.append((d, (x * k + ox, y * k + oy, w * k, h * k), a))
    return out
