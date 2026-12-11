import { app } from "./app.js";
import { env } from "./config/env.js";

app.listen(env.port, () => {
  console.log(`Evento360 backend listening on port ${env.port}`);
  if (env.resendApiKey && env.resendFromEmail) {
    console.log(
      `Resend email enabled (from: ${env.resendFromEmail}, publicAppUrl: ${env.publicAppUrl})`,
    );
  } else if (env.resendApiKey || env.resendFromEmail) {
    console.warn(
      "Resend email configuration incomplete: set both RESEND_API_KEY and RESEND_FROM_EMAIL",
    );
  } else {
    console.log(
      "Resend email disabled (RESEND_API_KEY and RESEND_FROM_EMAIL not set)",
    );
  }
});
