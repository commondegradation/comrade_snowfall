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

Run the built-in checks before shipping changes:

```bash
npm run check
npm test
```

On first launch, Snowfall creates a starter project in `Documents/ComradeSnowfall`. Use the project name in the explorer to open another folder. Files you edit are read from and saved directly to that project folder.

## Starter features

- Russian and English UI.
- File explorer with native project-folder access, create/open/import, and filesystem saves.
- JavaScript syntax checks and JSON validation; `.mjs` modules can be checked but only `.js` scripts run in the sandboxed renderer frame.
- WebGL 3D modeling with GLB import/export; models are saved in `models/`.
- Vector drawing export to individual SVG files in `drawings/`.
- Freehand sketch canvas and editable diagrams saved as JSON in `diagrams/`.
- Expression calculator with arithmetic, powers, constants, and common functions.
- Electron runtime with context isolation and a restricted preload bridge; no bundler is required.

This is an early desktop IDE focused on JavaScript and JSON, not a drop-in replacement for VS Code: other programming languages do not have compilers or debuggers yet. JavaScript runs in an isolated browser frame and cannot use Node.js modules or a project terminal. Interface preferences, drawings, and the current diagram are kept in the application's browser profile; export files are saved in the project folder. The optional Google Fonts stylesheet requires an internet connection; system font fallbacks are included.
