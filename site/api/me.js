import { charge, LABEL, plansOf, pricesFor, route, sessionEmail, TIERS, validSlug } from "./_lib.js";

/**
 * Who is signed in and their plan on each exam. With ?slug=, also the plans on
 * sale for that exam and what each costs this learner now (the difference for an upgrade).
 */
export default route(["GET"], async (req) => {
  const email = sessionEmail(req);
  const plans = email ? await plansOf(email).catch((e) => (console.error("mains: plans", e.message), {})) : {};
  const slug = req.query.slug;
  if (!(await validSlug(slug))) return { email, plans };
  const prices = pricesFor(slug);
  const owned = plans[slug] || null;
  const onSale = TIERS.map((tier) => ({ tier, label: LABEL[tier], price: prices[tier], pay: charge(prices, owned, tier) })).filter((p) => p.pay != null);
  return { email, plans, slug, tier: owned, prices, onSale };
});
