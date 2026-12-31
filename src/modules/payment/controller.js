import {
  handlePaymentFailOrCancel,
  handlePaymentSuccess,
  listBuyerPayments,
} from "./service.js";

export async function paymentSuccessCallback(req, res) {
  try {
    const redirectUrl = await handlePaymentSuccess(req.params.tranId, req.body);
    res.redirect(303, redirectUrl);
  } catch (error) {
    console.error("Payment success error:", error);
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
    res.redirect(303, `${clientUrl}/payment/fail?tranId=${encodeURIComponent(req.params.tranId)}`);
  }
}

export async function paymentFailCallback(req, res) {
  try {
    const redirectUrl = await handlePaymentFailOrCancel(req.params.tranId, "FAILED", req.body);
    res.redirect(303, redirectUrl);
  } catch (error) {
    console.error("Payment fail callback error:", error);
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
    res.redirect(303, `${clientUrl}/payment/fail`);
  }
}

export async function paymentCancelCallback(req, res) {
  try {
    const redirectUrl = await handlePaymentFailOrCancel(req.params.tranId, "CANCELLED", req.body);
    res.redirect(303, redirectUrl);
  } catch (error) {
    console.error("Payment cancel callback error:", error);
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
    res.redirect(303, `${clientUrl}/payment/cancel`);
  }
}

export async function getMyPayments(req, res) {
  try {
    const payments = await listBuyerPayments(req.dbUser.email);
    res.status(200).json(payments);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch payment history", error: error.message });
  }
}
