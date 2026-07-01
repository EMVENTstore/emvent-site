/* Endpoint : POST /.netlify/functions/subscribe-waitlist
   Appelé par le formulaire waitlist.html
   → Ajoute le contact dans Brevo + envoie email de confirmation */

const {
  addContactToBrevoList,
  sendEmail,
  templates,
  WAITLIST_LIST_ID,
} = require('./brevo-utils');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type':                 'application/json',
};

exports.handler = async (event) => {
  /* Preflight CORS */
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Méthode non autorisée' }),
    };
  }

  /* Parse body */
  let prenom = '', email = '', genre = '', colorway = '';
  try {
    const b = JSON.parse(event.body || '{}');
    prenom   = (b.prenom   || '').trim();
    email    = (b.email    || '').trim().toLowerCase();
    genre    = b.genre    || '';
    colorway = b.colorway || '';
  } catch {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Corps de requête invalide' }),
    };
  }

  /* Validation */
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Adresse email invalide' }),
    };
  }

  /* Honeypot (anti-bot) */
  if (event.body && JSON.parse(event.body).bot_field) {
    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ success: true }) };
  }

  try {
    /* 1. Ajouter dans Brevo */
    await addContactToBrevoList(email, prenom, {
      GENRE:           genre,
      COLORWAY_PREF:   colorway,
      WAITLIST_DATE:   new Date().toISOString().split('T')[0],
      SOURCE:          'website-waitlist',
    }, [WAITLIST_LIST_ID]);

    /* 2. Email de confirmation */
    await sendEmail(
      email,
      prenom || 'Club Member',
      'Tu es dans le club ✦ EMVENT Sunset Club',
      templates.waitlistConfirmation(prenom)
    );

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ success: true, message: 'Inscription confirmée' }),
    };
  } catch (err) {
    console.error('[subscribe-waitlist]', err.message);
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Erreur lors de l\'inscription. Réessayez.' }),
    };
  }
};
