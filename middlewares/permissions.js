import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Vérifie les permissions du user selon son rôle
export const authorize = (permission) => {
  return async (req, res, next) => {
    try {
      // On récupère le user courant depuis req.user (grâce à authenticate)
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("role_id")
        .eq("id", req.user.id)
        .single();

      if (userError || !user)
        return res.status(403).json({ error: "Utilisateur introuvable" });

      // On récupère les permissions du rôle
      const { data: role, error: roleError } = await supabase
        .from("roles")
        .select("*")
        .eq("id", user.role_id)
        .single();

      if (roleError || !role)
        return res.status(403).json({ error: "Rôle introuvable" });

      // Si la permission demandée est false == accès refusé
      if (!role[permission])
        return res.status(403).json({ error: "Accès refusé" });

      next();
    } catch (err) {
      res.status(500).json({ error: "Erreur autorisation" });
    }
  };
};
