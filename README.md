# Christmas Magic

An interactive Christmas scene built with JavaScript and the Canvas 2D API.
The tree uses a rotating 3D point cloud with perspective projection,
glowing ornaments, snowfall, a golden star, gifts and a flying sleigh.

## Run locally

Requires Python 3. No external packages or API keys are needed.

```bash
python server.py
```

Open http://localhost:8000 in your browser. Stop the server with Ctrl+C.

## Controls

- Drag to rotate the tree.
- Scroll or pinch to zoom.
- Pause or resume the animation.
- Toggle snowfall, reset the scene or enter fullscreen (where supported).

## Structure

```text
christmas-magic/
├── docs/
│   ├── index.html
│   ├── styles.css
│   └── animation.js
├── server.py
├── .gitignore
└── README.md
```

The browser renders the scene locally. Python serves the static files;
no image stream or WebSocket connection is needed.

## Hosting

The contents of `docs/` can be served by any static web host.
For GitHub Pages, select the `main` branch and the `/docs` folder as the
publishing source if Pages is enabled for your repository.

For a temporary VS Code preview, forward local port 8000 using HTTP.
Keep the server running for the duration of the preview. Only make the
tunnel public when you intend to share it, and close it afterwards.
