import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { addToWaitlist, getWaitlistCount } from "./waitlist.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use(express.json());

  // --- Rotas da lista de espera ---
  app.post("/api/waitlist", async (req, res) => {
    const { email, role } = req.body ?? {};

    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "E-mail inválido." });
    }
    if (role !== "contratante" && role !== "prestador") {
      return res.status(400).json({ error: "Papel inválido." });
    }

    try {
      const result = await addToWaitlist(email, role);
      res.json({ ok: true, count: result.count, alreadyExists: result.alreadyExists });
    } catch (error) {
      console.error("Erro ao processar inscrição na waitlist:", error);
      res.status(500).json({ error: "Erro ao processar inscrição." });
    }
  });

  app.get("/api/waitlist/count", (_req, res) => {
    res.json({ count: getWaitlistCount() });
  });

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(express.static(staticPath));

  // Handle client-side routing - serve index.html for all routes
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3000;

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
