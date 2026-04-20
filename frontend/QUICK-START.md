# 🎯 QUICK START GUIDE - eCommerce Distance Widget

## 3 Simple Steps to Add to Your Site

### Step 1: Copy This Code to Your Product Page

```html
<!-- WHERE YOU WANT TO SHOW DISTANCE -->
<div id="vendor-distance"></div>

<!-- LOAD THE WIDGET -->
<script src="/merchant-distance-widget.js"></script>

<!-- ACTIVATE IT -->
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: 27.7172,  // ← Your vendor's latitude (from database)
    merchantLng: 85.3240,  // ← Your vendor's longitude (from database)
    title: '📍 Distance from you',
    buttonText: 'Show Route on Map'
  });
</script>
```

### Step 2: Get Vendor Coordinates

**Option A: Use GPS (Easiest)**
- Vendor visits their dashboard
- Clicks "Use My Location" button
- Coordinates saved automatically ✅

**Option B: Use Map Picker (Most Accurate)**
- Vendor sees map in dashboard
- Drags pin to their shop location
- Coordinates saved automatically ✅

**NEVER ask vendors to type coordinates manually!**

### Step 3: Test It

1. Open your product page
2. Browser will ask: "Allow location access?"
3. Click **Allow**
4. You'll see: "X.XX km away"
5. Click **Show Route on Map**
6. Map appears with route drawn! ✅

---

## 📱 What Customers See

```
┌─────────────────────────────────┐
│ 📍 Distance from you            │
│                                 │
│ 5.23 km away                    │
│                                 │
│ [ Show Route on Map ]           │
│                                 │
│ ┌─────────────────────────────┐ │
│ │     [MAP WITH ROUTE]        │ │
│ │   🟢 You → 🔴 Vendor        │ │
│ │      Blue line shows way    │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

---

## 🎨 Make It Look Good (CSS)

```css
/* Copy-paste this into your stylesheet */
.mdw-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  background: white;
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

.mdw-btn:hover {
  background: #0d5f59;
}
```

---

## 🔥 Popular Platforms

### WordPress/WooCommerce
```php
<div id="vendor-distance"></div>
<script src="/merchant-distance-widget.js"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: <?php echo $vendor_lat; ?>,
    merchantLng: <?php echo $vendor_lng; ?>
  });
</script>
```

### Laravel
```blade
<div id="vendor-distance"></div>
<script src="{{ asset('merchant-distance-widget.js') }}"></script>
<script>
  MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: {{ $vendor->latitude }},
    merchantLng: {{ $vendor->longitude }}
  });
</script>
```

### React/Next.js
```jsx
<div id="vendor-distance" />
<script src="/merchant-distance-widget.js" />
<script dangerouslySetInnerHTML={{
  __html: `MerchantDistanceWidget.init({
    containerId: 'vendor-distance',
    merchantLat: ${vendorLat},
    merchantLng: ${vendorLng}
  })`
}} />
```

---

## ⚠️ Must Know

| Issue | Solution |
|-------|----------|
| Location not working | Site MUST use HTTPS (except localhost) |
| User sees "Location access denied" | Tell them to click "Allow" in browser popup |
| Route opens new tab | Backend not running (optional feature) |
| Widget not showing | Check container ID matches |

---

## 📞 Need Help?

1. Open `example-ecommerce.html` to see working demo
2. Read `WIDGET-README.md` for full documentation
3. Check browser console for errors (F12)

---

**That's it! Your eCommerce site now has distance & routing! 🎉**
