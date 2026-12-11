import { env } from "../config/env.js";
import {
  IntegrationError,
  normalizeIntegrationRequestError,
} from "./integration-error.js";

const resendEmailsEndpoint = "https://api.resend.com/emails";
const resendTimeoutMs = 5_000;

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character] ?? character,
  );
}

export function buildPasswordResetUrl(
  token: string,
  profile: "organizer" | "participant",
  publicAppUrl = env.publicAppUrl,
): string {
  const baseUrl = publicAppUrl.replace(/\/+$/, "");
  return `${baseUrl}/reset-password/${profile}/${encodeURIComponent(token)}`;
}

export async function sendPasswordResetEmail(input: {
  email: string;
  name: string;
  token: string;
  profile: "organizer" | "participant";
}): Promise<void> {
  const { resendApiKey, resendFromEmail } = env;
  if (!resendApiKey && !resendFromEmail) {
    return;
  }
  if (!resendApiKey || !resendFromEmail) {
    throw new IntegrationError("CONFIGURATION_INCOMPLETE");
  }

  const resetUrl = buildPasswordResetUrl(input.token, input.profile);
  let response: Response;
  try {
    response = await fetch(resendEmailsEndpoint, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resendFromEmail,
        to: input.email,
        subject: "Redefinição de senha — Evento360",
        html: `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Redefinição de senha — Evento360</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;color:#334155;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:#f1f5f9;padding:32px 14px;">
      <tr>
        <td align="center">
          <div style="width:100%;max-width:600px;margin:0 auto;overflow:hidden;border-radius:24px;background-color:#ffffff;border:1px solid #e2e8f0;text-align:left;">
            <div style="padding:18px 32px;background-color:#ffffff;border-bottom:1px solid #e2e8f0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-size:21px;font-weight:800;letter-spacing:-0.03em;color:#0b3b60;">
                    Evento<span style="color:#169ba5;">360</span>
                  </td>
                  <td align="right" style="font-size:12px;font-weight:700;color:#64748b;">
                    Petrolina e região
                  </td>
                </tr>
              </table>
            </div>
            <div style="padding:34px 32px 32px;background-color:#0b3b60;background-image:linear-gradient(118deg,#082e4b 0%,#0b3b60 54%,#167f91 100%);color:#ffffff;">
              <p style="margin:0 0 12px;font-size:11px;font-weight:800;letter-spacing:0.13em;text-transform:uppercase;color:#9cece5;">
                &#10022; SEGURANÇA DA CONTA
              </p>
              <h1 style="margin:0;font-size:30px;font-weight:800;line-height:1.15;letter-spacing:-0.03em;color:#ffffff;">
                Redefina sua <span style="color:#eab308;">senha.</span>
              </h1>
            </div>
            <div style="padding:32px;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#334155;">
                Olá, <strong style="color:#0f172a;">${escapeHtml(input.name)}</strong>!
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#334155;">
                Recebemos uma solicitação para redefinir a senha da sua conta <strong>Evento360</strong>. Clique no botão abaixo para escolher uma nova senha. Por segurança, o link expira em <strong>30 minutos</strong> e só pode ser usado uma vez.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 26px;">
                <tr>
                  <td>
                    <a href="${escapeHtml(resetUrl)}" style="display:inline-block;border-radius:12px;padding:14px 26px;background-color:#eab308;color:#3a2a09;font-size:15px;font-weight:800;text-decoration:none;">Criar nova senha</a>
                  </td>
                </tr>
              </table>
              <div style="padding:16px 18px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                  Se você não solicitou esta alteração, pode ignorar este e-mail com tranquilidade — sua senha atual continuará funcionando normalmente.
                </p>
              </div>
            </div>
            <div style="padding:24px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6;text-align:center;">
              <p style="margin:0;font-weight:700;color:#0b3b60;">Evento<span style="color:#169ba5;">360</span> • Vale do São Francisco</p>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      }),
      signal: AbortSignal.timeout(resendTimeoutMs),
    });
  } catch (error) {
    throw normalizeIntegrationRequestError(error);
  }

  try {
    await response.body?.cancel();
  } catch {
    // The status code is authoritative for this best-effort notification.
  }

  if (!response.ok) {
    throw new IntegrationError("HTTP_ERROR", response.status);
  }
}
