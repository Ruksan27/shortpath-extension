const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '..')));

// Serve the demo page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'example-ecommerce.html'));
});

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║  🛒 eCommerce Distance Widget Demo Server              ║
║                                                        ║
║  Server running at: http://localhost:${PORT}            ║
║                                                        ║
║  📝 To test the widget:                                ║
║     1. Open: http://localhost:${PORT}                   ║
║     2. Allow location access when prompted             ║
║     3. Click "Show Route on Map"                       ║
║                                                        ║
║  ⚠️  Note:                                             ║
║     - Backend should run on port 3001 for routing      ║
║     - Widget works without backend (fallback mode)     ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
  `);
});
