/* Endpoint : POST /.netlify/functions/drop-notification  (déclenchement manuel)
   Scheduled  : configuré dans netlify.toml pour tourner chaque jour à 8h
   → Envoie l'email "Accès 24h avant le drop" à toute la waitlist
      si le drop est dans < 25h  OU  si appelé manuellement avec ADMIN_SECRET */

const { getContactsByList, sendEmail, templates } = require('./brevo-utils');

/* ── Date du drop — synchroniser avec js/countdown.js ── */
const DROP_DATE = new Date('2026-07-04T20:00:00+02:00');

exports.handler = async (event) => {
  const isManual = event.httpMethod === 'POST';

  /* Vérification du secret pour déclenchement manuel */
  if (isManual) {
    let secret;
    try { secret = JSON.parse(event.body || '{}').secret; } catch { /* ignored */ }
    if (secret !== process.env.ADMIN_SECRET) {
      return { statusCode: 403, body: JSON.stringify({ error: 'Forbidden' }) };
    }
  }

  /* Pour le scheduled trigger : n'envoyer que dans la fenêtre 24-25h avant le drop */
  if (!isManual) {
    const hoursUntilDrop = (DROP_DATE - Date.now()) / 3_600_000;
    if (hoursUntilDrop < 0 || hoursUntilDrop > 25) {
      console.log(`[drop-notification] Pas encore l'heure (${hoursUntilDrop.toFixed(1)}h avant le drop)`);
      return { statusCode: 200, body: JSON.stringify({ message: 'Not time yet', hoursUntilDrop }) };
    }
  }

  try {
    const contacts = await getContactsByList();
    if (contacts.length === 0) {
      return { statusCode: 200, body: JSON.stringify({ message: 'Aucun contact dans la liste' }) };
    }

    /* Envoi en batch — respecter les limites Brevo (max ~200/min sur plan gratuit) */
    const BATCH = 50;
    let sent = 0, failed = 0;

    for (let i = 0; i < contacts.length; i += BATCH) {
      const batch = contacts.slice(i, i + BATCH);
      const results = await Promise.allSettled(
        batch.map(c =>
          sendEmail(
            c.email,
            c.attributes?.PRENOM || '',
            '⚡ Accès exclusif — Le drop EMVENT ouvre dans 24h',
            templates.dropAccess(c.attributes?.PRENOM || '')
          )
        )
      );
      sent   += results.filter(r => r.status === 'fulfilled').length;
      failed += results.filter(r => r.status === 'rejected').length;

      /* Petite pause entre batches */
      if (i + BATCH < contacts.length) {
        await new Promise(r => setTimeout(r, 1500));
      }
    }

    console.log(`[drop-notification] Envoi terminé : ${sent} succès, ${failed} échecs`);
    return {
      statusCode: 200,
      body: JSON.stringify({ sent, failed, total: contacts.length }),
    };
  } catch (err) {
    console.error('[drop-notification]', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
