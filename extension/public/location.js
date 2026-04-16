document.getElementById('req').addEventListener('click', () => {
  document.getElementById('msg').innerText = '⏳ Requesting... Please look for the popup near the URL bar.';
  document.getElementById('msg').style.color = '#63b3ed';
  
  if (!navigator.geolocation) {
    document.getElementById('msg').innerText = '❌ Geolocation is not supported in this browser context.';
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      document.getElementById('req').style.display = 'none';
      document.getElementById('msg').innerText = '✅ Access Granted! Lat: ' + pos.coords.latitude.toFixed(2) + '... You can close this tab and use the extension now.';
      document.getElementById('msg').style.color = '#48bb78';
    },
    (err) => {
      console.error("Location error", err);
      let reason = "Unknown error";
      if (err.code === err.PERMISSION_DENIED) reason = "Permission denied. Check if you have globally blocked location for extensions, or look for a blocked Location icon 🚫 in the URL bar.";
      if (err.code === err.POSITION_UNAVAILABLE) reason = "Position unavailable. No GPS/Internet context found.";
      if (err.code === err.TIMEOUT) reason = "Timeout.";
      
      document.getElementById('msg').innerHTML = '❌ <b>Failed:</b> ' + reason + '<br><span style="font-size:12px;color:#cbd5e1">Raw Error: ' + err.message + '</span>';
      document.getElementById('msg').style.color = '#fc5c7d';
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
});
