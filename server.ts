import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 images
  app.use(express.json({ limit: '10mb' }));

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Endpoint to save generated images as static assets
  app.post("/api/save-image", (req, res) => {
    const { theme, item, base64, force } = req.body;
    if (!theme || !item || !base64) {
      return res.status(400).send("Missing required fields");
    }

    const themeSlug = theme.toLowerCase().replace(/\s+/g, '-');
    const itemSlug = item.toLowerCase().replace(/\s+/g, '-');
    
    const publicDir = process.env.NODE_ENV === "production" ? path.join(process.cwd(), "dist") : path.join(process.cwd(), "public");
    const dir = path.join(publicDir, "themes", themeSlug);
    const filepath = path.join(dir, `${itemSlug}.png`);

    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Save if it doesn't exist or if force is true
      if (force || !fs.existsSync(filepath)) {
        fs.writeFileSync(filepath, Buffer.from(base64, 'base64'));
        console.log(`Saved static asset: ${filepath}`);
      }
      res.json({ success: true, path: `/themes/${themeSlug}/${itemSlug}.png` });
    } catch (e) {
      console.error(`Error saving image ${itemSlug}:`, e);
      res.status(500).send("Error saving image");
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
