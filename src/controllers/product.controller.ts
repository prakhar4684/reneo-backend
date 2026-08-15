import { Request, Response } from "express";
import { supabase } from "../config/superbase.js";

export const createProduct = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json({
        message: "Seller access required",
      });
    }

    const {
      store_id,
      name,
      description,
      category,
      price,
      quantity,
    } = req.body;

    if (
      !store_id ||
      !name ||
      !category ||
      price === undefined ||
      quantity === undefined
    ) {
      return res.status(400).json({
        message:
          "store_id, name, category, price and quantity are required",
      });
    }

    if (Number(price) < 0) {
      return res.status(400).json({
        message: "Price cannot be negative",
      });
    }

    if (Number(quantity) < 0) {
      return res.status(400).json({
        message: "Quantity cannot be negative",
      });
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id")
      .eq("id", store_id)
      .eq("seller_id", req.user.id)
      .single();

    if (storeError || !store) {
      return res.status(403).json({
        message: "You can only manage your own store",
      });
    }

    const { data: product, error: productError } = await supabase
      .from("products")
      .insert({
        store_id,
        name,
        description,
        category,
        price,
      })
      .select()
      .single();

    if (productError) {
      return res.status(400).json({
        message: productError.message,
      });
    }

    const { error: inventoryError } = await supabase
      .from("inventory")
      .insert({
        product_id: product.id,
        quantity,
      });

    if (inventoryError) {
      await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      return res.status(500).json({
        message: inventoryError.message,
      });
    }

    return res.status(201).json({
      message: "Product created successfully",
      product,
      quantity,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getProducts = async (
  req: Request,
  res: Response
) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const category =
      typeof req.query.category === "string"
        ? req.query.category.trim()
        : "";

    const minPriceRaw =
      typeof req.query.min_price === "string"
        ? req.query.min_price
        : undefined;

    const maxPriceRaw =
      typeof req.query.max_price === "string"
        ? req.query.max_price
        : undefined;

    const minPrice =
      minPriceRaw !== undefined &&
      minPriceRaw.trim() !== ""
        ? Number(minPriceRaw)
        : undefined;

    const maxPrice =
      maxPriceRaw !== undefined &&
      maxPriceRaw.trim() !== ""
        ? Number(maxPriceRaw)
        : undefined;

    if (
      minPrice !== undefined &&
      (!Number.isFinite(minPrice) || minPrice < 0)
    ) {
      return res.status(400).json({
        message: "min_price must be a valid non-negative number",
      });
    }

    if (
      maxPrice !== undefined &&
      (!Number.isFinite(maxPrice) || maxPrice < 0)
    ) {
      return res.status(400).json({
        message: "max_price must be a valid non-negative number",
      });
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      return res.status(400).json({
        message: "min_price cannot be greater than max_price",
      });
    }

    let availability: boolean | undefined;

    if (typeof req.query.available === "string") {
      if (
        req.query.available === "true" ||
        req.query.available === "1"
      ) {
        availability = true;
      } else if (
        req.query.available === "false" ||
        req.query.available === "0"
      ) {
        availability = false;
      } else {
        return res.status(400).json({
          message: "available must be true, false, 1 or 0",
        });
      }
    }

    const pageRaw =
      typeof req.query.page === "string"
        ? Number(req.query.page)
        : 1;

    const limitRaw =
      typeof req.query.limit === "string"
        ? Number(req.query.limit)
        : 10;

    if (!Number.isInteger(pageRaw) || pageRaw < 1) {
      return res.status(400).json({
        message: "page must be a positive integer",
      });
    }

    if (
      !Number.isInteger(limitRaw) ||
      limitRaw < 1 ||
      limitRaw > 100
    ) {
      return res.status(400).json({
        message: "limit must be between 1 and 100",
      });
    }

    const page = pageRaw;
    const limit = limitRaw;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const sort =
      typeof req.query.sort === "string"
        ? req.query.sort
        : "newest";

    const allowedSorts = [
      "price_asc",
      "price_desc",
      "name_asc",
      "name_desc",
      "newest",
      "oldest",
    ];

    if (!allowedSorts.includes(sort)) {
      return res.status(400).json({
        message: `Invalid sort. Allowed values: ${allowedSorts.join(", ")}`,
      });
    }

    const inventorySelect =
      availability !== undefined
        ? `
          inventory!inner (
            quantity
          )
        `
        : `
          inventory (
            quantity
          )
        `;

    let query = supabase
      .from("products")
      .select(
        `
        id,
        store_id,
        name,
        description,
        category,
        price,
        is_active,
        created_at,
        updated_at,
        ${inventorySelect}
        `,
        {
          count: "exact",
        }
      )
      .eq("is_active", true);

    if (search) {
      query = query.ilike("name", `%${search}%`);
    }

    if (category) {
      query = query.eq("category", category);
    }

    if (minPrice !== undefined) {
      query = query.gte("price", minPrice);
    }

    if (maxPrice !== undefined) {
      query = query.lte("price", maxPrice);
    }

    if (availability === true) {
      query = query.gt("inventory.quantity", 0);
    }

    if (availability === false) {
      query = query.eq("inventory.quantity", 0);
    }

    switch (sort) {
      case "price_asc":
        query = query.order("price", { ascending: true });
        break;

      case "price_desc":
        query = query.order("price", { ascending: false });
        break;

      case "name_asc":
        query = query.order("name", { ascending: true });
        break;

      case "name_desc":
        query = query.order("name", { ascending: false });
        break;

      case "oldest":
        query = query.order("created_at", { ascending: true });
        break;

      case "newest":
      default:
        query = query.order("created_at", { ascending: false });
        break;
    }

    const {
      data: products,
      error,
      count,
    } = await query.range(from, to);

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(200).json({
      products,
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
      filters: {
        search: search || null,
        category: category || null,
        min_price: minPrice ?? null,
        max_price: maxPrice ?? null,
        available:
          availability !== undefined
            ? availability
            : null,
        sort,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getProductById = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    const { data: product, error } = await supabase
      .from("products")
      .select(`
        *,
        inventory (
          quantity
        ),
        stores (
          id,
          name
        )
      `)
      .eq("id", id)
      .eq("is_active", true)
      .single();

    if (error || !product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    return res.status(200).json({
      product,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const updateProduct = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json({
        message: "Seller access required",
      });
    }

    const { id } = req.params;
    const {
      name,
      description,
      category,
      price,
    } = req.body;

    const { data: product, error: productError } =
      await supabase
        .from("products")
        .select(`
          id,
          stores!inner (
            seller_id
          )
        `)
        .eq("id", id)
        .eq("stores.seller_id", req.user.id)
        .single();

    if (productError || !product) {
      return res.status(404).json({
        message: "Product not found or you don't own it",
      });
    }

    if (price !== undefined && Number(price) < 0) {
      return res.status(400).json({
        message: "Price cannot be negative",
      });
    }

    const updates: {
      name?: string;
      description?: string;
      category?: string;
      price?: number;
      updated_at?: string;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) {
      updates.name = name;
    }

    if (description !== undefined) {
      updates.description = description;
    }

    if (category !== undefined) {
      updates.category = category;
    }

    if (price !== undefined) {
      updates.price = Number(price);
    }

    const {
      data: updatedProduct,
      error,
    } = await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(200).json({
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const deleteProduct = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json({
        message: "Seller access required",
      });
    }

    const { id } = req.params;

    const {
      data: product,
      error: findError,
    } = await supabase
      .from("products")
      .select(`
        id,
        stores!inner (
          seller_id
        )
      `)
      .eq("id", id)
      .eq("stores.seller_id", req.user.id)
      .single();

    if (findError || !product) {
      return res.status(404).json({
        message: "Product not found or you don't own it",
      });
    }

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(200).json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};