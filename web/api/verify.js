import { body, db, ensureSchema, HttpError, recordOrder, route, sessionEmail, signatureValid } from "./_lib.js";

/** Razorpay Checkout's success handler posts here: check the signature, then save the plan. */
export default route(["POST"], async (req) => {
  const email = sessionEmail(req);
  if (!email) throw new HttpError(401, "Please sign in.");
  const b = body(req);
  if (!signatureValid(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) throw new HttpError(400, "Payment could not be verified.");
  await ensureSchema();
  const { rows } = await db().query("select email from mains_orders where order_id = $1", [b.razorpay_order_id]);
  if (rows[0]?.email !== email) throw new HttpError(400, "Payment could not be verified.");
  if (!(await recordOrder(b.razorpay_order_id))) throw new HttpError(502, "Payment received but not confirmed yet. Refresh in a minute.");
  return { paid: true };
});
