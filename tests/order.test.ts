import request from "supertest";
import app from "../src/server";
import { supabase } from "../src/config/superbase.js";

let customerToken: string;
let sellerToken: string;
let sellerBToken: string;

beforeAll(async () => {
  const customerLogin = await supabase.auth.signInWithPassword({
    email: "customer2@test.com",
    password: process.env.CUSTOMER_PASSWORD!
  });

  if (customerLogin.error || !customerLogin.data.session) {
    throw new Error(
      `Customer login failed: ${
        customerLogin.error?.message || "No session"
      }`
    );
  }

  customerToken = customerLogin.data.session.access_token;

  const sellerLogin = await supabase.auth.signInWithPassword({
    email: "seller1@test.com",
    password: process.env.SELLER_PASSWORD!
  });

  if (sellerLogin.error || !sellerLogin.data.session) {
    throw new Error(
      `Seller login failed: ${
        sellerLogin.error?.message || "No session"
      }`
    );
  }

  sellerToken = sellerLogin.data.session.access_token;

  const sellerBLogin = await supabase.auth.signInWithPassword({
    email: "seller2@test.com",
    password: process.env.SELLER_B_PASSWORD!
  });

  if (sellerBLogin.error || !sellerBLogin.data.session) {
    throw new Error(
      `Seller B login failed: ${
        sellerBLogin.error?.message || "No session"
      }`
    );
  }

  sellerBToken = sellerBLogin.data.session.access_token;
});