const express = require('express');
const path = require('path');
const app = express();
const port = 3000;

// Serve static files from the current directory (for development) or dist (for production)
const staticPath = process.env.NODE_ENV === 'production' ? path.join(__dirname, 'dist') : __dirname;
app.use(express.static(staticPath));

// Handle React Router (return `index.html` for all page requests)
app.get('*', (req, res) => {
  const indexPath = process.env.NODE_ENV === 'production' 
    ? path.join(__dirname, 'dist', 'index.html')
    : path.join(__dirname, 'index.html');
  res.sendFile(indexPath);
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
