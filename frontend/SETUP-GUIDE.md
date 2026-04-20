# 🚀 COMPLETE SETUP GUIDE - eCommerce Distance Widget

## What This Is

This widget adds **distance & routing features** to your multi-vendor eCommerce site:
- Shows customer how far they are from each vendor
- Displays route on an embedded map
- Calls your backend for accurate routing
- Works on ANY platform (WordPress, Laravel, React, etc.)

---

## 📦 Installation (3 Steps)

### Step 1: Copy Widget File

Copy this file to your website:
```
frontend/merchant-distance-widget.js
```

**Where to put it:**
- **WordPress:** `/wp-content/themes/your-theme/merchant-distance-widget.js`
- **Laravel:** `/public/merchant-distance-widget.js`
- **React:** `/public/merchant-distance-widget.js`
- **Plain HTML:** Same folder as your HTML files

---

### Step 2: Add Code to Product Page

Add this to your product/vendor page where you want to show distance:

```html
<!-- Container for the widget -->
<div id="vendor-distance"></div>

<!-- Load the widget -->
<script src="/merchant-distance-widget.js"></script>

<!-- Initialize with vendor coordinates -->
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: 27.7172,  // ← REPLACE with vendor latitude from database
    merchantLng: 85.3240,  // ← REPLACE with vendor longitude from database
    title: '📍 Distance from you',
    buttonText: 'Show Route on Map',
    backendUrl: 'http://localhost:3001/api/routes'  // Optional
  });
</script>
```

---

### Step 3: Test It

#### Option A: Quick Test (Demo Server)
```bash
cd frontend/demo-server
npm install
npm start
# Open: http://localhost:3000
```

#### Option B: Full Test (With Backend)
```bash
# Terminal 1 - Start Backend
cd backend
npm install
npm run dev

# Terminal 2 - Start Demo Server
cd frontend/demo-server
npm install
npm start

# Open: http://localhost:3000
```

---

## 🎯 Platform-Specific Setup

### WordPress / WooCommerce

**1. Upload widget file:**
- Go to Appearance → Theme Editor
- Upload `merchant-distance-widget.js` to your theme folder

**2. Add to product template:**
Edit `woocommerce/single-product/product-summary.php`:

```php
<div id="vendor-distance-<?php echo $product->get_id(); ?>"></div>

<script src="<?php echo get_template_directory_uri(); ?>/merchant-distance-widget.js"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance-<?php echo $product->get_id(); ?>',
    merchantLat: <?php echo get_post_meta($product->get_id(), 'vendor_lat', true); ?>,
    merchantLng: <?php echo get_post_meta($product->get_id(), 'vendor_lng', true); ?>,
    title: '📍 Distance from you',
    buttonText: 'Show Route'
  });
</script>
```

---

### Laravel

**1. Copy widget to public folder:**
```bash
cp merchant-distance-widget.js public/
```

**2. Add to Blade template:**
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

---

### React / Next.js

**1. Create component:**
```jsx
// components/VendorDistance.js
import { useEffect } from 'react';

export default function VendorDistance({ lat, lng, vendorId }) {
  useEffect(() => {
    if (window.MerchantDistanceWidget) {
      window.MerchantDistanceWidget.init({
        containerId: `vendor-distance-${vendorId}`,
        merchantLat: lat,
        merchantLng: lng,
        title: '📍 Distance from you',
        buttonText: 'Show Route'
      });
    }
  }, [lat, lng, vendorId]);

  return <div id={`vendor-distance-${vendorId}`} />;
}
```

**2. Use in product page:**
```jsx
import VendorDistance from '../components/VendorDistance';

function ProductPage({ product }) {
  return (
    <div>
      <h1>{product.name}</h1>
      <VendorDistance 
        lat={product.vendor.latitude}
        lng={product.vendor.longitude}
        vendorId={product.vendor.id}
      />
    </div>
  );
}
```

---

### Plain HTML / Static Site

```html
<!DOCTYPE html>
<html>
<head>
  <title>Product Page</title>
</head>
<body>
  <h1>iPhone 15 Pro Max</h1>
  <p>Seller: Tech Store Kathmandu</p>
  
  <div id="vendor-distance"></div>
  
  <script src="merchant-distance-widget.js"></script>
  <script>
    MerchantDistanceWidget.init({
      containerId: 'vendor-distance',
      merchantLat: 27.7172,
      merchantLng: 85.3240,
      title: '📍 Distance from you',
      buttonText: 'Show Route on Map'
    });
  </script>
</body>
</html>
```

---

## 📍 How to Get Vendor Coordinates

### Method 1: GPS Detection (Easiest)

Create this in vendor dashboard:

```html
<div id="vendor-setup-map" style="height: 400px;"></div>
<button onclick="useMyLocation()">📍 Use My Current Location</button>

<input type="hidden" id="vendor_lat" name="vendor_lat">
<input type="hidden" id="vendor_lng" name="vendor_lng">

<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  // Initialize map
  var map = L.map('vendor-setup-map').setView([27.7172, 85.3240], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
  
  var marker = L.marker([27.7172, 85.3240], { draggable: true }).addTo(map);
  
  // Update hidden fields when marker moves
  marker.on('dragend', function(e) {
    var pos = marker.getLatLng();
    document.getElementById('vendor_lat').value = pos.lat;
    document.getElementById('vendor_lng').value = pos.lng;
  });
  
  // Use GPS
  function useMyLocation() {
    navigator.geolocation.getCurrentPosition(function(pos) {
      var lat = pos.coords.latitude;
      var lng = pos.coords.longitude;
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], 15);
      document.getElementById('vendor_lat').value = lat;
      document.getElementById('vendor_lng').value = lng;
    });
  }
</script>
```

### Method 2: Database Import

If you have vendor addresses, convert them to coordinates:

```sql
UPDATE vendors 
SET latitude = 27.7172, longitude = 85.3240 
WHERE vendor_id = 1;
```

### Method 3: Manual Entry (Not Recommended)

Use Google Maps to find coordinates:
1. Search location on Google Maps
2. Right-click on the spot
3. Click the coordinates to copy
4. Save to database

---

## ⚙️ Backend Setup (Optional)

The widget works WITHOUT backend, but for better experience:

### 1. Install Backend
```bash
cd backend
npm install
```

### 2. Create .env file
```bash
cp .env.example .env
```

Edit `.env`:
```
PORT=3001
ALLOWED_ORIGIN=http://localhost:3000
ORS_API_KEY=your_key_here  # Optional
```

### 3. Start Backend
```bash
npm run dev
```

### 4. Update Widget Config
```javascript
MerchantDistanceWidget.init({
  // ...
  backendUrl: 'http://localhost:3001/api/routes'
});
```

---

## 🎨 Styling

### Basic Styling (Copy-Paste)
```css
.mdw-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  background: white;
  margin-top: 16px;
}

.mdw-title {
  font-size: 14px;
  font-weight: 700;
  color: #2d3748;
  margin-bottom: 8px;
}

.mdw-status {
  font-size: 13px;
  color: #4a5568;
  padding: 8px;
  background: #f7fafc;
  border-radius: 6px;
  margin-bottom: 12px;
}

.mdw-btn {
  width: 100%;
  border: none;
  border-radius: 8px;
  padding: 10px 16px;
  background: #0f766e;
  color: white;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 8px;
}

.mdw-btn:hover:not([disabled]) {
  background: #0d5f59;
  transform: translateY(-1px);
}

.mdw-btn[disabled] {
  opacity: 0.5;
  cursor: not-allowed;
}

.mdw-map-container {
  margin-top: 12px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
```

---

## ✅ Testing Checklist

- [ ] Widget shows on product page
- [ ] Browser asks for location permission
- [ ] Distance displays after allowing location
- [ ] "Show Route" button is enabled
- [ ] Clicking button shows map with route
- [ ] Map displays correctly on mobile
- [ ] Works with your backend (if running)
- [ ] Fallback works (opens OSM if backend down)

---

## 🐛 Troubleshooting

### Widget Not Showing
**Problem:** Nothing appears on page

**Solutions:**
1. Check browser console for errors (F12)
2. Verify `containerId` matches your div
3. Check widget file path is correct
4. Make sure script loads after div

### Location Not Working
**Problem:** "Location access denied" or "Location not supported"

**Solutions:**
1. Site MUST use HTTPS (except localhost)
2. User must click "Allow" when browser asks
3. Try a different browser (Chrome, Firefox, Safari)
4. Check if device has GPS

### Route Opens New Tab
**Problem:** Clicking "Show Route" opens OpenStreetMap instead of embedded map

**Solutions:**
1. Backend is not running - start it with `npm run dev`
2. Check `backendUrl` is correct in widget config
3. Verify backend is accessible (test in browser)
4. Check CORS settings in backend `.env`

### Map Not Displaying
**Problem:** Route button clicked but map doesn't show

**Solutions:**
1. Check internet connection (Leaflet loads from CDN)
2. Verify container has enough height
3. Check for JavaScript errors in console
4. Try refreshing the page

---

## 📱 Mobile Optimization

The widget is already mobile-friendly! But you can improve:

```css
@media (max-width: 768px) {
  .mdw-card {
    padding: 12px;
  }
  
  .mdw-btn {
    padding: 12px;
    font-size: 16px;
  }
  
  .mdw-map-container {
    height: 300px !important;
  }
}
```

---

## 🎓 Next Steps

1. ✅ Test the demo (`example-ecommerce.html`)
2. ✅ Integrate into your site
3. ✅ Set up vendor location picker in admin
4. ✅ Deploy backend for better routing
5. ✅ Customize styling to match your brand
6. ✅ Test on mobile devices
7. ✅ Monitor usage and optimize

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `QUICK-START.md` | Get started in 3 steps |
| `WIDGET-README.md` | Complete documentation |
| `CHANGES-SUMMARY.md` | What changed & why |
| `SETUP-GUIDE.md` | This file |
| `example-ecommerce.html` | Working demo |

---

## 💡 Pro Tips

1. **Always use HTTPS** in production
2. **Save vendor coordinates** during registration
3. **Show widget** on product AND checkout pages
4. **Test on mobile** before going live
5. **Monitor backend** performance
6. **Cache routes** for faster loading
7. **Add analytics** to track widget usage

---

## 🎉 You're Done!

Your eCommerce site now has:
- ✅ Distance calculation
- ✅ Route visualization
- ✅ Professional UX
- ✅ Mobile support
- ✅ Free routing (no Google Maps cost)

**Need help?** Check the troubleshooting section or review the demo files.

---

**Built with ❤️ for beginners and professionals alike**
