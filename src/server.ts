import express from "express";
import dotenv from "dotenv";
import { supabase } from "./config/superbase";

dotenv.config();

const app = express();

app.use(express.json());

app.get("/", async (req, res) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .limit(1);

  if (error) {
    return res.status(500).json({
      message: "Supabase connection failed",
      error: error.message,
    });
  }

  res.json({
    message: "Reneo Backend + Supabase connected!",
    data,
  });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});