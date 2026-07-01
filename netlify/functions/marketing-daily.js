/* Endpoint : fonction planifiée (netlify.toml → schedule "0 6 * * *")
   = 8h heure de Paris en été (CEST), 7h en hiver (CET).

   Chaque matin :
   1. Appelle l'API Claude (Opus 4.8) AVEC web search pour analyser
      ce que font les meilleures marques streetwear premium mondiales.
   2. Génère 3 idées de contenu exclusif pour EMVENT Sunset Club
      (captions FR, 1 concept reel, hashtags optimisés).
   3. Envoie le brief par email via Brevo à emventstore@gmail.com.

   Déclenchement manuel (test) : POST avec { "secret": ADMIN_SECRET }.
   ⚠️ En prod, préférer le bouton « Trigger » du dashboard Netlify
      (fonctions planifiées) ou `netlify functions:invoke marketing-daily`
      en local — un POST synchrone peut dépasser le timeout de 10s. */

const AnthropicSDK = require('@anthropic-ai/sdk');
const Anthropic = AnthropicSDK.Anthropic || AnthropicSDK.default || AnthropicSDK;
const { sendEmail } = require('./brevo-utils');
const { buildMarketingEmail, buildFallbackEmail } = require('./marketing-email');

const MODEL     = 'claude-opus-4-8';
const RECIPIENT = process.env.MARKETING_RECIPIENT || 'emventstore@gmail.com';

/* Marques de référence à analyser */
const BRANDS = ['Represent', 'Notre Succès', 'Sporty & Rich', 'Casablanca', 'Rhude', 'Palm Angels'];

/* ──────────────────────────────────────────
   Prompt
────────────────────────────────────────── */
const SYSTEM_PROMPT = `Tu es le directeur créatif et social media strategist de EMVENT, une marque de streetwear premium française.

Collection actuelle — « Sunset Club » : pièces blanches en coton premium à print sérigraphié bicolore (Tiffany Blue #81D8D0 + Coral Sunset #FF6F61). Univers : nightlife premium, drop culture, exclusivité, coucher de soleil de club. Ensembles (tee + short) et pièces séparées, homme & femme.

Ton expertise : la veille concurrentielle streetwear premium mondiale, et la génération de contenu Instagram désirable, exclusif et premium.

Règles de ton pour EMVENT : exclusif, drop culture, désirable, premium. Jamais racoleur ni promotionnel bas de gamme. Le français doit sonner comme une marque de luxe streetwear — punchy, rare, confiant.`;

function buildUserPrompt(dateStr) {
  return `Nous sommes le ${dateStr}.

ÉTAPE 1 — VEILLE (utilise l'outil de recherche web) :
Analyse ce que font en ce moment ces marques streetwear premium mondiales : ${BRANDS.join(', ')}.
Cherche leurs posts récents, leurs drops en cours ou à venir, leur communication, leur direction artistique, les codes visuels et les mécaniques de hype qu'elles utilisent actuellement. Concentre-toi sur ce qui est réellement récent (dernières semaines).

ÉTAPE 2 — GÉNÉRATION pour EMVENT Sunset Club :
En t'inspirant (sans copier) des meilleures pratiques observées, génère du contenu premium et exclusif pour EMVENT :
- 3 idées de contenu Instagram distinctes, chacune avec une caption en français et des hashtags optimisés (mix de gros + niche streetwear premium FR/international). IMPÉRATIF : les captions doivent rester CRYPTIQUES et COURTES — 1 à 3 lignes maximum, jamais de paragraphe. Ton exclusif, drop culture, désirable, énigmatique.
- 1 concept de reel / vidéo (hook des 3 premières secondes, déroulé plan par plan, durée, type de son/musique tendance).
- 1 idée de STORY éphémère (24h) : concept visuel + une interaction (sticker sondage, quiz, compte à rebours…), l'heure de post recommandée (heure de Paris, avec une courte justification liée à l'audience), et un CTA court qui pousse vers le site EMVENT.

FORMAT DE RÉPONSE :
Réponds UNIQUEMENT avec un objet JSON valide, sans aucun texte avant ou après, sans balises markdown. Structure exacte :
{
  "veille": {
    "resume": "2-3 phrases synthétisant les tendances streetwear premium observées aujourd'hui",
    "marques": [
      { "nom": "nom de la marque", "observation": "ce qu'elle fait en ce moment (drop, campagne, ton, code visuel)" }
    ]
  },
  "idees": [
    {
      "titre": "nom accrocheur du concept",
      "angle": "pourquoi c'est premium et désirable, 1 phrase",
      "caption": "caption Instagram en français, ton EMVENT, avec emojis subtils",
      "hashtags": ["#exemple", "#exemple2"]
    }
  ],
  "reel": {
    "titre": "titre du concept vidéo",
    "hook": "les 3 premières secondes qui accrochent",
    "concept": "déroulé plan par plan du reel",
    "duree": "ex: 15-20s",
    "son": "type de musique / son tendance à utiliser"
  },
  "story": {
    "titre": "titre court de la story",
    "idee": "concept de la story éphémère + interaction suggérée (sticker, sondage, compte à rebours…)",
    "heure": "heure de post recommandée (heure de Paris) + courte justification",
    "cta": "call-to-action court qui pousse vers le site EMVENT"
  }
}

Fournis exactement 3 idées dans "idees" et une entrée par marque analysée dans "veille.marques". Captions courtes et cryptiques uniquement.`;
}

/* ──────────────────────────────────────────
   Appel Claude + web search (+ gestion pause_turn)
────────────────────────────────────────── */
async function generateBrief(dateStr) {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const baseParams = {
    model: MODEL,
    max_tokens: 12000,
    thinking: { type: 'adaptive' },
    system: SYSTEM_PROMPT,
    tools: [
      { type: 'web_search_20260209', name: 'web_search', max_uses: 8 },
    ],
  };

  const messages = [{ role: 'user', content: buildUserPrompt(dateStr) }];

  let response = await client.messages.create({ ...baseParams, messages });

  /* Les outils serveur (web search) peuvent renvoyer pause_turn à la limite
     interne de 10 itérations — on relance jusqu'à obtenir la réponse finale. */
  let guard = 0;
  while (response.stop_reason === 'pause_turn' && guard < 5) {
    messages.push({ role: 'assistant', content: response.content });
    response = await client.messages.create({ ...baseParams, messages });
    guard++;
  }

  const usage = response.usage || {};
  console.log(`[marketing-daily] tokens in=${usage.input_tokens} out=${usage.output_tokens} stop=${response.stop_reason}`);

  const text = (response.content || [])
    .filter(b => b.type === 'text')
    .map(b => b.text)
    .join('\n')
    .trim();

  return text;
}

/* Extraction JSON défensive (au cas où un préambule se glisse) */
function parseBrief(text) {
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end   = text.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(text.slice(start, end + 1));
    }
    throw new Error('Réponse Claude non parsable en JSON');
  }
}

/* ──────────────────────────────────────────
   Handler
   (les templates email vivent dans ./marketing-email.js)
────────────────────────────────────────── */
exports.handler = async (event) => {
  /* Déclenchement manuel protégé */
  if (event && event.httpMethod === 'POST') {
    let secret;
    try { secret = JSON.parse(event.body || '{}').secret; } catch { /* ignore */ }
    if (secret !== process.env.ADMIN_SECRET) {
      return { statusCode: 403, body: JSON.stringify({ error: 'Forbidden' }) };
    }
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('[marketing-daily] ANTHROPIC_API_KEY manquante');
    return { statusCode: 500, body: JSON.stringify({ error: 'ANTHROPIC_API_KEY manquante' }) };
  }

  const dateStr = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    timeZone: 'Europe/Paris',
  });

  try {
    const raw = await generateBrief(dateStr);

    let html, subject;
    try {
      const data = parseBrief(raw);
      html = buildMarketingEmail(data, dateStr);
      subject = `☀️ Sunset Club Daily — ${dateStr}`;
    } catch (e) {
      console.warn('[marketing-daily] parsing JSON échoué, envoi format brut:', e.message);
      html = buildFallbackEmail(raw, dateStr);
      subject = `Sunset Club Daily (brut) — ${dateStr}`;
    }

    await sendEmail(RECIPIENT, 'EMVENT Studio', subject, html);
    console.log(`[marketing-daily] Brief envoyé à ${RECIPIENT}`);

    return { statusCode: 200, body: JSON.stringify({ success: true, recipient: RECIPIENT }) };
  } catch (err) {
    console.error('[marketing-daily]', err.message);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
