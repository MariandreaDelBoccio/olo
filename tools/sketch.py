"""Colour illustration -> pencil 'line' version for the line-to-colour reveal."""
import cv2, numpy as np
from PIL import Image

def sketch(src, crop, out, dark=95, width=900):
    im = cv2.cvtColor(np.array(Image.open(src).convert('RGB')), cv2.COLOR_RGB2BGR)
    y0, y1, x0, x1 = crop
    im = im[y0:y1, x0:x1]
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    ink = cv2.GaussianBlur((g < dark).astype(np.float32), (0, 0), 0.6)
    lab = cv2.cvtColor(cv2.bilateralFilter(im, 9, 40, 9), cv2.COLOR_BGR2LAB)
    e = np.zeros(g.shape, np.float32)
    for ch in range(3):
        c = lab[..., ch].astype(np.float32)
        e = np.maximum(e, np.hypot(cv2.Sobel(c, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(c, cv2.CV_32F, 0, 1, ksize=3)))
    e = cv2.GaussianBlur(np.clip((e - 30) / 90, 0, 1), (0, 0), 0.7) * 0.55
    v = 246 * (1 - np.maximum(ink * 0.92, e)) + np.random.default_rng(3).normal(0, 2.5, g.shape)
    rgb = cv2.cvtColor(np.clip(v, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2RGB)
    h = im.shape[0] * width // im.shape[1]
    Image.fromarray(rgb).resize((width, h), Image.LANCZOS).save(out + '-line.webp', quality=82)
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)).resize((width, h), Image.LANCZOS).save(out + '-color.webp', quality=84)

if __name__ == '__main__':
    sketch('photos-src/5.png', (0, 1440, 0, 1299), 'public/img/pets')
    sketch('photos-src/9.png', (220, 1625, 0, 1303), 'public/img/family', dark=45)
