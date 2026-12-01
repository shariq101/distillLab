"""Cut the Grad-CAM sheet into one file per row and column.

    python tools/split_cams.py

probe.py draws it as 3 columns x 6 rows on a 12 px margin:
input, teacher, student. The page labels each cell with the true class and
what that model answered, which needs them addressable one by one.
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parents[1]
FIGS = HERE / "data" / "figures"
OUT = FIGS / "cam"
CELL = 128
MARGIN = 12
COLS = ("input", "teacher", "student")
ROWS = 6


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for key in ("medium", "big"):
        sheet_path = FIGS / f"cam_{key}.png"
        if not sheet_path.exists():
            print(f"skip {key}: no {sheet_path.name}")
            continue
        sheet = Image.open(sheet_path).convert("RGB")
        expect = (MARGIN * 2 + CELL * len(COLS), MARGIN * 2 + CELL * ROWS)
        if sheet.size != expect:
            raise SystemExit(f"{sheet_path.name} is {sheet.size}, expected {expect}")

        for row in range(ROWS):
            for col, who in enumerate(COLS):
                box = (MARGIN + col * CELL, MARGIN + row * CELL,
                       MARGIN + (col + 1) * CELL, MARGIN + (row + 1) * CELL)
                sheet.crop(box).save(OUT / f"{key}_{row + 1}_{who}.png")
                total += 1
        print(f"{key}: {ROWS * len(COLS)} cells from {sheet_path.name} {sheet.size}")

    print(f"wrote {total} files to {OUT.relative_to(HERE)}")


if __name__ == "__main__":
    main()
