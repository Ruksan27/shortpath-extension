(function (globalScope) {
  'use strict';

  // ========== Helper Functions ==========

  // Calculate straight-line distance (Haversine formula)
  function haversineKm(a, b) {
    var R = 6371;
    var dLat = ((b.lat - a.lat) * Math.PI) / 180;
    var dLng = ((b.lng - a.lng) * Math.PI) / 180;
    var s1 = Math.sin(dLat / 2);
    var s2 = Math.sin(dLng / 2);
    var p1 = (a.lat * Math.PI) / 180;
    var p2 = (b.lat * Math.PI) / 180;
    var h = s1 * s1 + Math.cos(p1) * Math.cos(p2) * s2 * s2;
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  // Format distance for display
  function formatDistance(km) {
    if (km < 1) {
      return (km * 1000).toFixed(0) + ' m';
    }
    return km.toFixed(2) + ' km';
  }

  // Format time for display
  function formatTime(seconds) {
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return minutes + ' min';
    }
    var hours = Math.floor(minutes / 60);
    var mins = minutes % 60;
    return hours + 'h ' + mins + 'm';
  }

  // Build OpenStreetMap directions URL (fallback)
  function buildDirectionsUrl(user, merchant, profile) {
    var engine = profile || 'fossgis_osrm_car';
    var from = user.lat + ',' + user.lng;
    var to = merchant.lat + ',' + merchant.lng;
    return 'https://www.openstreetmap.org/directions?engine=' +
      encodeURIComponent(engine) +
      '&route=' +
      encodeURIComponent(from + ';' + to);
  }

  // Create HTML element
  function createNode(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  // ========== Backend API Integration ==========

  // Call backend routing API
  function fetchRouteFromBackend(user, merchant, backendUrl, callback) {
    var apiUrl = backendUrl || 'http://localhost:3001/api/routes';
    
    var xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            var response = JSON.parse(xhr.responseText);
            callback(null, response);
          } catch (e) {
            callback(new Error('Invalid response from server'));
          }
        } else {
          callback(new Error('Backend request failed'));
        }
      }
    };

    var requestBody = JSON.stringify({
      origin: { lat: user.lat, lng: user.lng },
      destination: { lat: merchant.lat, lng: merchant.lng },
      travelMode: 'driving-car',
      routingPreference: 'fastest'
    });

    xhr.send(requestBody);
  }

  // ========== Main Widget ==========

  function init(options) {
    if (!options || typeof options !== 'object') {
      throw new Error('MerchantDistanceWidget.init requires an options object.');
    }

    var merchantLat = Number(options.merchantLat);
    var merchantLng = Number(options.merchantLng);
    var container = document.getElementById(options.containerId);
    var backendUrl = options.backendUrl || 'http://localhost:3001/api/routes';
    var showMap = options.showMap !== false; // Show embedded map by default

    if (!container) {
      throw new Error('Container not found: ' + options.containerId);
    }
    if (!Number.isFinite(merchantLat) || !Number.isFinite(merchantLng)) {
      throw new Error('merchantLat and merchantLng must be valid numbers.');
    }
    if (!navigator.geolocation) {
      container.textContent = 'Location not supported on this browser.';
      return;
    }

    // Clear container
    container.innerHTML = '';

    // Create card
    var card = createNode('div', '', 'mdw-card');
    var title = createNode('div', options.title || 'Distance to seller', 'mdw-title');
    var status = createNode('div', 'Detecting your location...', 'mdw-status');
    var btnShowRoute = createNode('button', options.buttonText || 'Show Route on Map', 'mdw-btn');
    btnShowRoute.disabled = true;
    
    var btnExternalRoute = createNode('button', 'Open in OSM', 'mdw-btn mdw-btn-secondary');
    btnExternalRoute.disabled = true;
    btnExternalRoute.style.display = 'none'; // Hidden until needed

    var routeMapContainer = null;
    if (showMap) {
      routeMapContainer = createNode('div', '', 'mdw-map-container');
      routeMapContainer.style.display = 'none';
      routeMapContainer.id = 'mdw-map-' + options.containerId;
    }

    card.appendChild(title);
    card.appendChild(status);
    card.appendChild(btnShowRoute);
    card.appendChild(btnExternalRoute);
    
    if (routeMapContainer) {
      card.appendChild(routeMapContainer);
    }
    
    container.appendChild(card);

    // Store merchant location
    var merchant = {
      lat: merchantLat,
      lng: merchantLng
    };

    var userData = null;
    var routeData = null;

    // Get user location
    navigator.geolocation.getCurrentPosition(
      function (position) {
        userData = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };

        var distance = haversineKm(userData, merchant);
        status.textContent = formatDistance(distance) + ' away';

        // Enable buttons
        btnShowRoute.disabled = false;
        btnExternalRoute.disabled = false;

        // External route button (fallback)
        var directionUrl = buildDirectionsUrl(userData, merchant, options.profile);
        btnExternalRoute.addEventListener('click', function () {
          window.open(directionUrl, '_blank', 'noopener');
        });

        // Main route button - calls backend
        btnShowRoute.addEventListener('click', function () {
          if (routeMapContainer && routeMapContainer.style.display === 'block') {
            // Toggle: hide map if already showing
            routeMapContainer.style.display = 'none';
            btnShowRoute.textContent = options.buttonText || 'Show Route on Map';
            return;
          }

          status.textContent = 'Finding best route...';
          btnShowRoute.disabled = true;

          // Try backend first
          fetchRouteFromBackend(userData, merchant, backendUrl, function(err, response) {
            if (!err && response && response.routes && response.routes.length > 0) {
              // Backend success
              routeData = response.routes[0];
              status.textContent = 'Route found!';
              btnShowRoute.textContent = 'Hide Route';
              btnShowRoute.disabled = false;

              if (routeMapContainer) {
                routeMapContainer.style.display = 'block';
                loadLeafletMap(routeMapContainer.id, userData, merchant, routeData);
              }
            } else {
              // Backend failed - use fallback
              console.warn('Backend not available, using fallback');
              status.textContent = 'Opening route planner...';
              btnShowRoute.disabled = false;
              btnExternalRoute.click();
            }
          });
        });
      },
      function (error) {
        status.textContent = '⚠️ Location access denied. Please allow location.';
        status.className = 'mdw-status mdw-status-error';
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000
      }
    );
  }

  // ========== Leaflet Map Integration ==========

  function loadLeafletMap(containerId, user, merchant, route) {
    // Load Leaflet CSS dynamically if not already loaded
    if (!document.getElementById('mdw-leaflet-css')) {
      var link = document.createElement('link');
      link.id = 'mdw-leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Load Leaflet JS dynamically if not already loaded
    if (!globalScope.L) {
      var script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = function() {
        renderMap(containerId, user, merchant, route);
      };
      document.head.appendChild(script);
    } else {
      renderMap(containerId, user, merchant, route);
    }
  }

  function renderMap(containerId, user, merchant, route) {
    var container = document.getElementById(containerId);
    if (!container || container._leaflet_id) return;

    // Set container height
    container.style.height = '350px';

    // Create map
    var map = globalScope.L.map(containerId, {
      zoomControl: true,
      attributionControl: false
    });

    // Add OpenStreetMap tiles
    globalScope.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map);

    // Fit map to show both points
    var bounds = globalScope.L.latLngBounds(
      [user.lat, user.lng],
      [merchant.lat, merchant.lng]
    );
    map.fitBounds(bounds, { padding: [30, 30] });

    // Add markers
    var userIcon = globalScope.L.divIcon({
      html: '<div style="background:#48bb78;width:12px;height:12px;border-radius:50%;border:2px solid white;"></div>',
      className: 'mdw-marker',
      iconSize: [12, 12]
    });

    var merchantIcon = globalScope.L.divIcon({
      html: '<div style="background:#f56565;width:12px;height:12px;border-radius:50%;border:2px solid white;"></div>',
      className: 'mdw-marker',
      iconSize: [12, 12]
    });

    globalScope.L.marker([user.lat, user.lng], { icon: userIcon })
      .addTo(map)
      .bindPopup('<b>Your Location</b>');

    globalScope.L.marker([merchant.lat, merchant.lng], { icon: merchantIcon })
      .addTo(map)
      .bindPopup('<b>Seller Location</b>');

    // Draw route polyline
    if (route && route.polyline && route.polyline.decodedPoints) {
      var latlngs = route.polyline.decodedPoints.map(function(point) {
        return [point.lat, point.lng];
      });

      globalScope.L.polyline(latlngs, {
        color: '#3b82f6',
        weight: 5,
        opacity: 0.8
      }).addTo(map);
    }
  }

  // ========== Export ==========

  globalScope.MerchantDistanceWidget = {
    init: init
  };
})(window);
