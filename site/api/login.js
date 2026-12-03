import { body, googleEmail, route, setSession } from "./_lib.js";

/** Google sign-in: check the ID token and keep the email in a signed cookie. */
export default route(["POST"], async (req, res) => {
  const email = await googleEmail(body(req).credential);
  setSession(res, email);
  return { email };
});
