import { forPlan, HttpError, loadCourse, route, sessionEmail, tierOf, validSlug } from "./_lib.js";

/** One exam's course, with only what the learner's plan includes. */
export default route(["GET"], async (req) => {
  const slug = req.query.slug;
  if (!(await validSlug(slug))) throw new HttpError(404, "No such exam.");
  const email = sessionEmail(req);
  const tier = email ? await tierOf(email, slug).catch((e) => (console.error("mains: tier", e.message), null)) : null;
  return { ...forPlan(await loadCourse(slug), tier), tier };
});
