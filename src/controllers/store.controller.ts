import { Request, Response } from "express";
import { supabase } from "../config/superbase.js";

export const createStore = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json({
        message: "Seller access required",
      });
    }

    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        message: "Store name is required",
      });
    }

    const { data: store, error } = await supabase
      .from("stores")
      .insert({
        seller_id: req.user.id,
        name,
        description,
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(201).json({
      message: "Store created successfully",
      store,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getStores = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json({
        message: "Seller access required",
      });
    }

    const { data: stores, error } = await supabase
      .from("stores")
      .select("*")
      .eq("seller_id", req.user.id);

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(200).json({
      stores,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getStoreById = async (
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

    const { data: store, error } = await supabase
      .from("stores")
      .select("*")
      .eq("id", id)
      .eq("seller_id", req.user.id)
      .single();

    if (error || !store) {
      return res.status(404).json({
        message: "Store not found",
      });
    }

    return res.status(200).json({
      store,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


export const updateStore = async (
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
    const { name, description } = req.body;

    if (!name && description === undefined) {
      return res.status(400).json({
        message: "Nothing to update",
      });
    }

    const updates: {
      name?: string;
      description?: string;
      updated_at: string;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (name) {
      updates.name = name;
    }

    if (description !== undefined) {
      updates.description = description;
    }

    const { data: store, error } = await supabase
      .from("stores")
      .update(updates)
      .eq("id", id)
      .eq("seller_id", req.user.id)
      .select()
      .single();

    if (error || !store) {
      return res.status(404).json({
        message: "Store not found",
      });
    }

    return res.status(200).json({
      message: "Store updated successfully",
      store,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


export const deleteStore = async (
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

    const { data: store, error: findError } = await supabase
      .from("stores")
      .select("id")
      .eq("id", id)
      .eq("seller_id", req.user.id)
      .single();

    if (findError || !store) {
      return res.status(404).json({
        message: "Store not found",
      });
    }

    const { error } = await supabase
      .from("stores")
      .delete()
      .eq("id", id)
      .eq("seller_id", req.user.id);

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(200).json({
      message: "Store deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};