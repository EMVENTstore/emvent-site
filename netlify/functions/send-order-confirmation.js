/* Endpoint : POST /.netlify/functions/send-order-confirmation
   Appelé depuis merci.html après redirection Stripe (session_id dans l'URL).

   La logique d'envoi est exportée (sendConfirmationForSession) et partagée
   avec stripe-webhook.js. Elle est IDEMPOTENTE : un flag « confirmation_sent »
   est posé sur le PaymentIntent → même si merci.html ET le webhook se
   déclenchent, un seul email de confirmation part. */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { sendEmail, addContactToBrevoList, templates } = require('./brevo-utils');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type':                 'application/json',
};

/* ──────────────────────────────────────────
   Logique partagée — construit le récap et
   envoie l'email (anti-doublon intégré).
   Retourne { status, orderId }
   status ∈ 'sent' | 'already_sent' | 'unpaid'
────────────────────────────────────────── */
async function sendConfirmationForSession(sessionId) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: [
      'line_items.data.price.product',
      'customer_details',
      'shipping_cost.shipping_rate',
      'payment_intent',
    ],
  });

  /* Ne traiter que les commandes réglées */
  if (session.payment_status !== 'paid') {
    return { status: 'unpaid' };
  }

  const pi = session.payment_intent && typeof session.payment_intent === 'object'
    ? session.payment_intent
    : null;

  /* Anti-doublon : email déjà envoyé pour ce paiement → on s'arrête */
  if (pi?.metadata?.confirmation_sent === 'true') {
    return {
      status:  'already_sent',
      orderId: pi.metadata.order_id || session.id.slice(-8).toUpperCase(),
    };
  }

  const email  = session.customer_details?.email;
  const name   = session.customer_details?.name || '';
  const prenom = name.split(' ')[0];
  if (!email) throw new Error('Email client introuvable');

  /* Récap produits */
  const items = (session.line_items?.data || []).map(li => {
    const product = li.price?.product;
    return {
      name:     product?.name || li.description || 'Article EMVENT',
      colorway: product?.metadata?.colorway || '',
      size:     product?.metadata?.size
                || (li.description || '').replace(/^.*Taille\s*:?\s*/i, '')
                || '',
      qty:      li.quantity || 1,
      price:    li.amount_total / li.quantity, // centimes
    };
  });

  const shippingAmount = session.shipping_cost?.amount_total ?? 0;
  const shippingLabel  = session.shipping_cost?.shipping_rate?.display_name || 'Standard';
  const shippingStr    = shippingAmount === 0
    ? 'Offerte'
    : `${(shippingAmount / 100).toFixed(2)} € — ${shippingLabel}`;

  const order = {
    id:       session.metadata?.order_id || session.id.slice(-8).toUpperCase(),
    items,
    total:    session.amount_total,
    shipping: shippingStr,
  };

  /* Email de confirmation */
  await sendEmail(
    email,
    prenom,
    `Commande confirmée ✦ EMVENT #${order.id}`,
    templates.orderConfirmation(prenom, order)
  );

  /* Enregistrer le client dans Brevo (hors liste waitlist) */
  await addContactToBrevoList(email, prenom, {
    NOM:        name,
    LAST_ORDER: new Date().toISOString().split('T')[0],
    ORDER_ID:   order.id,
  }, []).catch(() => { /* silencieux si déjà existant */ });

  /* Poser le flag APRÈS envoi → garantit « au moins un email »
     (le marquer avant risquerait de bloquer l'envoi en cas d'échec) */
  if (pi) {
    await stripe.paymentIntents.update(pi.id, {
      metadata: { ...pi.metadata, confirmation_sent: 'true', order_id: order.id },
    }).catch(e => console.warn('[order-confirmation] flag non posé:', e.message));
  }

  return { status: 'sent', orderId: order.id };
}

exports.sendConfirmationForSession = sendConfirmationForSession;

/* ── Handler HTTP (appelé par merci.html) ── */
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  let sessionId;
  try {
    ({ sessionId } = JSON.parse(event.body || '{}'));
  } catch {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Corps invalide' }) };
  }
  if (!sessionId) {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'session_id manquant' }) };
  }

  try {
    const result = await sendConfirmationForSession(sessionId);
    if (result.status === 'unpaid') {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Paiement non confirmé' }) };
    }
    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ success: true, orderId: result.orderId }),
    };
  } catch (err) {
    console.error('[send-order-confirmation]', err.message);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
