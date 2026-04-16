(function (globalScope) {
  'use strict';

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

  function buildDirectionsUrl(user, merchant, profile) {
    var engine = profile || 'fossgis_osrm_car';
    var from = user.lat + ',' + user.lng;
    var to = merchant.lat + ',' + merchant.lng;
    return 'https://www.openstreetmap.org/directions?engine=' +
      encodeURIComponent(engine) +
      '&route=' +
      encodeURIComponent(from + ';' + to);
  }

  function createNode(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function init(options) {
    if (!options || typeof options !== 'object') {
      throw new Error('MerchantDistanceWidget.init requires an options object.');
    }

    var merchantLat = Number(options.merchantLat);
    var merchantLng = Number(options.merchantLng);
    var container = document.getElementById(options.containerId);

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

    container.innerHTML = '';

    var card = createNode('div', '', 'mdw-card');
    var title = createNode('div', options.title || 'Distance to seller', 'mdw-title');
    var status = createNode('div', 'Detecting your location...', 'mdw-status');
    var btn = createNode('button', options.buttonText || 'Get Route', 'mdw-btn');
    btn.disabled = true;

    card.appendChild(title);
    card.appendChild(status);
    card.appendChild(btn);
    container.appendChild(card);

    navigator.geolocation.getCurrentPosition(
      function (position) {
        var user = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        var merchant = {
          lat: merchantLat,
          lng: merchantLng
        };
        var km = haversineKm(user, merchant);
        status.textContent = km.toFixed(2) + ' km away';

        var directionUrl = buildDirectionsUrl(user, merchant, options.profile);
        btn.disabled = false;
        btn.addEventListener('click', function () {
          window.open(directionUrl, '_blank', 'noopener');
        });
      },
      function () {
        status.textContent = 'Could not detect your location.';
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000
      }
    );
  }

  globalScope.MerchantDistanceWidget = {
    init: init
  };
})(window);
