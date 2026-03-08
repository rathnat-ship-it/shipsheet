import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  // Bundled server runs from dist/index.cjs, client build is in dist/public
  const publicPath = path.join(__dirname, "public");
  if (!fs.existsSync(publicPath)) {
    throw new Error(
      `Could not find the build directory: ${publicPath}, make sure to run "npm run build" first`,
    );
  }

  app.use(express.static(publicPath));

  // SPA fallback: serve index.html for all non-API, non-static routes (Express 5 syntax)
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
  });
}
