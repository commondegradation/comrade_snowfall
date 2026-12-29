# comrade_snowfall
New mathematics IDE for devs.

## Comrade Snowfall

Comrade Snowfall is a starter for a creative development environment: an IDE-inspired code editor alongside small workspaces for 3D primitives, sketching, diagrams, and math.

## Run as an Electron app

Install Node.js and npm, then run:

```bash
npm install
npm start
```

On first launch, Snowfall creates a starter project in `Documents/ComradeSnowfall`. Use the project name in the explorer to open another folder. Files you edit are read from and saved directly to that project folder.

## Starter features

- Russian and English UI.
- File explorer with native project-folder access, create/open/import, and filesystem saves.
- JavaScript syntax check and execution in a sandboxed renderer frame.
- WebGL 3D modeling with GLB import/export; models are saved in `models/`.
- Vector drawing export to individual SVG files in `drawings/`.
- Freehand sketch canvas, flow diagram, and expression calculator.
- Electron runtime with context isolation and a restricted preload bridge; no bundler is required.

This is an early Electron starter rather than a full production IDE: JavaScript is the only connected compiler, the 3D scene uses lightweight SVG primitives, and language preferences and sketches are stored in the application's browser profile. The optional Google Fonts stylesheet requires an internet connection; system font fallbacks are included.
