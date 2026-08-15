const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Middleware: check the user is logged in
async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token provided" });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: "Invalid token" });
  req.user = data.user;
  next();
}

app.get("/hospitals", async (req, res) => {
  const { data, error } = await supabase.from("hospitals").select("*");
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.get("/hospitals/:id/instruments", async (req, res) => {
  const { data, error } = await supabase
    .from("instruments")
    .select("*")
    .eq("hospital_id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post("/ambulance-bookings", requireAuth, async (req, res) => {
  const { hospital_id, pickup_lat, pickup_lng } = req.body;
  const { data, error } = await supabase
    .from("ambulance_bookings")
    .insert({ user_id: req.user.id, hospital_id, pickup_lat, pickup_lng, status: "requested" })
    .select();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data[0]);
});

app.get("/alerts", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("alerts")
    .select("*")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));