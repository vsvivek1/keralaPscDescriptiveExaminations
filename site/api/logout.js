import { clearSession, route } from "./_lib.js";

export default route(["POST"], async (_req, res) => {
  clearSession(res);
  return { ok: true };
});
