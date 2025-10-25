import express from "express";
import crypto from "crypto";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { authenticate } from "../middlewares/auth.js";

dotenv.config();
const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// POST /api-keys → créer une clé API
router.post("/api-keys", authenticate, async (req, res) => {
  const { name } = req.body;
  if (!name)
    return res.status(400).json({ error: "Nom requis pour la clé API" });

  const newKey = crypto.randomBytes(32).toString("hex"); // clé unique

  const { data, error } = await supabase
    .from("api_keys")
    .insert([{ user_id: req.user.id, name, key: newKey }])
    .select();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: "Clé API créée ✅", key: newKey });
});

// GET /api-keys → lister ses clés API
router.get("/api-keys", authenticate, async (req, res) => {
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, name, created_at")
    .eq("user_id", req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

export default router;
