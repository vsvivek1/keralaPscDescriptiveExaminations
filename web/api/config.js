import { paymentsReady, route } from "./_lib.js";

/** What the page needs to start sign-in and payments. */
export default route(["GET"], async () => ({
  googleClientId: process.env.GOOGLE_CLIENT_ID || null,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
  paymentsReady: paymentsReady(),
}));
