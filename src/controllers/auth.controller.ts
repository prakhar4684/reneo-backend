import { Request, Response } from "express";
import { supabase } from "../config/superbase";

export const sellerSignup = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password, full_name } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({
        message: "email, password and full_name are required",
      });
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (!data.user) {
      return res.status(400).json({
        message: "User creation failed",
      });
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: data.user.id,
        full_name,
        role: "SELLER",
      });

    if (profileError) {
      return res.status(500).json({
        message: profileError.message,
      });
    }

    return res.status(201).json({
      message: "Seller created successfully",
      user_id: data.user.id,
    });

  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


export const login = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "email and password are required",
      });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(401).json({
        message: error.message,
      });
    }

    return res.status(200).json({
      message: "Login successful",
      access_token: data.session?.access_token,
      refresh_token: data.session?.refresh_token,
      user: data.user,
    });

  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};



export const customerSignup = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password, full_name } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({
        message: "email, password and full_name are required",
      });
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (!data.user) {
      return res.status(400).json({
        message: "User creation failed",
      });
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: data.user.id,
        full_name,
        role: "CUSTOMER",
      });

    if (profileError) {
      return res.status(500).json({
        message: profileError.message,
      });
    }

    return res.status(201).json({
      message: "Customer created successfully",
      user_id: data.user.id,
    });

  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};