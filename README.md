# ShortPath

ShortPath is a Chrome extension for finding routes with OpenStreetMap data. The current app is extension-first and works without a backend. The repo also contains an optional proxy starter and a separate merchant distance widget.

## What is included

- Chrome extension side panel for searching origin and destination
- Map popup actions for setting Start and End from the map
- Current location support through browser geolocation
- Route rendering on Leaflet
- Optional merchant distance widget in `frontend/`
- Optional backend proxy starter in `backend/`

## Recommended setup

### 1. Install the extension dependencies

```bash
cd extension
npm install
```

### 2. Build the extension

```bash
npm run build
```

This creates the loadable bundle in `extension/dist`.

### 3. Load it in Chrome

1. Open `chrome://extensions/`
2. Enable Developer mode
3. Click Load unpacked
4. Select `extension/dist`
5. Open the ShortPath side panel from the extension icon

### 4. Start development mode

```bash
npm run dev
```

This rebuilds the extension when source files change.

## How to use the extension

1. Open the side panel.
2. Type an origin and destination.
3. Or click on the map and use Start or End from the popup.
4. Use My Current Location if you want the browser to fill the origin from GPS.
5. Pick the route shown in the panel.

## Repo layout

```text
shortpath/
├── backend/        Optional proxy starter
├── extension/      Main Chrome extension app
├── frontend/       Merchant distance widget
└── README.md
```

### Extension

- `src/sidepanel/SidePanel.tsx` main side panel app
- `src/components/MapView.tsx` Leaflet map and popup actions
- `src/components/SearchBar.tsx` search input UI
- `src/components/RouteList.tsx` route list UI
- `src/types/index.ts` shared TypeScript types

### Widget

The widget in `frontend/merchant-distance-widget.js` can be embedded on a website to show distance to a merchant location and open a route in a free map flow.

## Optional proxy starter

`backend/server.js` is a starter proxy, but it is not packaged as a full standalone app yet. If you want to use it, add a backend `package.json` and install its runtime dependencies first.

Suggested backend work:

1. Add a `backend/package.json`
2. Add install scripts for `express`, `cors`, `helmet`, and `dotenv`
3. Add a `.env.example`
4. Add a start script for local development
5. Decide whether the proxy is required or stays optional

## What to add next

If you want this project to look and feel more complete, add these in order:

1. Screenshots of the side panel and the map popup workflow.
2. A short demo GIF or video in the README.
3. A clear feature list that matches what is actually implemented.
4. A privacy note explaining which browser permissions are used and why.
5. A troubleshooting section for geolocation, extension loading, and routing failures.
6. A real backend package setup if the proxy is meant to stay in the product.
7. Automated tests for the side panel and route parsing.
8. A release checklist for building, loading, and verifying the extension.

## Good README structure for this repo

If you want the README to stay strong long term, keep this order:

1. What ShortPath is
2. What is included in the repo
3. How to install the extension
4. How to use it
5. Optional widget setup
6. Optional proxy setup
7. Troubleshooting
8. Future improvements

## Troubleshooting

- If the extension is blank, rebuild `extension/dist` and reload the unpacked extension in Chrome.
- If geolocation does not work, check browser permission prompts and the extension's `geolocation` permission.
- If routes do not show, verify the map page has access to the OpenStreetMap routing hosts listed in `manifest.json`.

## Future improvements

- Add a real backend package if the proxy should be supported.
- Add screenshots and a demo section.
- Add tests for the routing and side panel logic.
- Add a changelog for future releases.
- Add a privacy policy if you plan to publish the extension publicly.

## License

Open-source for personal and educational use.

## Contributing

Contributions are welcome. If you add a feature, update the README so the setup and usage instructions stay accurate.
