/* Scheduled function — tourne chaque jour à 12h
   → Trouve les contacts dont SHIPPED_AT = aujourd'hui - 3 jours
   → Envoie l'email de remerciement

   Configuré dans netlify.toml :
   [functions."thank-you-scheduler"]
     schedule = "0 12 * * *"
*/

const { brevoRequest, sendEmail, templates } = require('./brevo-utils');

exports.handler = async () => {
  /* Date cible : expédié il y a 3 jours */
  const target = new Date();
  target.setDate(target.getDate() - 3);
  const targetDate = target.toISOString().split('T')[0]; // "YYYY-MM-DD"

  console.log(`[thank-you-scheduler] Recherche contacts expédiés le ${targetDate}`);

  try {
    /* Brevo permet de filtrer via POST /contacts — on récupère et filtre côté serveur */
    let page   = 1;
    let more   = true;
    const toSend = [];

    while (more) {
      const data = await brevoRequest(`/contacts?limit=100&offset=${(page - 1) * 100}`);
      const contacts = data?.contacts || [];

      contacts.forEach(c => {
        if (c.attributes?.SHIPPED_AT === targetDate && !c.attributes?.THANKYOU_SENT) {
          toSend.push(c);
        }
      });

      more = contacts.length === 100;
      page++;
    }

    console.log(`[thank-you-scheduler] ${toSend.length} contact(s) à remercier`);

    let sent = 0, failed = 0;
    for (const c of toSend) {
      try {
        const prenom = c.attributes?.PRENOM || '';
        await sendEmail(
          c.email,
          prenom,
          'Et ta commande EMVENT ? On espère que tu adores 🤍',
          templates.thankYou(prenom)
        );

        /* Marquer comme envoyé pour éviter les doublons */
        await brevoRequest(`/contacts/${encodeURIComponent(c.email)}`, 'PUT', {
          attributes: { THANKYOU_SENT: new Date().toISOString().split('T')[0] },
        });

        sent++;
      } catch (e) {
        console.error(`[thank-you-scheduler] Échec pour ${c.email}:`, e.message);
        failed++;
      }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ targetDate, sent, failed, total: toSend.length }),
    };
  } catch (err) {
    console.error('[thank-you-scheduler]', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
