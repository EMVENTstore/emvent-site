/* Endpoint : POST /.netlify/functions/stripe-webhook
   Webhook Stripe — FIABILISE l'envoi de l'email de confirmation.

   Se déclenche côté serveur sur « checkout.session.completed », même si le
   client ne revient jamais sur merci.html (onglet fermé, perte de réseau…).
   L'email reste envoyé une seule fois grâce au flag anti-doublon posé dans
   sendConfirmationForSession() (partagé avec send-order-confirmation.js).

   ── Configuration (à faire une fois) ──
   Stripe Dashboard → Developers → Webhooks → Add endpoint :
     • URL        : https://VOTRE-SITE/.netlify/functions/stripe-webhook
     • Événement  : checkout.session.completed
     • Copier le « Signing secret » (whsec_…) dans la variable
       d'environnement STRIPE_WEBHOOK_SECRET (Netlify + .env local).

   La signature est vérifiée avec le corps BRUT (raw body) — obligatoire,
   d'où la gestion de event.isBase64Encoded. */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { sendConfirmationForSession } = require('./send-order-confirmation');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const sig           = event.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Signature ou secret webhook manquant' }) };
  }

  /* 1. Vérifier la signature avec le corps brut */
  let stripeEvent;
  try {
    const rawBody = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64')
      : event.body;
    stripeEvent = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error('[stripe-webhook] Signature invalide:', err.message);
    return { statusCode: 400, body: `Webhook signature verification failed: ${err.message}` };
  }

  /* 2. Traiter le paiement complété */
  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data.object;
    try {
      const result = await sendConfirmationForSession(session.id);
      console.log(`[stripe-webhook] checkout.session.completed → ${result.status} (commande ${result.orderId || '—'})`);
    } catch (err) {
      console.error('[stripe-webhook] Envoi confirmation échoué:', err.message);
      /* 500 → Stripe rejoue l'événement automatiquement (jusqu'à 3 jours).
         Précieux en cas de panne temporaire de Brevo. */
      return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
    }
  }

  /* 3. Accuser réception (200) pour tout événement traité ou ignoré */
  return { statusCode: 200, body: JSON.stringify({ received: true }) };
};
