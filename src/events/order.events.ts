import { EventEmitter } from "events";

export const orderEvents = new EventEmitter();

export type OrderCreatedPayload = {
  orderId: string;
  customerId: string;
  sellerIds: string[];
  totalAmount: number;
};

orderEvents.on(
  "ORDER_CREATED",
  async (payload: OrderCreatedPayload) => {
    try {
      console.log(
        JSON.stringify({
          event: "ORDER_CREATED",
          order_id: payload.orderId,
          customer_id: payload.customerId,
          seller_ids: payload.sellerIds,
          total_amount: payload.totalAmount,
        })
      );
    } catch (error) {
      console.error(
        "ORDER_CREATED notification failed:",
        error
      );
    }
  }
);