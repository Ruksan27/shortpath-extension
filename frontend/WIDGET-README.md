# 🛒 eCommerce Distance Widget - Complete Guide

## Overview

This widget allows your multi-vendor eCommerce site to:
- ✅ **Auto-detect customer location** via browser GPS
- ✅ **Show distance** from customer to vendor
- ✅ **Display route on embedded map** (calls backend API)
- ✅ **Fallback to OpenStreetMap** if backend is not running
- ✅ **No manual coordinate entry** needed

---

## 🚀 Quick Start

### 1. Add Widget to Your Product Page

```html
<!-- Step 1: Add container where you want the widget -->
<div id="vendor-distance"></div>

<!-- Step 2: Include the widget script -->
<script src="/merchant-distance-widget.js"></script>

<!-- Step 3: Initialize with vendor coordinates from database -->
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: 27.7172,  // From your database
    merchantLng: 85.3240,  // From your database
    title: '📍 Distance from you',
    buttonText: 'Show Route on Map',
    backendUrl: 'http://localhost:3001/api/routes',
    showMap: true
  });
</script>
```

### 2. Start Backend (Optional but Recommended)

```bash
cd backend
npm install
npm run dev
```

**Note:** The widget works WITHOUT backend too - it will fallback to OpenStreetMap directions.

### 3. Test It

1. Open `example-ecommerce.html` in your browser
2. Click "Allow" when browser asks for location permission
3. See distance to each vendor
4. Click "Show Route on Map" to see the route

---

## 📋 Configuration Options

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `containerId` | string | ✅ Yes | - | HTML div ID where widget will render |
| `merchantLat` | number | ✅ Yes | - | Vendor latitude (from database) |
| `merchantLng` | number | ✅ Yes | - | Vendor longitude (from database) |
| `title` | string | ❌ No | `'Distance to seller'` | Widget title text |
| `buttonText` | string | ❌ No | `'Show Route on Map'` | Button text |
| `backendUrl` | string | ❌ No | `'http://localhost:3001/api/routes'` | Backend API URL |
| `showMap` | boolean | ❌ No | `true` | Show embedded map when route is clicked |
| `profile` | string | ❌ No | `'fossgis_osrm_car'` | Routing profile (car, bike, foot) |

---

## 🔧 Platform Integration

### WordPress / WooCommerce

```php
<!-- In your product template file -->
<div id="vendor-distance-<?php echo $vendor_id; ?>"></div>

<script src="/merchant-distance-widget.js"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance-<?php echo $vendor_id; ?>',
    merchantLat: <?php echo get_vendor_lat($vendor_id); ?>,
    merchantLng: <?php echo get_vendor_lng($vendor_id); ?>,
    title: '📍 Distance from you',
    buttonText: 'Show Route'
  });
</script>
```

### Laravel (Blade Template)

```blade
<div id="vendor-distance-{{ $vendor->id }}"></div>

<script src="{{ asset('merchant-distance-widget.js') }}"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance-{{ $vendor->id }}',
    merchantLat: {{ $vendor->latitude }},
    merchantLng: {{ $vendor->longitude }},
    title: '📍 Distance from you',
    buttonText: 'Show Route'
  });
</script>
```

### React / Next.js

```jsx
import { useEffect } from 'react';

function VendorDistanceWidget({ vendorLat, vendorLng }) {
  useEffect(() => {
    if (window.MerchantDistanceWidget) {
      window.MerchantDistanceWidget.init({
        containerId: 'vendor-distance',
        merchantLat: vendorLat,
        merchantLng: vendorLng,
        title: '📍 Distance from you',
        buttonText: 'Show Route'
      });
    }
  }, [vendorLat, vendorLng]);

  return <div id="vendor-distance" />;
}

export default VendorDistanceWidget;
```

### Plain HTML (Static Site)

```html
<div id="vendor-distance"></div>
<script src="merchant-distance-widget.js"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: 27.7172,
    merchantLng: 85.3240
  });
</script>
```

---

## 🎨 Custom Styling

```css
/* Widget container */
.mdw-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  background: #ffffff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

/* Title */
.mdw-title {
  font-size: 14px;
  font-weight: 700;
  color: #2d3748;
  margin-bottom: 8px;
}

/* Status message */
.mdw-status {
  font-size: 13px;
  color: #4a5568;
  margin-bottom: 12px;
  padding: 8px;
  background: #f7fafc;
  border-radius: 6px;
}

/* Primary button */
.mdw-btn {
  width: 100%;
  border: 0;
  border-radius: 8px;
  padding: 10px 16px;
  background: #0f766e;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 8px;
}

.mdw-btn:hover:not([disabled]) {
  background: #0d5f59;
  transform: translateY(-1px);
}

/* Map container */
.mdw-map-container {
  margin-top: 12px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
```

---

## 🔄 How It Works

### Customer Flow:

```
1. Customer visits product page
   ↓
2. Browser asks: "Allow location access?"
   ↓
3. Customer clicks "Allow"
   ↓
4. Widget calculates distance automatically
   ↓
5. Customer sees: "5.2 km away"
   ↓
6. Customer clicks "Show Route on Map"
   ↓
7. Widget calls backend API for route
   ↓
8. Embedded map displays with route drawn
```

### Backend Integration:

```
Frontend Click
    ↓
POST /api/routes
    ↓
Backend processes request
    ↓
Calls OpenRouteService / OSRM
    ↓
Returns route with polyline
    ↓
Frontend draws route on Leaflet map
```

---

## 📍 How Vendors Set Their Location

### Option 1: GPS Detection (Easiest)

Vendor clicks "Use My Current Location" button → Coordinates saved automatically.

### Option 2: Map Picker (Most Accurate)

Vendor drags pin on map to exact location → Coordinates saved automatically.

### Option 3: Address Search

Vendor types address → System converts to coordinates → Saved to database.

**Note:** Use the location picker from your admin dashboard to set vendor coordinates. Never ask vendors to manually enter latitude/longitude!

---

## ⚠️ Important Notes

### 1. HTTPS Required
Location access ONLY works on secure sites (`https://`). It won't work on `http://` (except localhost).

### 2. User Permission Required
Browser will show a popup: "Allow this site to access your location?" User MUST click "Allow".

### 3. Mobile Friendly
Works perfectly on mobile devices (often has better GPS accuracy).

### 4. Backend is Optional
- **With backend:** Shows embedded map with route
- **Without backend:** Opens OpenStreetMap in new tab

---

## 🐛 Troubleshooting

### Problem: "Location access denied"
**Solution:** User needs to click "Allow" when browser asks for location permission.

### Problem: Widget shows "Location not supported"
**Solution:** Browser doesn't support geolocation. Use a modern browser (Chrome, Firefox, Safari).

### Problem: Route button opens new tab instead of embedded map
**Solution:** Backend server is not running. Start it with `npm run dev` in the `backend/` folder.

### Problem: CORS error in console
**Solution:** Add your site URL to `ALLOWED_ORIGIN` in `backend/.env`:
```
ALLOWED_ORIGIN=https://yourdomain.com
```

---

## 📊 Performance

| Operation | Time | Notes |
|-----------|------|-------|
| GPS Detection | 1-3 seconds | Depends on device |
| Distance Calculation | < 10ms | Instant |
| Backend Route Request | 500-2000ms | Depends on server |
| Map Rendering | 200-500ms | First load only |

---

## 🎯 Best Practices

1. ✅ Always save vendor coordinates in database during registration
2. ✅ Use location picker (GPS + Map) for accuracy
3. ✅ Show widget on product pages AND checkout
4. ✅ Test on mobile devices
5. ✅ Use HTTPS in production
6. ✅ Handle permission denied gracefully

---

## 📝 Example: Complete Product Page

```html
<!DOCTYPE html>
<html>
<head>
  <title>Product - iPhone 15</title>
  <style>
    .mdw-card { 
      border: 1px solid #e2e8f0; 
      border-radius: 12px; 
      padding: 16px; 
      margin-top: 20px;
    }
    .mdw-btn {
      background: #0f766e;
      color: white;
      padding: 10px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      width: 100%;
    }
  </style>
</head>
<body>
  <h1>iPhone 15 Pro Max</h1>
  <p>Price: Rs. 185,000</p>
  <p>Seller: Tech Store Kathmandu</p>
  
  <!-- Distance Widget -->
  <div id="vendor-distance"></div>
  
  <script src="/merchant-distance-widget.js"></script>
  <script>
    MerchantDistanceWidget.init({
      containerId: 'vendor-distance',
      merchantLat: 27.7172,  // From database
      merchantLng: 85.3240,  // From database
      title: '📍 Distance from you',
      buttonText: 'Show Route on Map'
    });
  </script>
</body>
</html>
```

---

## 🚀 Next Steps

1. **Test the demo:** Open `example-ecommerce.html`
2. **Integrate into your site:** Use platform-specific code above
3. **Set up vendor location picker:** Use GPS + Map in admin dashboard
4. **Deploy backend:** For better routing experience
5. **Customize styling:** Match your brand colors

---

## 💡 Pro Tips

- **Multi-vendor sites:** Give each vendor a unique `containerId` (e.g., `vendor-distance-1`, `vendor-distance-2`)
- **Caching:** Browser caches Leaflet library, so subsequent loads are faster
- **Accessibility:** Widget works with screen readers
- **Analytics:** Track button clicks to see engagement

---

## 📞 Support

For issues or questions:
- Check the troubleshooting section above
- Review browser console for errors
- Ensure HTTPS is enabled
- Verify vendor coordinates are correct numbers

---

**Built with ❤️ using OpenStreetMap and open-source technologies**
