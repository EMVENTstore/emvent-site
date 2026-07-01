/* ──────────────────────────────────────────
   BREVO API — utilitaires partagés
   + 5 templates email EMVENT Sunset Club
────────────────────────────────────────── */

const BREVO_API      = 'https://api.brevo.com/v3';
const SITE_URL       = process.env.URL || 'https://emvent.fr';
const WAITLIST_LIST_ID = parseInt(process.env.BREVO_WAITLIST_LIST_ID || '2', 10);

const SENDER = {
  name:  'EMVENT Sunset Club',
  email: process.env.BREVO_SENDER_EMAIL || 'emventstore@gmail.com',
};

/* ── Requête Brevo ── */
async function brevoRequest(path, method = 'GET', body = null) {
  const opts = {
    method,
    headers: {
      accept:         'application/json',
      'api-key':      process.env.BREVO_API_KEY,
      'content-type': 'application/json',
    },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BREVO_API}${path}`, opts);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Brevo ${method} ${path} → ${res.status}: ${txt}`);
  }
  return res.status === 204 ? null : res.json();
}

/* ── Contacts ── */
async function addContactToBrevoList(email, firstName, attributes = {}, listIds) {
  return brevoRequest('/contacts', 'POST', {
    email,
    attributes: { PRENOM: firstName || '', ...attributes },
    listIds: listIds ?? [WAITLIST_LIST_ID],
    updateEnabled: true,
  });
}

async function updateContactAttributes(email, attributes = {}) {
  return brevoRequest(`/contacts/${encodeURIComponent(email)}`, 'PUT', { attributes });
}

async function getContactsByList(listId = WAITLIST_LIST_ID, limit = 500) {
  const data = await brevoRequest(
    `/contacts/lists/${listId}/contacts?limit=${limit}&modifiedSince=1970-01-01T00:00:00Z`
  );
  return data?.contacts || [];
}

/* ── Email transactionnel ── */
async function sendEmail(toEmail, toName, subject, htmlContent) {
  return brevoRequest('/smtp/email', 'POST', {
    sender: SENDER,
    to: [{ email: toEmail, name: toName || toEmail }],
    subject,
    htmlContent,
  });
}

/* ══════════════════════════════════════════
   TEMPLATES EMAIL EMVENT
   Table-based pour compatibilité Outlook
══════════════════════════════════════════ */

/* ── Bloc CTA ── */
function ctaBlock(url, label, bgColor = '#81D8D0', textColor = '#080808') {
  return `
<tr>
  <td bgcolor="#0c0c0c" align="center"
      style="background-color:#0c0c0c;padding:0 48px 48px;border-left:1px solid #1e1e1e;border-right:1px solid #1e1e1e;">
    <a href="${url}"
       style="display:inline-block;padding:16px 44px;background-color:${bgColor};color:${textColor};
              font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:14px;font-weight:700;
              letter-spacing:4px;text-decoration:none;text-transform:uppercase;border-radius:2px;
              mso-padding-alt:0;mso-border-alt:none;">
      <!--[if mso]><i style="letter-spacing:4px;mso-font-width:-100%;mso-text-raise:30pt">&nbsp;</i><![endif]-->
      ${label}
      <!--[if mso]><i style="letter-spacing:4px;mso-font-width:-100%">&nbsp;</i><![endif]-->
    </a>
  </td>
</tr>`;
}

/* ── Layout de base ── */
function emailBase(preheader, bodyHtml, ctaHtml = '') {
  return `<!DOCTYPE html>
<html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>EMVENT</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
  <style>
    @media only screen and (max-width:600px){
      .main-table{width:100%!important;}
      .body-pad{padding:32px 24px!important;}
      .headline{font-size:28px!important;}
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#080808;-webkit-font-smoothing:antialiased;font-family:Arial,Helvetica,sans-serif;">

<!-- Preheader caché -->
<div style="display:none;font-size:1px;color:#080808;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
  ${preheader}&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌
</div>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#080808"
       style="background-color:#080808;">
<tr><td align="center" style="padding:40px 16px;">

  <table class="main-table" role="presentation" width="600" cellpadding="0" cellspacing="0"
         style="max-width:600px;width:100%;">

    <!-- ─── HEADER LOGO ─── -->
    <tr>
      <td align="center"
          style="padding:40px 40px 28px;border-bottom:1px solid #1e1e1e;background-color:#080808;">
        <div style="font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:40px;
                    letter-spacing:12px;color:#ffffff;text-transform:uppercase;line-height:1;
                    mso-line-height-rule:exactly;">EMVENT</div>
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:17px;font-style:italic;
                    color:#81D8D0;letter-spacing:3px;margin-top:6px;">Sunset Club</div>
        <!-- Barre bi-couleur (2 cellules pour compat Outlook) -->
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px auto 0;">
          <tr>
            <td width="36" height="2" bgcolor="#81D8D0"
                style="background-color:#81D8D0;line-height:2px;font-size:0;">&nbsp;</td>
            <td width="36" height="2" bgcolor="#FF6F61"
                style="background-color:#FF6F61;line-height:2px;font-size:0;">&nbsp;</td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- ─── BODY ─── -->
    <tr>
      <td class="body-pad" bgcolor="#0c0c0c"
          style="background-color:#0c0c0c;border-left:1px solid #1e1e1e;border-right:1px solid #1e1e1e;
                 padding:48px 48px 40px;">
        ${bodyHtml}
      </td>
    </tr>

    ${ctaHtml}

    <!-- ─── FOOTER ─── -->
    <tr>
      <td align="center"
          style="padding:32px 20px 28px;border-top:1px solid #161616;background-color:#080808;">
        <div style="font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:18px;
                    letter-spacing:6px;color:#282828;text-transform:uppercase;">EMVENT</div>
        <div style="font-family:Georgia,serif;font-size:11px;font-style:italic;
                    color:#2e2e2e;margin-top:3px;margin-bottom:16px;">Sunset Club</div>
        <div style="font-size:11px;color:#363636;line-height:2;margin-bottom:8px;">
          <a href="${SITE_URL}/cgv.html" style="color:#3e3e3e;text-decoration:underline;">CGV</a>
          &nbsp;&middot;&nbsp;
          <a href="${SITE_URL}/politique-retour.html" style="color:#3e3e3e;text-decoration:underline;">Retours</a>
          &nbsp;&middot;&nbsp;
          <a href="${SITE_URL}/mentions-legales.html" style="color:#3e3e3e;text-decoration:underline;">Mentions légales</a>
        </div>
        <div style="font-size:10px;color:#2c2c2c;line-height:1.9;">
          Vous recevez cet email car vous êtes inscrit(e) à la liste EMVENT Sunset Club.<br>
          <a href="{{unsubscribeUrl}}" style="color:#3a3a3a;text-decoration:underline;">Se désabonner</a>
        </div>
      </td>
    </tr>

  </table>
</td></tr>
</table>
</body>
</html>`;
}

/* ──────────────────────────────────────────
   TEMPLATE 1 — Confirmation Waitlist
────────────────────────────────────────── */
function waitlistConfirmation(prenom) {
  const greeting = prenom
    ? `Hey <strong style="color:#ffffff;">${prenom}</strong>,<br><br>`
    : '';
  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#81D8D0;text-transform:uppercase;">
      Bienvenue
    </p>
    <h1 class="headline"
        style="margin:0 0 14px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:38px;letter-spacing:3px;color:#ffffff;text-transform:uppercase;
               line-height:1.05;mso-line-height-rule:exactly;">
      TU ES DANS<br>LE SUNSET CLUB
    </h1>
    <p style="margin:0 0 32px;font-family:Georgia,'Times New Roman',serif;
               font-size:18px;font-style:italic;color:#81D8D0;letter-spacing:1px;">
      ta place est confirmée ✦
    </p>

    <p style="margin:0 0 24px;font-size:14px;color:#888888;line-height:1.9;">
      ${greeting}Ton inscription à la <strong style="color:#ffffff;">Sunset Club Waitlist</strong> est confirmée.
      Tu feras partie des premiers à avoir accès au drop.
    </p>

    <!-- Perks -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:0 0 32px;border-top:1px solid #1e1e1e;border-bottom:1px solid #1e1e1e;">
      <tr>
        <td style="padding:13px 0;border-bottom:1px solid #181818;">
          <span style="font-size:12px;color:#81D8D0;font-weight:bold;">✦</span>
          <span style="font-size:13px;color:#999999;margin-left:12px;">
            Accès <strong style="color:#ffffff;">24h avant le public</strong>
          </span>
        </td>
      </tr>
      <tr>
        <td style="padding:13px 0;border-bottom:1px solid #181818;">
          <span style="font-size:12px;color:#81D8D0;font-weight:bold;">✦</span>
          <span style="font-size:13px;color:#999999;margin-left:12px;">
            Notification directe le jour du drop
          </span>
        </td>
      </tr>
      <tr>
        <td style="padding:13px 0;">
          <span style="font-size:12px;color:#81D8D0;font-weight:bold;">✦</span>
          <span style="font-size:13px;color:#999999;margin-left:12px;">
            Aperçu exclusif avant l'annonce officielle
          </span>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#555555;line-height:1.9;font-style:italic;">
      Garde un œil sur ta boîte mail. Le drop arrive bientôt.
    </p>`;

  return emailBase(
    'Ta place est confirmée — accès 24h avant le public ✦',
    body,
    ctaBlock(`${SITE_URL}/femme.html`, 'VOIR LA COLLECTION')
  );
}

/* ──────────────────────────────────────────
   TEMPLATE 2 — Accès Drop 24h avant
────────────────────────────────────────── */
function dropAccess(prenom) {
  const greeting = prenom
    ? `<strong style="color:#ffffff;">${prenom}</strong>, c`
    : 'C';
  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#FF6F61;text-transform:uppercase;">
      Accès exclusif
    </p>
    <h1 class="headline"
        style="margin:0 0 14px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:38px;letter-spacing:3px;color:#ffffff;text-transform:uppercase;
               line-height:1.05;mso-line-height-rule:exactly;">
      LE DROP<br>OUVRE DANS 24H
    </h1>
    <p style="margin:0 0 32px;font-family:Georgia,'Times New Roman',serif;
               font-size:18px;font-style:italic;color:#FF6F61;letter-spacing:1px;">
      tu as une longueur d'avance ✦
    </p>

    <p style="margin:0 0 28px;font-size:14px;color:#888888;line-height:1.9;">
      ${greeting}omme membre de la <strong style="color:#ffffff;">Sunset Club Waitlist</strong>,
      tu bénéficies d'un accès
      <strong style="color:#FF6F61;">24h avant l'ouverture au public</strong>.
    </p>

    <!-- Urgency box -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:0 0 28px;border:1px solid #FF6F61;border-radius:2px;background-color:#120806;">
      <tr>
        <td style="padding:22px 24px;">
          <p style="margin:0 0 8px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:11px;letter-spacing:5px;color:#FF6F61;text-transform:uppercase;">
            Collection limitée
          </p>
          <p style="margin:0;font-size:14px;color:#aaaaaa;line-height:1.9;">
            Pièces blanches · Print sérigraphié · Tiffany Blue &amp; Coral Sunset<br>
            <strong style="color:#ffffff;">Homme &amp; Femme · Ensembles &amp; séparés</strong>
          </p>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:12px;color:#444444;line-height:1.9;">
      Cet accès prioritaire expire à l'ouverture publique.<br>
      Une fois le stock épuisé, c'est terminé — pas de réassort.
    </p>`;

  return emailBase(
    '⚡ Accès exclusif — Le drop EMVENT ouvre dans 24h',
    body,
    ctaBlock(`${SITE_URL}`, 'ACCÉDER À LA COLLECTION', '#FF6F61', '#ffffff')
  );
}

/* ──────────────────────────────────────────
   TEMPLATE 3 — Confirmation commande
────────────────────────────────────────── */
function orderConfirmation(prenom, order) {
  /* order: { id, items:[{name,colorway,size,qty,price}], total, shipping } */
  const greeting = prenom
    ? `<strong style="color:#ffffff;">${prenom}</strong>, t`
    : 'T';

  const rows = (order.items || []).map(item => `
    <tr>
      <td style="padding:13px 0;border-bottom:1px solid #181818;vertical-align:top;">
        <p style="margin:0 0 2px;font-size:13px;color:#ffffff;font-weight:bold;">
          ${item.name}
        </p>
        <p style="margin:0;font-size:11px;color:#555555;letter-spacing:1px;">
          ${[item.colorway, item.size ? `Taille ${item.size}` : ''].filter(Boolean).join(' · ')}
        </p>
      </td>
      <td align="right" style="padding:13px 0;border-bottom:1px solid #181818;vertical-align:top;
                                white-space:nowrap;padding-left:16px;">
        <p style="margin:0;font-size:13px;color:#81D8D0;">
          ${item.qty > 1 ? `×${item.qty}&nbsp;&nbsp;` : ''}${((item.price * item.qty) / 100).toFixed(2)} €
        </p>
      </td>
    </tr>`).join('');

  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#81D8D0;text-transform:uppercase;">
      Commande confirmée
    </p>
    <h1 class="headline"
        style="margin:0 0 14px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:38px;letter-spacing:3px;color:#ffffff;text-transform:uppercase;
               line-height:1.05;mso-line-height-rule:exactly;">
      MERCI POUR<br>TA COMMANDE
    </h1>
    <p style="margin:0 0 32px;font-family:Georgia,'Times New Roman',serif;
               font-size:18px;font-style:italic;color:#81D8D0;letter-spacing:1px;">
      bienvenue dans le club ✦
    </p>

    <p style="margin:0 0 8px;font-size:11px;color:#555555;letter-spacing:3px;text-transform:uppercase;">
      Référence&nbsp;: <strong style="color:#ffffff;letter-spacing:2px;">#${order.id || 'SC-0001'}</strong>
    </p>
    <p style="margin:0 0 28px;font-size:14px;color:#888888;line-height:1.9;">
      ${greeting}a commande a bien été enregistrée. Tu recevras un email de suivi dès l'expédition.
    </p>

    <!-- Articles -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:0 0 4px;border-top:1px solid #1e1e1e;">
      ${rows}
    </table>

    <!-- Total -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:12px 0 28px;border-top:1px solid #2a2a2a;padding-top:14px;">
      <tr>
        <td style="padding:6px 0;">
          <span style="font-size:12px;color:#555555;letter-spacing:2px;text-transform:uppercase;">
            Livraison
          </span>
        </td>
        <td align="right" style="padding:6px 0;">
          <span style="font-size:13px;color:#aaaaaa;">${order.shipping || '—'}</span>
        </td>
      </tr>
      <tr>
        <td style="padding:10px 0 0;">
          <span style="font-family:Impact,'Arial Narrow',Arial,sans-serif;
                        font-size:15px;letter-spacing:4px;color:#ffffff;text-transform:uppercase;">
            Total
          </span>
        </td>
        <td align="right" style="padding:10px 0 0;">
          <span style="font-family:Impact,'Arial Narrow',Arial,sans-serif;
                        font-size:26px;letter-spacing:1px;color:#81D8D0;">
            ${((order.total || 0) / 100).toFixed(2)} €
          </span>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:12px;color:#444444;line-height:1.9;">
      Un email de suivi avec le numéro de tracking te sera envoyé dès l'expédition.
    </p>`;

  return emailBase(
    `Commande confirmée ✦ EMVENT Sunset Club — #${order.id || 'SC-0001'}`,
    body
  );
}

/* ──────────────────────────────────────────
   TEMPLATE 4 — Expédition + suivi
────────────────────────────────────────── */
function shippingNotification(prenom, tracking) {
  /* tracking: { number, carrier, carrierUrl, estimatedDelivery } */
  const greeting = prenom
    ? `<strong style="color:#ffffff;">${prenom}</strong>, t`
    : 'T';

  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#81D8D0;text-transform:uppercase;">
      Expédition
    </p>
    <h1 class="headline"
        style="margin:0 0 14px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:38px;letter-spacing:3px;color:#ffffff;text-transform:uppercase;
               line-height:1.05;mso-line-height-rule:exactly;">
      TON COLIS<br>EST EN ROUTE
    </h1>
    <p style="margin:0 0 32px;font-family:Georgia,'Times New Roman',serif;
               font-size:18px;font-style:italic;color:#81D8D0;letter-spacing:1px;">
      bonne nouvelle ✦
    </p>

    <p style="margin:0 0 28px;font-size:14px;color:#888888;line-height:1.9;">
      ${greeting}a commande EMVENT vient d'être expédiée. Voici tes informations de suivi.
    </p>

    <!-- Tracking box -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:0 0 28px;border:1px solid #81D8D0;border-radius:2px;background-color:#081210;">
      <tr>
        <td align="center" style="padding:28px 24px;">
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:5px;color:#81D8D0;
                     text-transform:uppercase;">Numéro de suivi</p>
          <p style="margin:0 0 18px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:28px;letter-spacing:5px;color:#ffffff;word-break:break-all;">
            ${tracking.number || '—'}
          </p>
          <p style="margin:0 0 4px;font-size:11px;color:#555555;letter-spacing:3px;
                     text-transform:uppercase;">Transporteur</p>
          <p style="margin:0;font-size:15px;color:#aaaaaa;font-weight:bold;">
            ${tracking.carrier || 'Colissimo'}
          </p>
          ${tracking.estimatedDelivery
            ? `<p style="margin:14px 0 0;font-size:12px;color:#666666;">
                 Livraison estimée&nbsp;:
                 <strong style="color:#ffffff;">${tracking.estimatedDelivery}</strong>
               </p>`
            : ''}
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:12px;color:#444444;line-height:1.9;">
      Utilise ce numéro sur le site de ${tracking.carrier || 'ton transporteur'} pour suivre l'acheminement de ton colis en temps réel.
    </p>`;

  const cta = tracking.carrierUrl
    ? ctaBlock(tracking.carrierUrl, 'SUIVRE MON COLIS')
    : '';

  return emailBase(
    `Ton colis EMVENT est en route — ${tracking.number || ''} ✦`,
    body,
    cta
  );
}

/* ──────────────────────────────────────────
   TEMPLATE 5 — Remerciement J+3
────────────────────────────────────────── */
function thankYou(prenom) {
  const greeting = prenom
    ? `<strong style="color:#ffffff;">${prenom}</strong>, t`
    : 'T';
  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#FF6F61;text-transform:uppercase;">
      3 jours après
    </p>
    <h1 class="headline"
        style="margin:0 0 14px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:38px;letter-spacing:3px;color:#ffffff;text-transform:uppercase;
               line-height:1.05;mso-line-height-rule:exactly;">
      ET TA<br>COMMANDE ?
    </h1>
    <p style="margin:0 0 32px;font-family:Georgia,'Times New Roman',serif;
               font-size:18px;font-style:italic;color:#FF6F61;letter-spacing:1px;">
      on espère que tu adores ✦
    </p>

    <p style="margin:0 0 28px;font-size:14px;color:#888888;line-height:1.9;">
      ${greeting}u as reçu ta commande EMVENT Sunset Club.
      On espère qu'elle te plaît autant qu'on a aimé la concevoir.
    </p>

    <!-- Instagram tag -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:0 0 28px;border-left:3px solid #FF6F61;background-color:#0e0806;">
      <tr>
        <td style="padding:20px 24px;">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:5px;color:#FF6F61;
                     text-transform:uppercase;">Partage ton look</p>
          <p style="margin:0;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:26px;letter-spacing:2px;color:#ffffff;">#SunsetClub</p>
          <p style="margin:8px 0 0;font-size:13px;color:#666666;">
            Tag <strong style="color:#ffffff;">@emvent</strong> sur Instagram pour rejoindre le feed du club
          </p>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 20px;font-size:14px;color:#888888;line-height:1.9;">
      Un problème avec ta commande ? Notre équipe est là&nbsp;:
      <a href="mailto:emventstore@gmail.com" style="color:#81D8D0;text-decoration:none;">emventstore@gmail.com</a>
    </p>

    <p style="margin:0;font-size:12px;color:#444444;line-height:1.9;font-style:italic;">
      Le prochain drop arrive bientôt — tu seras notifié(e) en avant-première.
    </p>`;

  return emailBase(
    'Et ta commande EMVENT ? On espère que tu adores 🤍',
    body,
    ctaBlock(`${SITE_URL}`, 'VOIR LA PROCHAINE COLLECTION', '#FF6F61', '#ffffff')
  );
}

/* ── Exports ── */
module.exports = {
  brevoRequest,
  addContactToBrevoList,
  updateContactAttributes,
  getContactsByList,
  sendEmail,
  WAITLIST_LIST_ID,
  SENDER,
  templates: {
    waitlistConfirmation,
    dropAccess,
    orderConfirmation,
    shippingNotification,
    thankYou,
  },
};
