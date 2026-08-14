declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email?: string | undefined;
        role: "SELLER" | "CUSTOMER";
      };
    }
  }
}

export {};