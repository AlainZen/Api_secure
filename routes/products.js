import express from "express";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { authenticate } from "../middlewares/auth.js";
import { authorize } from "../middlewares/permissions.js";
import { checkApiKey } from "../middlewares/checkApiKey.js";
import fetch from "node-fetch";

dotenv.config();
const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// POST /products : créer un produit sur Shopify + Supabase
router.post(
  "/products",
  async (req, res, next) => {
    // Vérifie quel mode d'auth est utilisé
    const authHeader = req.headers["authorization"];
    const apiKey = req.headers["x-api-key"];

    if (authHeader) {
      // Mode JWT
      return authenticate(req, res, () =>
        authorize("can_post_products")(req, res, next)
      );
    } else if (apiKey) {
      // Mode clé API
      return checkApiKey(req, res, next);
    } else {
      return res.status(401).json({ error: "Aucune authentification fournie" });
    }
  },
  async (req, res) => {
    const { name, price } = req.body;
    if (!name || !price)
      return res.status(400).json({ error: "Nom et prix requis" });

    try {
      // 1: Crée le produit sur Shopify
      const response = await fetch(
        `https://${process.env.SHOPIFY_STORE_NAME}/admin/api/2024-07/products.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": process.env.SHOPIFY_ACCESS_TOKEN,
          },
          body: JSON.stringify({
            product: {
              title: name,
              variants: [{ price }],
            },
          }),
        }
      );

      const shopifyData = await response.json();
      const shopifyProduct = shopifyData.product;

      if (!shopifyProduct)
        return res
          .status(500)
          .json({ error: "Erreur création Shopify", details: shopifyData });

      // 2:  Enregistre dans Supabase
      const createdBy = req.user?.id || req.apiUserId; // supporte JWT et clé API
      const { data, error } = await supabase
        .from("products")
        .insert([
          { shopify_id: shopifyProduct.id.toString(), created_by: createdBy },
        ])
        .select();

      if (error) return res.status(500).json({ error: error.message });

      res.json({
        message: "Produit créé avec succès sur Shopify 🎉",
        shopify_product: shopifyProduct,
        supabase_record: data[0],
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// GET /my-products : produits du user connecté
router.get("/my-products", authenticate, async (req, res) => {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("created_by", req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /products : liste complète
router.get("/products", authenticate, async (req, res) => {
  const { data, error } = await supabase.from("products").select("*");
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

export default router;
