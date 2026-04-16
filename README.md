# 🗺️ ShortPath - OpenStreetMap Route Finder

A powerful Chrome extension that provides **free, open-source routing** using OpenStreetMap data. **No backend server required!**

## ✨ Features

- 🆓 **100% Free** - Uses public OpenStreetMap routing servers
- 🔒 **No Backend Required** - Works completely standalone
- 🎨 **Beautiful Dark UI** - Premium CartoDB Dark Matter map tiles
- ⚡ **Fast Routing** - Parallel fetch for car, bike, and walking
- 🛣️ **Multi-Modal Routing** - Driving, walking, and cycling support
- 🎯 **Accurate Times** - Optimized speed calculations for each mode
- 📍 **Live Navigation** - GPS-based turn-by-turn directions
- 💾 **Zero Configuration** - Just install and use!

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Chrome Extension                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
│  │ SearchBar│  │ MapView  │  │  RouteList/Panel     │  │
│  └────┬─────┘  └────┬─────┘  └──────────┬───────────┘  │
│       │              │                    │              │
│  ┌────▼──────────────▼────────────────────▼──────────┐  │
│  │          Frontend Logic (React + TypeScript)       │  │
│  │  • API calls  • Graph Building  • Dijkstra         │  │
│  └──────────────────────┬─────────────────────────────┘  │
│                         │                                 │
└─────────────────────────┼─────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                    Backend Proxy                         │
│  ┌──────────────────────────────────────────────────┐   │
│  │  • Request Validation  • Rate Limiting           │   │
│  │  • Response Caching (LRU)  • Error Handling      │   │
│  └──────────────────────┬───────────────────────────┘   │
│                         │                                │
└─────────────────────────┼────────────────────────────────┘
                          │
          ┌───────────────┴───────────────┐
          ▼                               ▼
┌─────────────────────┐       ┌─────────────────────┐
│  OpenRouteService   │       │   OSRM Demo Server  │
│  (Free API Key)     │       │   (No Key Needed)   │
└─────────────────────┘       └─────────────────────┘
```

## 🚀 Quick Start (Extension Only)

### Prerequisites

- **Node.js** v16+ installed
- **Chrome** or Chromium-based browser
- **(Optional)** Free OpenRouteService API key from [openrouteservice.org](https://openrouteservice.org/)

### 1️⃣ Setup Chrome Extension

```bash
# Navigate to extension directory
cd extension

# Install dependencies
npm install

# Build the extension
npm run build

# For development with auto-rebuild
npm run dev
```

### 2️⃣ Load Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `extension/dist` folder
5. The ShortPath icon will appear in your extensions toolbar

### 3️⃣ Use the Extension

1. Click the ShortPath extension icon
2. Enter origin and destination addresses
3. View calculated routes on the map
4. Select your preferred route from the list

## 🧩 Ecommerce Distance Plugin (No Google Maps API)

Use the embeddable widget at `frontend/merchant-distance-widget.js` to show customer-to-merchant distance in km and open free OpenStreetMap directions.

Example usage on a website:

```html
<div id="merchant-distance"></div>
<script src="/merchant-distance-widget.js"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'merchant-distance',
    merchantLat: 27.7172,
    merchantLng: 85.3240,
    title: 'Distance from your location',
    buttonText: 'Open Route',
    profile: 'fossgis_osrm_car'
  });
</script>
```

Suggested style (optional):

```css
.mdw-card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; max-width: 320px; }
.mdw-title { font-size: 14px; font-weight: 700; margin-bottom: 4px; }
.mdw-status { font-size: 13px; color: #334155; margin-bottom: 10px; }
.mdw-btn { border: 0; border-radius: 8px; padding: 8px 12px; background: #0f766e; color: #fff; cursor: pointer; }
.mdw-btn[disabled] { opacity: 0.6; cursor: not-allowed; }
```

## 📁 Project Structure

```
shortpath/
├── backend/                    # Node.js proxy server
│   ├── api/
│   │   └── routes.js          # Route calculation endpoints
│   ├── utils/
│   │   ├── cache.js           # LRU caching implementation
│   │   └── rateLimit.js       # Rate limiting middleware
│   ├── .env.example           # Environment variables template
│   ├── server.js              # Express server entry point
│   └── package.json
│
├── extension/                  # Chrome extension
│   ├── public/                 # Static assets
│   │   ├── icons/             # Extension icons
│   │   ├── manifest.json      # Chrome extension manifest
│   │   └── sidepanel.html     # Side panel HTML
│   ├── src/
│   │   ├── background/        # Service worker
│   │   ├── components/        # React components
│   │   │   ├── MapView.tsx    # Leaflet map component
│   │   │   ├── RouteList.tsx  # Route list display
│   │   │   ├── RoutePanel.tsx # Route details panel
│   │   │   └── SearchBar.tsx  # Location search input
│   │   ├── sidepanel/         # Side panel React app
│   │   ├── types/             # TypeScript type definitions
│   │   └── utils/             # Utility functions
│   │       ├── api.ts         # API communication
│   │       ├── dijkstra.ts    # Dijkstra's algorithm
│   │       ├── graphBuilder.ts# Road graph construction
│   │       ├── osmFetcher.ts  # Overpass API fetcher
│   │       └── polylineDecoder.ts
│   ├── package.json
│   ├── vite.config.ts         # Vite build configuration
│   └── tsconfig.json
│
└── README.md
```

## 🔧 Configuration

### Backend Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# Server Configuration
PORT=3001
ALLOWED_ORIGIN=https://your-site.example

# OpenRouteService API Key (Get free at https://openrouteservice.org/)
ORS_API_KEY=your_ors_api_key_here
```

**Note:** The backend works without an ORS API key by falling back to the public OSRM demo server.

### Extension Settings

The extension can be configured through the UI:

- **ORS API Key**: Your OpenRouteService API key (optional)
- **Direct Routing**: Extension uses public OSM/OSRM endpoints by default
- **Include OSM Roads**: Enable custom OSM road network fetching
- **Travel Mode**: Driving, walking, or cycling
- **Weight Mode**: Optimize by distance or duration

## 🛠️ Development

### Available Scripts

#### Backend

```bash
npm run dev      # Start with auto-reload (nodemon)
npm start        # Start production server
```

#### Extension

```bash
npm run dev      # Watch mode for development
npm run build    # Production build
npm run test     # Run tests
npm run lint     # Run ESLint
```

### Tech Stack

**Backend:**
- Node.js + Express
- CORS & Helmet (security)
- Express Rate Limiter
- LRU Cache for response caching
- node-fetch for HTTP requests

**Extension:**
- React 18 + TypeScript
- Leaflet (open-source maps)
- Vite (build tool)
- TailwindCSS (styling)
- Custom Dijkstra implementation with MinHeap

## 🎯 Key Features Explained

### 🧠 Optimized Dijkstra's Algorithm

- **Binary Min-Heap Priority Queue**: O((V + E) log V) time complexity
- **Early Exit**: Stops when destination is reached
- **Stale Entry Handling**: Skips outdated priority queue entries
- **Path Reconstruction**: Efficient backtracking from destination to source

### 🗺️ Graph Building

- **Multi-Source Integration**: Merges Google Maps polylines and OSM data
- **One-Way Support**: Respects OSM one-way street restrictions
- **Node Snapping**: ~1.1m precision coordinate matching
- **Duplicate Prevention**: Avoids redundant edges

### 💾 Smart Caching

- **LRU Cache**: Automatically evicts least recently used entries
- **500 Entry Limit**: Prevents memory bloat
- **1-Hour TTL**: Balances freshness and performance
- **Deterministic Keys**: MD5 hash of sorted request parameters

### 🔒 Security Features

- **CORS Protection**: Configurable allowed origins
- **Rate Limiting**: 60 requests per minute per IP
- **Request Validation**: Coordinate format and range checking
- **Request Size Limit**: 1MB body size limit
- **Helmet Headers**: Comprehensive HTTP security headers

## 🌐 API Endpoints

### POST `/api/routes`

Calculate routes between origin and destination.

**Request Body:**
```json
{
  "origin": { "lat": 40.7128, "lng": -74.0060 },
  "destination": { "lat": 34.0522, "lng": -118.2437 },
  "travelMode": "driving-car",
  "routingPreference": "fastest"
}
```

**Response:**
```json
{
  "routes": [
    {
      "id": "ors-route-0",
      "label": "ORS Route",
      "metrics": {
        "distanceMeters": 4489000,
        "durationSeconds": 145800,
        "hasTolls": false,
        "hasHighways": true
      },
      "polyline": {
        "encodedPolyline": "",
        "decodedPoints": [
          { "lat": 40.7128, "lng": -74.0060 },
          { "lat": 40.7130, "lng": -74.0055 }
        ]
      },
      "source": "osm",
      "color": "#3b82f6"
    }
  ]
}
```

### GET `/health`

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "time": "2026-04-06T12:00:00.000Z"
}
```

## 🚀 Performance Optimizations

### Backend Optimizations
- ✅ LRU cache prevents redundant API calls
- ✅ Request timeouts (10s) prevent hanging requests
- ✅ Rate limiting protects against abuse
- ✅ Request body size limits prevent memory attacks

### Extension Optimizations
- ✅ Incremental map rendering (only updates changed routes)
- ✅ Efficient polyline decoding algorithm
- ✅ Graph optimization (removes duplicates and self-loops)
- ✅ Squared Euclidean distance for fast nearest-neighbor search

### Algorithm Optimizations
- ✅ Binary min-heap for O(log n) priority queue operations
- ✅ Early exit when destination reached
- ✅ Stale entry skipping in Dijkstra's algorithm
- ✅ Proportional duration distribution across polyline segments

## 🐛 Troubleshooting

### Backend Issues

**Problem:** `CORS error`
- **Solution:** Add your extension URL to `ALLOWED_ORIGIN` in `.env`

**Problem:** `ORS API Error`
- **Solution:** Verify your API key at openrouteservice.org
- **Fallback:** Backend automatically uses OSRM demo server

**Problem:** `Request timeout`
- **Solution:** Check your internet connection
- **Note:** OSRM demo server may be slow during peak hours

### Extension Issues

**Problem:** Map not loading
- **Solution:** Check browser console for errors
- **Verify:** CartoDB tile URL is accessible

**Problem:** Routes not displaying
- **Solution:** Ensure backend is running on correct port
- **Check:** Network tab for API call errors

**Problem:** Extension not appearing
- **Solution:** Reload extension at `chrome://extensions/`
- **Verify:** `npm run build` completed successfully

## 📊 Performance Benchmarks

| Operation | Performance | Notes |
|-----------|-------------|-------|
| Dijkstra (1000 nodes) | ~5ms | Binary min-heap |
| Dijkstra (10000 nodes) | ~50ms | Scales logarithmically |
| Graph build (OSM) | 200-800ms | Depends on area size |
| API request (cached) | <10ms | LRU cache hit |
| API request (fresh) | 500-2000ms | Depends on ORS/OSRM |

## 🔮 Future Enhancements

- [ ] Spatial indexing (R-tree) for O(log n) nearest-neighbor search
- [ ] Offline map support with IndexedDB
- [ ] Real-time traffic integration
- [ ] Multi-stop waypoint optimization
- [ ] Custom map styles and themes
- [ ] Export routes to GPX/KML
- [ ] Voice navigation support
- [ ] Mobile app (React Native)

## 📝 License

This project is open-source and available for educational and personal use.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

## 📧 Support

For questions or issues:
- Open a GitHub issue
- Check the troubleshooting section above
- Review the code documentation

---

**Built with ❤️ using OpenStreetMap and open-source technologies**

🌍 **Free. Private. Open.** 🌍


