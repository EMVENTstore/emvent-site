/* Templates email du brief marketing quotidien EMVENT.
   Séparé de marketing-daily.js pour être réutilisable et testable
   (aucune dépendance externe → previsualisable en local). */

const SITE_URL = process.env.URL || 'https://emvent.fr';

function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* Enveloppe email dark + logo EMVENT */
function wrapEmail(bodyHtml) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="margin:0;padding:0;background-color:#080808;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#080808">
<tr><td align="center" style="padding:36px 14px;">
  <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;">
    <tr>
      <td align="center" style="padding:32px 40px 24px;border-bottom:1px solid #1e1e1e;">
        <div style="font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:34px;
                    letter-spacing:11px;color:#ffffff;text-transform:uppercase;">EMVENT</div>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:12px auto 0;">
          <tr>
            <td width="32" height="2" bgcolor="#81D8D0" style="line-height:2px;font-size:0;">&nbsp;</td>
            <td width="32" height="2" bgcolor="#FF6F61" style="line-height:2px;font-size:0;">&nbsp;</td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td bgcolor="#0c0c0c" style="background-color:#0c0c0c;border-left:1px solid #1e1e1e;
          border-right:1px solid #1e1e1e;padding:40px 40px 36px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td align="center" style="padding:26px 20px;border-top:1px solid #161616;">
        <div style="font-family:Georgia,serif;font-size:13px;font-style:italic;color:#81D8D0;letter-spacing:2px;">Sunset Club</div>
      </td>
    </tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

/* Email principal — brief structuré (veille + 3 idées + reel) */
function buildMarketingEmail(data, dateStr) {
  const marques = (data.veille?.marques || []).map(m => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #181818;">
        <span style="font-size:13px;color:#81D8D0;font-weight:bold;">${esc(m.nom)}</span>
        <span style="font-size:13px;color:#999999;"> — ${esc(m.observation)}</span>
      </td>
    </tr>`).join('');

  const idees = (data.idees || []).map((idea, i) => {
    const num = String(i + 1).padStart(2, '0');
    const tags = (idea.hashtags || []).map(esc).join(' ');
    return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="margin:0 0 22px;border:1px solid #1e1e1e;border-radius:4px;background-color:#0e0e0e;">
      <tr>
        <td style="padding:22px 24px;">
          <p style="margin:0 0 4px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:11px;letter-spacing:5px;color:${i % 2 ? '#FF6F61' : '#81D8D0'};text-transform:uppercase;">
            Idée ${num}
          </p>
          <h3 style="margin:0 0 8px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:22px;letter-spacing:1px;color:#ffffff;text-transform:uppercase;">
            ${esc(idea.titre)}
          </h3>
          <p style="margin:0 0 14px;font-size:12px;color:#777777;font-style:italic;line-height:1.6;">
            ${esc(idea.angle)}
          </p>
          <div style="background-color:#141414;border-left:3px solid ${i % 2 ? '#FF6F61' : '#81D8D0'};
                      padding:14px 16px;border-radius:2px;margin-bottom:12px;">
            <p style="margin:0;font-size:14px;color:#dddddd;line-height:1.75;white-space:pre-wrap;">${esc(idea.caption)}</p>
          </div>
          <p style="margin:0;font-size:12px;color:#5f9ea0;line-height:1.7;word-break:break-word;">${tags}</p>
        </td>
      </tr>
    </table>`;
  }).join('');

  const reel = data.reel || {};

  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#81D8D0;text-transform:uppercase;">
      Brief marketing quotidien
    </p>
    <h1 style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:34px;letter-spacing:2px;color:#ffffff;text-transform:uppercase;line-height:1.05;">
      SUNSET CLUB<br>DAILY DROP
    </h1>
    <p style="margin:0 0 30px;font-family:Georgia,'Times New Roman',serif;
               font-size:15px;font-style:italic;color:#FF6F61;">${esc(dateStr)}</p>

    <!-- VEILLE -->
    <p style="margin:0 0 10px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:12px;letter-spacing:5px;color:#ffffff;text-transform:uppercase;
               border-bottom:1px solid #2a2a2a;padding-bottom:8px;">
      ✦ Veille — Streetwear premium
    </p>
    <p style="margin:0 0 14px;font-size:14px;color:#aaaaaa;line-height:1.8;">
      ${esc(data.veille?.resume || '')}
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 34px;">
      ${marques}
    </table>

    <!-- IDÉES -->
    <p style="margin:0 0 16px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:12px;letter-spacing:5px;color:#ffffff;text-transform:uppercase;
               border-bottom:1px solid #2a2a2a;padding-bottom:8px;">
      ✦ 3 idées de contenu exclusif
    </p>
    ${idees}

    <!-- REEL -->
    <p style="margin:26px 0 16px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:12px;letter-spacing:5px;color:#ffffff;text-transform:uppercase;
               border-bottom:1px solid #2a2a2a;padding-bottom:8px;">
      ✦ Concept Reel / Vidéo
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="border:1px solid #FF6F61;border-radius:4px;background-color:#120806;">
      <tr>
        <td style="padding:22px 24px;">
          <h3 style="margin:0 0 12px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:22px;letter-spacing:1px;color:#ffffff;text-transform:uppercase;">
            ${esc(reel.titre || '')}
          </h3>
          <p style="margin:0 0 10px;font-size:13px;color:#dddddd;line-height:1.7;">
            <strong style="color:#FF6F61;">Hook :</strong> ${esc(reel.hook || '')}
          </p>
          <p style="margin:0 0 10px;font-size:13px;color:#bbbbbb;line-height:1.8;white-space:pre-wrap;">
            <strong style="color:#ffffff;">Concept :</strong> ${esc(reel.concept || '')}
          </p>
          <p style="margin:0;font-size:12px;color:#777777;line-height:1.7;">
            <strong style="color:#81D8D0;">Durée :</strong> ${esc(reel.duree || '')}
            &nbsp;·&nbsp;
            <strong style="color:#81D8D0;">Son :</strong> ${esc(reel.son || '')}
          </p>
        </td>
      </tr>
    </table>

    <!-- STORY DU JOUR -->
    <p style="margin:26px 0 16px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:12px;letter-spacing:5px;color:#ffffff;text-transform:uppercase;
               border-bottom:1px solid #2a2a2a;padding-bottom:8px;">
      ✦ Story du jour
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="border:1px solid #1e1e1e;border-radius:4px;background-color:#0e0e0e;">
      <tr>
        <td style="padding:22px 24px;" align="center">
          <div style="display:inline-block;background-color:#0d1f1e;border:1px solid #1f4a46;
                      color:#81D8D0;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                      font-size:11px;letter-spacing:3px;padding:6px 14px;border-radius:20px;
                      text-transform:uppercase;margin-bottom:16px;">
            ⏱ À poster : ${esc(data.story?.heure || '—')}
          </div>
          <h3 style="margin:0 0 10px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
                     font-size:22px;letter-spacing:1px;color:#ffffff;text-transform:uppercase;">
            ${esc(data.story?.titre || 'Story éphémère')}
          </h3>
          <p style="margin:0 0 14px;font-size:14px;color:#cccccc;line-height:1.75;white-space:pre-wrap;">
            ${esc(data.story?.idee || '')}
          </p>
          <p style="margin:0 0 22px;font-size:12px;color:#777777;font-style:italic;">
            CTA suggéré : «&nbsp;${esc(data.story?.cta || '')}&nbsp;»
          </p>
          <a href="${SITE_URL}"
             style="display:inline-block;padding:14px 42px;background-color:#81D8D0;color:#080808;
                    font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:13px;font-weight:700;
                    letter-spacing:4px;text-decoration:none;text-transform:uppercase;border-radius:2px;">
            Ouvrir le site
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:34px 0 0;font-size:12px;color:#444444;line-height:1.8;font-style:italic;">
      Généré automatiquement par ton studio créatif EMVENT.<br>
      Sélectionne, adapte, poste. Le drop n'attend pas.
    </p>`;

  return wrapEmail(body);
}

/* Fallback si le JSON n'est pas parsable : on envoie le texte brut */
function buildFallbackEmail(rawText, dateStr) {
  const body = `
    <p style="margin:0 0 6px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:11px;letter-spacing:7px;color:#FF6F61;text-transform:uppercase;">
      Brief marketing (format brut)
    </p>
    <h1 style="margin:0 0 20px;font-family:Impact,'Arial Narrow',Arial,sans-serif;
               font-size:30px;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">
      SUNSET CLUB DAILY
    </h1>
    <p style="margin:0 0 16px;font-size:12px;color:#777;font-style:italic;">${esc(dateStr)} — le formatage automatique a échoué, voici le contenu généré :</p>
    <div style="background-color:#141414;border:1px solid #2a2a2a;border-radius:4px;padding:18px;">
      <pre style="margin:0;font-family:Menlo,Consolas,monospace;font-size:12px;color:#dddddd;
                  white-space:pre-wrap;word-break:break-word;line-height:1.6;">${esc(rawText)}</pre>
    </div>`;
  return wrapEmail(body);
}

module.exports = { buildMarketingEmail, buildFallbackEmail };
