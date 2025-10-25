import express from "express";
import { authenticate } from "../middlewares/auth.js";
import { authorize } from "../middlewares/permissions.js";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// GET /my-user
router.get(
  "/my-user",
  authenticate,
  authorize("can_get_my_user"),
  async (req, res) => {
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", req.user.id)
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(user);
  }
);

// GET /users
router.get(
  "/users",
  authenticate,
  authorize("can_get_users"),
  async (req, res) => {
    const { data, error } = await supabase
      .from("users")
      .select("id, name, email, role_id");
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  }
);

export default router;
