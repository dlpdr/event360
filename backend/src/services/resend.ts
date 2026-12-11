import { Resend } from "resend";
import { env } from "../config/env.js";
import type { CreatedRegistration } from "../domain/registrations.js";
import {
  IntegrationError,
  normalizeIntegrationRequestError,
} from "./integration-error.js";

const resend = new Resend(env.resendApiKey || "re_placeholder");
export { resend };

const RESEND_EMAILS_ENDPOINT = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = 5_000;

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

function registrationUrl(
  publicAppUrl: string,
  path: string,
  value: string,
): string {
  const baseUrl = publicAppUrl.replace(/\/+$/, "");
  return `${baseUrl}/${path}/${encodeURIComponent(value)}`;
}

export function buildRegistrationConfirmationEmail(
  created: CreatedRegistration,
  publicAppUrl = env.publicAppUrl,
): { subject: string; html: string } {
  const { event, registration } = created;
  const confirmationUrl = registrationUrl(
    publicAppUrl,
    "registration",
    registration.confirmationCode,
  );
  const cancellationUrl = registrationUrl(
    publicAppUrl,
    "registration/cancel",
    registration.cancellationToken,
  );
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(event.date);

  return {
    subject: `Inscrição confirmada — ${event.name}`,
    html: `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Inscrição confirmada — ${escapeHtml(event.name)}</title>
    <style>
      body { margin: 0; padding: 0; background-color: #f1f5f9; color: #334155; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
      .shell { width: 100%; background-color: #f1f5f9; padding: 32px 14px; }
      .card { width: 100%; max-width: 600px; margin: 0 auto; overflow: hidden; border-radius: 24px; background-color: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 12px 32px rgba(8, 46, 75, 0.10); }
      .topbar { padding: 18px 32px; background-color: #ffffff; border-bottom: 1px solid #e2e8f0; }
      .hero { padding: 34px 32px 32px; background-color: #0b3b60; background-image: linear-gradient(118deg, #082e4b 0%, #0b3b60 54%, #167f91 100%); color: #ffffff; }
      .content { padding: 32px; }
      .button { display: inline-block; border-radius: 12px; padding: 14px 26px; background-color: #eab308; color: #3a2a09 !important; font-size: 15px; font-weight: 800; text-decoration: none; }
      .footer { padding: 24px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; line-height: 1.6; text-align: center; }
      @media only screen and (max-width: 620px) {
        .shell { padding: 0; }
        .card { border-radius: 0; border-left: 0; border-right: 0; }
        .topbar, .hero, .content, .footer { padding-left: 20px !important; padding-right: 20px !important; }
        .button { display: block !important; text-align: center !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;color:#334155;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="shell" style="width:100%;background-color:#f1f5f9;padding:32px 14px;">
      <tr>
        <td align="center">
          <div class="card" style="width:100%;max-width:600px;margin:0 auto;overflow:hidden;border-radius:24px;background-color:#ffffff;border:1px solid #e2e8f0;text-align:left;">
            <div class="topbar" style="padding:18px 32px;background-color:#ffffff;border-bottom:1px solid #e2e8f0;">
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
            <div class="hero" style="padding:34px 32px 32px;background-color:#0b3b60;background-image:linear-gradient(118deg,#082e4b 0%,#0b3b60 54%,#167f91 100%);color:#ffffff;">
              <p style="margin:0 0 12px;font-size:11px;font-weight:800;letter-spacing:0.13em;text-transform:uppercase;color:#9cece5;">
                &#10022; FEITO PARA O VALE DO SÃO FRANCISCO
              </p>
              <h1 style="margin:0 0 16px;font-size:30px;font-weight:800;line-height:1.15;letter-spacing:-0.03em;color:#ffffff;">
                Sua inscrição está <span style="color:#eab308;">confirmada.</span>
              </h1>
              <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#dcfce7;color:#166534;font-size:12px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">
                Confirmada
              </span>
            </div>
            <div class="content" style="padding:32px;">
              <p style="margin:0 0 22px;font-size:16px;line-height:1.65;color:#334155;">
                Olá, <strong style="color:#0f172a;">${escapeHtml(registration.participantName)}</strong>! Sua vaga foi reservada com sucesso. Confira abaixo os detalhes da sua participação:
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin:0 0 26px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Evento</span>
                    <span style="font-size:16px;font-weight:700;color:#0f172a;">${escapeHtml(event.name)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Data</span>
                    <time datetime="${escapeHtml(event.date.toISOString())}" style="font-size:15px;font-weight:600;color:#334155;">${escapeHtml(formattedDate)}</time>
                  </td>
                </tr>
                <tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Local</span>
                    <span style="font-size:15px;font-weight:600;color:#334155;">${escapeHtml(event.location)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 20px;background-color:#ecfeff;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#0b3b60;">Código de confirmação</span>
                    <span style="font-family:Consolas,Monaco,'Courier New',monospace;font-size:20px;font-weight:800;letter-spacing:0.1em;color:#082e4b;">${escapeHtml(registration.confirmationCode)}</span>
                  </td>
                </tr>
              </table>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
                <tr>
                  <td>
                    <a class="button" href="${escapeHtml(confirmationUrl)}" style="display:inline-block;border-radius:12px;padding:14px 26px;background-color:#eab308;color:#3a2a09;font-size:15px;font-weight:800;text-decoration:none;">Ver minha inscrição</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                Não poderá participar? <a href="${escapeHtml(cancellationUrl)}" style="color:#0b3b60;font-weight:700;text-decoration:underline;">Cancelar inscrição</a>
              </p>
            </div>
            <div class="footer" style="padding:24px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6;text-align:center;">
              <p style="margin:0 0 6px;font-weight:700;color:#0b3b60;">Evento<span style="color:#169ba5;">360</span> • Vale do São Francisco</p>
              <p style="margin:0;">Guarde este e-mail para consultar os dados da sua inscrição.</p>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}

export function buildWaitlistEmail(
  created: CreatedRegistration,
  publicAppUrl = env.publicAppUrl,
): { subject: string; html: string } {
  const { event, registration } = created;
  const confirmationUrl = registrationUrl(
    publicAppUrl,
    "registration",
    registration.confirmationCode,
  );
  const cancellationUrl = registrationUrl(
    publicAppUrl,
    "registration/cancel",
    registration.cancellationToken,
  );
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(event.date);
  const position = registration.waitlistPosition
    ? `<tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;background-color:#fefce8;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#854d0e;">Sua posição na fila</span>
                    <span style="font-size:18px;font-weight:800;color:#854d0e;">${registration.waitlistPosition}º</span>
                  </td>
                </tr>`
    : "";

  return {
    subject: `Você está na lista de espera — ${event.name}`,
    html: `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Lista de espera — ${escapeHtml(event.name)}</title>
    <style>
      body { margin: 0; padding: 0; background-color: #f1f5f9; color: #334155; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
      .shell { width: 100%; background-color: #f1f5f9; padding: 32px 14px; }
      .card { width: 100%; max-width: 600px; margin: 0 auto; overflow: hidden; border-radius: 24px; background-color: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 12px 32px rgba(8, 46, 75, 0.10); }
      .button { display: inline-block; border-radius: 12px; padding: 14px 26px; background-color: #eab308; color: #3a2a09 !important; font-size: 15px; font-weight: 800; text-decoration: none; }
      @media only screen and (max-width: 620px) {
        .shell { padding: 0; }
        .card { border-radius: 0; border-left: 0; border-right: 0; }
        .button { display: block !important; text-align: center !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;color:#334155;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="shell" style="width:100%;background-color:#f1f5f9;padding:32px 14px;">
      <tr>
        <td align="center">
          <div class="card" style="width:100%;max-width:600px;margin:0 auto;overflow:hidden;border-radius:24px;background-color:#ffffff;border:1px solid #e2e8f0;text-align:left;">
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
                &#10022; FEITO PARA O VALE DO SÃO FRANCISCO
              </p>
              <h1 style="margin:0 0 16px;font-size:28px;font-weight:800;line-height:1.15;letter-spacing:-0.03em;color:#ffffff;">
                Você está na <span style="color:#eab308;">lista de espera.</span>
              </h1>
              <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#fef9c3;color:#854d0e;font-size:12px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">
                Lista de espera
              </span>
            </div>
            <div style="padding:32px;">
              <p style="margin:0 0 22px;font-size:16px;line-height:1.65;color:#334155;">
                Olá, <strong style="color:#0f172a;">${escapeHtml(registration.participantName)}</strong>! O evento está lotado no momento, mas guardamos seu lugar na fila. Se uma vaga abrir, sua participação será liberada automaticamente e enviaremos o ingresso por e-mail.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin:0 0 26px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Evento</span>
                    <span style="font-size:16px;font-weight:700;color:#0f172a;">${escapeHtml(event.name)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Data</span>
                    <span style="font-size:15px;font-weight:600;color:#334155;">${escapeHtml(formattedDate)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:15px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Local</span>
                    <span style="font-size:15px;font-weight:600;color:#334155;">${escapeHtml(event.location)}</span>
                  </td>
                </tr>
                ${position}
                <tr>
                  <td style="padding:16px 20px;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Código para consulta</span>
                    <span style="font-family:Consolas,Monaco,'Courier New',monospace;font-size:18px;font-weight:800;letter-spacing:0.08em;color:#082e4b;">${escapeHtml(registration.confirmationCode)}</span>
                  </td>
                </tr>
              </table>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
                <tr>
                  <td>
                    <a class="button" href="${escapeHtml(confirmationUrl)}" style="display:inline-block;border-radius:12px;padding:14px 26px;background-color:#eab308;color:#3a2a09;font-size:15px;font-weight:800;text-decoration:none;">Acompanhar minha posição</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                Não tem mais interesse? <a href="${escapeHtml(cancellationUrl)}" style="color:#0b3b60;font-weight:700;text-decoration:underline;">Sair da lista de espera</a>
              </p>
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
  };
}

export async function sendRegistrationConfirmationEmail(
  created: CreatedRegistration,
): Promise<void> {
  await postResendEmail(
    created.registration.participantEmail,
    buildRegistrationConfirmationEmail(created),
  );
}

export async function sendWaitlistEmail(
  created: CreatedRegistration,
): Promise<void> {
  await postResendEmail(
    created.registration.participantEmail,
    buildWaitlistEmail(created),
  );
}

async function postResendEmail(
  to: string,
  email: { subject: string; html: string },
): Promise<void> {
  const { resendApiKey, resendFromEmail } = env;

  if (!resendApiKey && !resendFromEmail) {
    return;
  }

  if (!resendApiKey || !resendFromEmail) {
    throw new IntegrationError("CONFIGURATION_INCOMPLETE");
  }

  let response: Response;

  try {
    response = await fetch(RESEND_EMAILS_ENDPOINT, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resendFromEmail,
        to,
        subject: email.subject,
        html: email.html,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });
  } catch (error) {
    throw normalizeIntegrationRequestError(error);
  }

  try {
    await response.body?.cancel();
  } catch {
    // The delivery result is determined by the HTTP status, not by body disposal.
  }

  if (!response.ok) {
    throw new IntegrationError("HTTP_ERROR", response.status);
  }
}

export interface SendTicketEmailParams {
  to: string;
  participantName: string;
  eventName: string;
  eventDate: Date;
  eventLocation: string;
  ticketCode: string;
  qrCode: string;
}

export type SendTicketEmailResult = {
  success: boolean;
  data?: unknown;
  error?: unknown;
};

export function buildTicketEmailHtml(
  participantName: string,
  eventName: string,
  eventDate: Date,
  eventLocation: string,
  ticketCode: string,
  qrCode: string,
): string {
  const safeParticipantName = escapeHtml(participantName);
  const safeEventName = escapeHtml(eventName);
  const safeEventLocation = escapeHtml(eventLocation);
  const safeTicketCode = escapeHtml(ticketCode);

  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(eventDate);

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Seu ingresso — ${safeEventName}</title>
    <style>
      body { margin: 0; padding: 0; background-color: #f1f5f9; color: #334155; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
      .shell { width: 100%; background-color: #f1f5f9; padding: 32px 14px; }
      .card { width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; box-shadow: 0 12px 32px rgba(8, 46, 75, 0.10); overflow: hidden; }
      .qr-code-img { display: block; width: 200px; height: 200px; }
      @media only screen and (max-width: 620px) {
        .shell { padding: 0; }
        .card { border-radius: 0; border-left: 0; border-right: 0; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;color:#334155;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="shell" style="width:100%;background-color:#f1f5f9;padding:32px 14px;">
      <tr>
        <td align="center">
          <div class="card" style="width:100%;max-width:600px;margin:0 auto;background-color:#ffffff;border-radius:24px;border:1px solid #e2e8f0;overflow:hidden;text-align:left;">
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
                &#10022; INGRESSO DIRETO NO CELULAR
              </p>
              <span style="display:inline-block;margin-bottom:14px;padding:6px 14px;border-radius:999px;background-color:#dcfce7;color:#166534;font-size:12px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">
                Inscrição Confirmada
              </span>
              <h1 style="margin:0 0 8px;font-size:28px;font-weight:800;line-height:1.18;letter-spacing:-0.03em;color:#ffffff;">
                ${safeEventName}
              </h1>
              <p style="margin:0;font-size:15px;color:#e2f4f6;">
                Apresente este ingresso no credenciamento.
              </p>
            </div>
            <div style="padding:32px;">
              <p style="margin:0 0 22px;font-size:16px;line-height:1.65;color:#334155;">
                Olá, <strong style="color:#0f172a;">${safeParticipantName}</strong>! Sua presença está confirmada. Aqui está o seu ingresso digital:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin:0 0 24px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="padding:14px 20px;border-bottom:1px solid #e2e8f0;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Quando</span>
                    <span style="font-size:15px;font-weight:600;color:#0f172a;">${escapeHtml(formattedDate)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 20px;">
                    <span style="display:block;margin-bottom:4px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#169ba5;">Onde</span>
                    <span style="font-size:15px;font-weight:600;color:#0f172a;">${safeEventLocation}</span>
                  </td>
                </tr>
              </table>

              <div style="padding:26px 20px;border:2px dashed #169ba5;border-radius:18px;text-align:center;margin-bottom:24px;background-color:#ecfeff;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:800;text-transform:uppercase;color:#0b3b60;letter-spacing:0.1em;">Código do Ingresso</p>
                <div style="margin:0 0 20px;font-family:Consolas,Monaco,'Courier New',monospace;font-size:24px;font-weight:800;letter-spacing:0.12em;color:#082e4b;text-transform:uppercase;">${safeTicketCode}</div>
                <div style="display:inline-block;padding:14px;background-color:#ffffff;border-radius:16px;border:1px solid #cbd5e1;margin-bottom:14px;">
                  <img src="${qrCode}" alt="QR Code do Ingresso" class="qr-code-img" width="200" height="200" style="display:block;width:200px;height:200px;" />
                </div>
                <p style="margin:0;font-size:13px;line-height:1.5;color:#334155;">Tenha este QR Code aberto na tela do celular (ou impresso) para validar seu acesso.</p>
              </div>

              <div style="padding:18px 20px;background-color:#f8fafc;border-radius:14px;border:1px solid #e2e8f0;">
                <h3 style="margin:0 0 10px;font-size:14px;font-weight:800;color:#0b3b60;">Orientações importantes</h3>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.55;color:#475569;"><strong style="color:#0f172a;">• Documento obrigatório:</strong> apresente um documento oficial com foto na portaria.</p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.55;color:#475569;"><strong style="color:#0f172a;">• Chegue cedo:</strong> recomendamos chegar com 15 minutos de antecedência.</p>
                <p style="margin:0;font-size:13px;line-height:1.55;color:#475569;"><strong style="color:#0f172a;">• Ingresso nominal:</strong> este ingresso é pessoal e intransferível.</p>
              </div>
            </div>
            <div style="background-color:#f8fafc;padding:26px 32px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="margin:0 0 6px;font-size:15px;font-weight:800;color:#0b3b60;">
                Evento<span style="color:#169ba5;">360</span>
              </p>
              <p style="margin:0 0 10px;font-size:12px;color:#64748b;">
                CNPJ: 67.182.903/0001-67
              </p>
              <p style="margin:0 0 14px;font-size:12px;color:#64748b;line-height:1.5;">
                Av. Monsenhor Ângelo Sampaio, 67 — São José, Petrolina - PE, 56302-290<br/>
                E-mail: <strong>suporte@evento360.com.br</strong> • WhatsApp: <strong>(87) 99999-9999</strong>
              </p>
              <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.45;">
                Você recebeu este e-mail porque realizou a inscrição em um evento gerenciado pela plataforma Evento360.<br/>
                © 2026 Evento360. Todos os direitos reservados.
              </p>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendTicketEmail(
  params: SendTicketEmailParams,
): Promise<SendTicketEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim() || env.resendApiKey;
  const from = process.env.RESEND_FROM_EMAIL?.trim() || env.resendFromEmail;

  if (!apiKey && !from) {
    return { success: false, error: "RESEND_NOT_CONFIGURED" };
  }

  if (!apiKey || !from) {
    const error = new IntegrationError("CONFIGURATION_INCOMPLETE");
    console.error(
      "Configuração incompleta do Resend ao enviar ingresso:",
      error.code,
    );
    return { success: false, error };
  }

  const {
    to,
    participantName,
    eventName,
    eventDate,
    eventLocation,
    ticketCode,
    qrCode,
  } = params;

  const html = buildTicketEmailHtml(
    participantName,
    eventName,
    eventDate,
    eventLocation,
    ticketCode,
    qrCode,
  );

  try {
    const response = await resend.emails.send({
      from,
      to,
      subject: `Seu ingresso para ${eventName} — ${ticketCode}`,
      html,
    });

    if (response.error) {
      console.error(
        "Falha na API do Resend ao enviar ingresso:",
        response.error,
      );
      return { success: false, error: response.error };
    }

    return { success: true, data: response.data };
  } catch (error) {
    console.error("Erro ao enviar e-mail com Resend:", error);
    return { success: false, error };
  }
}
