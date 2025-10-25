import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Middleware pour valider une clé API
export const checkApiKey = async (req, res, next) => {
  const apiKey = req.headers["x-api-key"];

  if (!apiKey) return res.status(401).json({ error: "Clé API manquante" });

  const { data: keyData, error } = await supabase
    .from("api_keys")
    .select("user_id")
    .eq("key", apiKey)
    .single();

  if (error || !keyData)
    return res.status(403).json({ error: "Clé API invalide" });

  req.apiUserId = keyData.user_id;
  next();
};
