# comrade_snowfall
New mathematics IDE for devs.

## Comrade Snowfall

Comrade Snowfall is a starter for a creative development environment: an IDE-inspired code editor alongside small workspaces for 3D primitives, sketching, diagrams, and math.

## Run locally

Open `index.html` in a recent browser, or serve the project directory:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Starter features

- Russian and English UI.
- File explorer with create/open/import and browser-local persistence.
- JavaScript syntax check and execution in a sandboxed browser frame.
- Lightweight SVG primitive scene, freehand sketch canvas, flow diagram, and expression calculator.
- No build step or external runtime dependencies.

This is a front-end starter, not a native IDE: files and sketches are saved in the current browser profile. A production compiler, project filesystem, advanced 3D engine, and richer editors can be connected as the project grows. The optional Google Fonts stylesheet requires an internet connection; system font fallbacks are included.
