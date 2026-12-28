#!/usr/bin/env python3
"""Makes the website's pictures from tools/shots.js's output: python3 tools/shots-webp.py <out> writes shots/<language>/*.webp (needs Pillow)."""
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
for f in sorted(Path(sys.argv[1]).glob('*/*.png')):
    to = root / 'shots' / f.parent.name
    to.mkdir(parents=True, exist_ok=True)
    Image.open(f).convert('RGB').save(to / (f.stem + '.webp'), quality=78, method=5)
