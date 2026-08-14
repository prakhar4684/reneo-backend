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
        message: "store_id, name, category, price and quantity are required",
      });
    }

    // Check whether this store belongs to logged-in seller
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

    // Create product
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

    // Create inventory
    const { error: inventoryError } = await supabase
      .from("inventory")
      .insert({
        product_id: product.id,
        quantity,
      });

    if (inventoryError) {
      // Remove product if inventory creation fails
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

    const page = Math.max(
      Number(req.query.page) || 1,
      1
    );

    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("products")
      .select(
        `
        *,
        inventory (
          quantity
        )
        `,
        { count: "exact" }
      )
      .eq("is_active", true);

    if (search) {
      query = query.ilike("name", `%${search}%`);
    }

    if (category) {
      query = query.eq("category", category);
    }

    const {
      data: products,
      error,
      count,
    } = await query
      .range(from, to)
      .order("created_at", { ascending: false });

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
    const { name, description, category, price } = req.body;

    const { data: product, error: productError } = await supabase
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

    const updates: {
      name?: string;
      description?: string;
      category?: string;
      price?: number;
      updated_at?: string;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;
    if (price !== undefined) updates.price = price;

    const { data: updatedProduct, error } = await supabase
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

    const { data: product, error: findError } = await supabase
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
