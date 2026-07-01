/* Endpoint : POST /.netlify/functions/shipping-notify
   Endpoint admin protégé (header x-admin-secret requis)
   → Envoie l'email d'expédition + programme l'email de remerciement J+3

   Payload attendu :
   {
     "email": "client@example.com",
     "prenom": "Marie",
     "orderId": "ABC12345",
     "trackingNumber": "1A2B3C4D5E",
     "carrier": "Colissimo",          // "Colissimo" | "Mondial Relay"
     "carrierUrl": "https://...",     // lien de suivi direct (optionnel)
     "estimatedDelivery": "08/07/2026" // optionnel
   }

   Remerciement J+3 :
   La fonction met à jour l'attribut Brevo SHIPPED_AT sur le contact.
   → Configurez un workflow Brevo : trigger "SHIPPED_AT is set" + délai 3 jours + email remerciement.
   → OU utilisez la fonction scheduled thank-you-scheduler.js (incluse) */

const {
  sendEmail,
  updateContactAttributes,
  addContactToBrevoList,
  templates,
} = require('./brevo-utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  /* Auth admin */
  if (event.headers['x-admin-secret'] !== process.env.ADMIN_SECRET) {
    return { statusCode: 403, body: JSON.stringify({ error: 'Forbidden' }) };
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Corps JSON invalide' }) };
  }

  const {
    email,
    prenom = '',
    orderId = '',
    trackingNumber,
    carrier = 'Colissimo',
    carrierUrl = null,
    estimatedDelivery = null,
  } = data;

  if (!email || !trackingNumber) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Champs requis : email, trackingNumber' }),
    };
  }

  /* URL de suivi par défaut selon transporteur */
  const resolvedUrl = carrierUrl
    || (carrier.toLowerCase().includes('colissimo')
        ? `https://www.laposte.fr/outils/suivre-vos-envois?code=${trackingNumber}`
        : carrier.toLowerCase().includes('mondial')
        ? `https://www.mondialrelay.fr/suivi-de-colis/?NumeroExpedition=${trackingNumber}`
        : null);

  try {
    /* 1. Email d'expédition */
    await sendEmail(
      email,
      prenom,
      `Ton colis EMVENT est en route 📦 — ${trackingNumber}`,
      templates.shippingNotification(prenom, {
        number:            trackingNumber,
        carrier,
        carrierUrl:        resolvedUrl,
        estimatedDelivery,
      })
    );

    /* 2. Mettre à jour le contact Brevo avec SHIPPED_AT (pour automation J+3) */
    const shippedAt = new Date().toISOString().split('T')[0];
    await addContactToBrevoList(email, prenom, {
      SHIPPED_AT:    shippedAt,
      ORDER_ID:      orderId,
      TRACKING:      trackingNumber,
      CARRIER:       carrier,
    }, []).catch(() => {
      /* Essayer update si le contact existe déjà */
      return updateContactAttributes(email, {
        SHIPPED_AT: shippedAt,
        ORDER_ID:   orderId,
        TRACKING:   trackingNumber,
        CARRIER:    carrier,
      });
    });

    console.log(`[shipping-notify] Expédition envoyée à ${email} — tracking ${trackingNumber}`);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success:  true,
        message:  'Email d\'expédition envoyé',
        note:     'L\'email de remerciement J+3 sera envoyé automatiquement via Brevo (workflow SHIPPED_AT) ou via thank-you-scheduler.js',
        shippedAt,
      }),
    };
  } catch (err) {
    console.error('[shipping-notify]', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
