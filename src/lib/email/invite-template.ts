export function buildInviteEmailHtml(params: {
  organizationName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
  expiresAt: Date;
}): string {
  const expiry = params.expiresAt.toLocaleDateString(undefined, {
    dateStyle: "long",
  });

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#171717;border-radius:12px;border:1px solid #262626;overflow:hidden;">
          <tr>
            <td style="padding:32px 32px 24px;">
              <p style="margin:0 0 8px;font-size:12px;color:#a3a3a3;text-transform:uppercase;letter-spacing:0.05em;">Workspace invite</p>
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#fafafa;">Join ${escapeHtml(params.organizationName)}</h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#d4d4d4;">
                <strong style="color:#fafafa;">${escapeHtml(params.inviterName)}</strong> invited you as
                <strong style="color:#fafafa;">${escapeHtml(params.role)}</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 24px;" align="center">
              <a href="${params.acceptUrl}" style="display:inline-block;background:#fafafa;color:#0a0a0a;text-decoration:none;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;">
                Accept invitation
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 32px;">
              <p style="margin:0;font-size:13px;line-height:1.5;color:#737373;">
                This link expires on <strong style="color:#a3a3a3;">${expiry}</strong>.
                If you did not expect this invite, you can ignore this email.
              </p>
              <p style="margin:16px 0 0;font-size:12px;color:#525252;word-break:break-all;">
                ${params.acceptUrl}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildInviteEmailText(params: {
  organizationName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
  expiresAt: Date;
}): string {
  return `${params.inviterName} invited you to join ${params.organizationName} as ${params.role}.

Accept: ${params.acceptUrl}

Expires: ${params.expiresAt.toLocaleDateString()}`;
}
