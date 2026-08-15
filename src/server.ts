import dotenv from "dotenv";

dotenv.config();

import express from "express";
import authRoutes from "./routes/auth.routes.js";
import storeRoutes from "./routes/store.routes.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";
import "./events/order.events.js";

const app = express();

app.use(express.json());

app.use("/api/auth", authRoutes);

app.use("/api/stores", storeRoutes);

app.use("/api/products", productRoutes);

app.use("/api/orders", orderRoutes);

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