# comrade_snowfall
New mathematics IDE for devs.

## Comrade Snowfall

Описание возможностей, целевой аудитории, первого запуска и подробное
руководство находятся в [ABOUT.md](./ABOUT.md).

Comrade Snowfall is a starter for a creative development environment: an IDE-inspired code editor alongside small workspaces for 3D primitives, sketching, diagrams, and math.

## Screenshots

**Main workspace**

![Comrade Snowfall main workspace](docs/screenshots/main-workspace.png)

**Themes**

![Comrade Snowfall theme settings](docs/screenshots/themes.png)

## Download

Download a packaged desktop build from the [GitHub Releases](https://github.com/commondegradation/comrade_snowfall/releases) page. Release builds are provided for Linux, Windows, Intel Macs, and Apple Silicon Macs. macOS builds are not signed or notarized, so Gatekeeper may require you to approve the app before the first launch.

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
- CodeMirror editor with syntax highlighting, line numbers, code completion, bracket matching, undo/redo, and JavaScript, TypeScript, Python, C/C++, JSON, HTML, CSS, and Markdown modes.
- JavaScript/JSON syntax checks, TypeScript type checks, Python syntax checks, and C/C++ compiler checks. JavaScript, TypeScript, Python, C, and C++ source files can run from the project.
- Integrated project terminal with command history, output streaming, stop controls, and project-bounded `cd` navigation.
- Local AI agent powered by a user-selected GGUF model, with streamed replies, bounded project file search/reading, and context for diagrams, ESKD drawings, sketches, and the current 3D scene. File and workspace edits are staged for explicit approval; the agent has no shell or code-execution tool.
- Node.js debugger with source breakpoints, continue/step controls, paused-line navigation, and local-variable inspection.
- WebGL 3D modeling with GLB import/export; models are saved in `models/`.
- Vector drawing export to individual SVG files in `drawings/`.
- ESKD-inspired drafting workspace with A0–A4 sheets, title-block fields, layers, snap/orthogonal drawing, editable lines, polylines, rectangles, circles, arcs, dimensions and text, plus SVG and DXF export. This is a practical drafting starter, not a certified GOST-compliant CAD system; verify generated drawings against the current standards before formal use.
- Freehand sketch canvas and editable diagrams saved as JSON in `diagrams/`.
- Expression calculator with arithmetic, powers, constants, and common functions.
- Electron runtime with context isolation and a restricted preload bridge; esbuild creates the renderer bundle locally as part of `npm start`.

TypeScript execution uses the bundled TypeScript runtime. Python execution requires Python on `PATH`; C and C++ need `gcc`/`g++` or `clang`/`clang++`. The integrated terminal runs one shell command at a time (interactive TTY applications are not supported yet). The debugger currently supports Node.js JavaScript and `.mjs` files; browser debugging and debugger support for Python/C/C++ are not included. Native project code runs with the current user's operating-system permissions, so run only code and terminal commands you trust. Interface preferences, drawings, and the current diagram are kept in the application's browser profile; export files are saved in the project folder. GGUF inference runs locally and model performance depends on the selected model and available system memory/hardware. JetBrains Mono is used when installed locally, with system monospace fallbacks; Georgia is used for headings. No font download is required.
