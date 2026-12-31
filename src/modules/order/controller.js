import {
  createPreOrderAndInitPayment,
  getOrderByTranId,
  listBuyerOrders,
} from "./service.js";

export async function placeOrder(req, res) {
  try {
    const result = await createPreOrderAndInitPayment(req.body || {}, req.dbUser, req);
    res.status(201).json(result);
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
}

export async function getMyOrders(req, res) {
  try {
    const orders = await listBuyerOrders(req.dbUser.email, req.query.status);
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
}

export async function getOrderByTransaction(req, res) {
  try {
    const order = await getOrderByTranId(
      req.params.tranId,
      req.dbUser.email,
      req.dbUser.role
    );
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(200).json(order);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
}
