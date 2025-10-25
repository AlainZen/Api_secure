import express from "express";
import crypto from "crypto";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// 🧩 Route Webhook Shopify — réception des commandes
router.post(
  "/webhooks/shopify-sales",
  express.raw({ type: "application/json" }), //corps brut pour la signature HMAC
  async (req, res) => {
    try {
      const hmacHeader = req.headers["x-shopify-hmac-sha256"];
      const secret = process.env.SHOPIFY_WEBHOOK_SECRET;

      // 🔐 Calcul du HMAC local
      const generatedHash = crypto
        .createHmac("sha256", secret)
        .update(req.body, "utf8")
        .digest("base64");

      console.log("🧮 Calculé :", generatedHash);
      console.log("📩 Reçu   :", hmacHeader);

      // 🚨 Vérification de la signature Shopify
      if (generatedHash !== hmacHeader) {
        console.warn("❌ Signature HMAC invalide — requête refusée.");
        return res.status(401).json({ error: "Signature invalide" });
      }

      // ✅ Signature valide → on parse le JSON
      const order = JSON.parse(req.body.toString("utf8"));
      console.log("🛒 Nouvelle commande Shopify :", order.id);

      // 📈 Mise à jour du compteur de ventes dans Supabase
      for (const item of order.line_items || []) {
        const shopifyId = item.product_id?.toString();
        const quantity = item.quantity || 1;

        const { error } = await supabase.rpc("increment_sales_count", {
          p_shopify_id: shopifyId,
          p_quantity: quantity,
        });

        if (error) {
          console.error("⚠️ Erreur Supabase :", error.message);
        } else {
          console.log(`✅ Produit ${shopifyId} +${quantity} ventes`);
        }
      }

      res.status(200).json({ message: "Webhook traité avec succès ✅" });
    } catch (err) {
      console.error("💥 Erreur Webhook :", err);
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
