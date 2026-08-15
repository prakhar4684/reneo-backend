import { Request, Response } from "express";
import { supabase } from "../config/superbase.js";
import {
  orderEvents,
  OrderCreatedPayload,
} from "../events/order.events.js";

export const createOrder = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        message: "Customer access required",
      });
    }

    const { items, idempotency_key } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order must contain at least one item",
      });
    }

    if (
      !idempotency_key ||
      typeof idempotency_key !== "string" ||
      idempotency_key.trim().length === 0
    ) {
      return res.status(400).json({
        message: "idempotency_key is required",
      });
    }

    for (const item of items) {
      if (
        !item ||
        typeof item.product_id !== "string" ||
        item.product_id.trim().length === 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return res.status(400).json({
          message:
            "Each item must have product_id and positive integer quantity",
        });
      }
    }

    const { data, error } = await supabase.rpc(
      "create_order_atomic",
      {
        p_customer_id: req.user.id,
        p_items: items,
        p_idempotency_key: idempotency_key.trim(),
      }
    );

    if (error) {
      console.error("Create order RPC error:", error);

      const errorMessage = error.message.toLowerCase();

      if (
        errorMessage.includes("insufficient stock") ||
        errorMessage.includes("out of stock")
      ) {
        return res.status(409).json({
          message: "Insufficient stock",
        });
      }

      if (
        errorMessage.includes("product") &&
        errorMessage.includes("not found")
      ) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      if (errorMessage.includes("unavailable")) {
        return res.status(409).json({
          message: "Product is unavailable",
        });
      }

      if (
        errorMessage.includes("quantity") ||
        errorMessage.includes("order must contain")
      ) {
        return res.status(400).json({
          message: error.message,
        });
      }

      return res.status(500).json({
        message: "Unable to create order",
      });
    }

    if (data?.already_created) {
      return res.status(200).json({
        message: "Order already created",
        order: data,
      });
    }

    const orderId = data?.id;

    if (orderId) {
      const { data: orderDetails, error: orderDetailsError } =
        await supabase
          .from("orders")
          .select(`
            id,
            customer_id,
            total_amount,
            order_items (
              product_id,
              products (
                stores (
                  seller_id
                )
              )
            )
          `)
          .eq("id", orderId)
          .single();

      if (!orderDetailsError && orderDetails) {
        const sellerIds = new Set<string>();

        for (const item of orderDetails.order_items ?? []) {
          const products = Array.isArray(item.products)
            ? item.products
            : item.products
              ? [item.products]
              : [];

          for (const product of products) {
            const stores = Array.isArray(product.stores)
              ? product.stores
              : product.stores
                ? [product.stores]
                : [];

            for (const store of stores) {
              if (store?.seller_id) {
                sellerIds.add(store.seller_id);
              }
            }
          }
        }

        const eventPayload: OrderCreatedPayload = {
          orderId: orderDetails.id,
          customerId: orderDetails.customer_id,
          sellerIds: Array.from(sellerIds),
          totalAmount: Number(orderDetails.total_amount),
        };

        orderEvents.emit(
          "ORDER_CREATED",
          eventPayload
        );
      } else {
        console.error(
          "Unable to prepare ORDER_CREATED event:",
          orderDetailsError?.message
        );
      }
    }

    return res.status(201).json({
      message: "Order placed successfully",
      order: data,
    });
  } catch (error) {
    console.error("Create order error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getOrders = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        message: "Customer access required",
      });
    }

    const { data: orders, error } = await supabase
      .from("orders")
      .select(`
        *,
        order_items (
          id,
          product_id,
          quantity,
          unit_price,
          subtotal
        )
      `)
      .eq("customer_id", req.user.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error("Get orders error:", error);

      return res.status(500).json({
        message: "Unable to fetch orders",
      });
    }

    return res.status(200).json({
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getOrderById = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        message: "Customer access required",
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        message: "Order id is required",
      });
    }

    const { data: order, error } = await supabase
      .from("orders")
      .select(`
        *,
        order_items (
          id,
          product_id,
          quantity,
          unit_price,
          subtotal
        )
      `)
      .eq("id", id)
      .eq("customer_id", req.user.id)
      .single();

    if (error || !order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    return res.status(200).json({
      order,
    });
  } catch (error) {
    console.error("Get order error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};