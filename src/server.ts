import dotenv from "dotenv";

dotenv.config();

import express from "express";
import authRoutes from "./routes/auth.routes.js";
import storeRoutes from "./routes/store.routes.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";

const app = express();

app.use(express.json());

// Auth
app.use("/api/auth", authRoutes);

// Stores
app.use("/api/stores", storeRoutes);

// Products
app.use("/api/products", productRoutes);

// Orders
app.use("/api/orders", orderRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Reneo Backend is running",
  });
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;