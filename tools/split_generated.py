"""Cut the generated-image sheet into one file per class and model.

    python tools/split_generated.py

The sheet is drawn by probe.py as a 2 x 3 grid on a 12 px paper margin:
teacher on the left, student on the right, one class per row. Labelling the
sheet in HTML means it has to be addressable per cell, so this writes each
224 px cell out separately. Nothing is rescaled or touched up.
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parents[1]
FIGS = HERE / "data" / "figures"
OUT = FIGS / "gen"
CELL = 224
MARGIN = 12

RUNS = {
    "medium": ["airplane", "frog", "truck"],
    "big": ["airplane", "frog", "truck"],
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    written = []
    for key, classes in RUNS.items():
        sheet_path = FIGS / f"generated_{key}.png"
        if not sheet_path.exists():
            print(f"skip {key}: no {sheet_path.name}")
            continue
        sheet = Image.open(sheet_path).convert("RGB")
        expect = (MARGIN * 2 + CELL * 2, MARGIN * 2 + CELL * len(classes))
        if sheet.size != expect:
            raise SystemExit(f"{sheet_path.name} is {sheet.size}, expected {expect}")

        for row, cls in enumerate(classes):
            for col, who in enumerate(("teacher", "student")):
                box = (MARGIN + col * CELL, MARGIN + row * CELL,
                       MARGIN + (col + 1) * CELL, MARGIN + (row + 1) * CELL)
                cell = sheet.crop(box)
                dst = OUT / f"{key}_{cls}_{who}.png"
                cell.save(dst)
                written.append(dst)
        print(f"{key}: {len(classes) * 2} cells from {sheet_path.name} {sheet.size}")

    print(f"wrote {len(written)} files to {OUT.relative_to(HERE)}")


if __name__ == "__main__":
    main()
