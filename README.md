# distillLab

A 1.18 million parameter student distilled twice, once from ResNet-50 and once from
ViT-L/16, with the pair shown side by side. Five static pages, no build step, no server.

- `index.html` — both teachers, the student, parameter table, architecture diagrams
- `per-class.html` — accuracy on each of the ten classes
- `divergence.html` — twelve held-out images and the distance between the two distributions
- `generated.html` — what each network draws for a class, labelled per cell
- `looked.html` — Grad-CAM per image, labelled with the answer each model gave

## Deploy to GitHub Pages

Everything is static and uses relative paths, so it works from a repository subpath.

1. Create a repository and copy the contents of this folder into it, so `index.html`
   sits at the root. `.nojekyll` must travel with it.
2. Push to `main`.
3. Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.

The site lands at `https://<user>.github.io/<repo>/`.

If you would rather keep the repository root for something else, put this folder in
`docs/` and pick `/docs` as the folder in step 3.

## Locally

```sh
python3 -m http.server 8792
# open http://127.0.0.1:8792/
```

The pages fetch JSON, so `file://` will not work.

## Data

`data/` holds the two run files (`run_*.json`: parameters, FLOPs, latency) and the two
probe files (`probe_*.json`: per-class accuracy, divergence rows, figure paths). Every
number on the site is read from those four files. `data/figures/` holds the figure
sheets, and `gen/` and `cam/` hold the same sheets cut into labelled cells.

`tools/split_generated.py` and `tools/split_cams.py` regenerate those cells from the
sheets. They need Pillow:

```sh
python3 tools/split_generated.py
python3 tools/split_cams.py
```
