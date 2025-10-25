import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import productRoutes from "./routes/products.js";
import webhookRoutes from "./routes/webhooks.js";

dotenv.config();

const app = express();
app.use(cors());

// ⚠️  Route de test de santé de l'API
app.get("/health", (req, res) => res.json({ test: "hello world" }));

// ✅ Application du middleware JSON sauf pour les webhooks
app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/webhooks")) {
    next(); // skip json parsing
  } else {
    express.json()(req, res, next);
  }
});

// routes normales
app.use("/", authRoutes);
app.use("/", userRoutes);
app.use("/", productRoutes);

// routes webhooks
app.use("/", webhookRoutes);

app.listen(3000, () => console.log("✅ API running on port 3000"));
