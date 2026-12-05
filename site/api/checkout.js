import { body, charge, createOrder, db, ensureSchema, HttpError, isTier, LABEL, paymentsReady, pricesFor, route, sessionEmail, tierOf, validSlug } from "./_lib.js";

/**
 * Start paying for a course ({ slug, tier: "premium" }). The price (₹299) is
 * worked out here, never taken from the browser. The order is saved first, so
 * the payment can only open this plan for this learner.
 */
export default route(["POST"], async (req) => {
  const email = sessionEmail(req);
  if (!email) throw new HttpError(401, "Please sign in first.");
  if (!paymentsReady()) throw new HttpError(503, "Payments open soon.");
  const { slug, tier } = body(req);
  if (!(await validSlug(slug)) || !isTier(tier)) throw new HttpError(400, "Pick a plan.");
  const owned = await tierOf(email, slug);
  const rupees = charge(pricesFor(slug), owned, tier);
  if (rupees == null) throw new HttpError(400, owned === "premium" ? "You already have this course." : "Pick a plan.");
  const amount = rupees * 100;
  const order = await createOrder({
    amount,
    currency: "INR",
    receipt: `mains-${Date.now().toString(36)}`,
    notes: { product: `mains:${slug}:${tier}`, app: "mains", slug, tier, email },
  });
  await ensureSchema();
  await db().query("insert into mains_orders (order_id, email, slug, tier, amount_paise) values ($1, $2, $3, $4, $5)", [order.id, email, slug, tier, amount]);
  return {
    keyId: process.env.RAZORPAY_KEY_ID,
    orderId: order.id,
    amount,
    currency: "INR",
    email,
    description: `${LABEL[tier]} · one-time`,
  };
});
