const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

/* Catalogue produits côté serveur (source de vérité des prix) */
const PRODUCTS = {
  /* ── Femme ── */
  'ens-f-tiffany': { name: 'Ensemble SC Femme — Print Tiffany Blue',  price: 5000 },
  'ens-f-coral':   { name: 'Ensemble SC Femme — Print Coral Sunset',  price: 5000 },
  'bt-tiffany':    { name: 'Baby Tee SC — Print Tiffany Blue',        price: 3000 },
  'bt-coral':      { name: 'Baby Tee SC — Print Coral Sunset',        price: 3000 },
  'sh-f-tiffany':  { name: 'Short SC Femme — Print Tiffany Blue',     price: 3000 },
  'sh-f-coral':    { name: 'Short SC Femme — Print Coral Sunset',     price: 3000 },
  /* ── Homme (print bicolore Tiffany + Coral) ── */
  'ens-h': { name: 'Ensemble SC Homme — Print Bicolore',          price: 5000 },
  'ot-h':  { name: 'T-Shirt Oversized SC Homme — Print Bicolore', price: 3000 },
  'sh-h':  { name: 'Short SC Homme — Print Bicolore',             price: 3000 },
};

const SHIPPING = [
  {
    shipping_rate_data: {
      type: 'fixed_amount',
      fixed_amount: { amount: 390, currency: 'eur' },
      display_name: 'Mondial Relay (point relais)',
      delivery_estimate: {
        minimum: { unit: 'business_day', value: 3 },
        maximum: { unit: 'business_day', value: 5 },
      },
    },
  },
  {
    shipping_rate_data: {
      type: 'fixed_amount',
      fixed_amount: { amount: 590, currency: 'eur' },
      display_name: 'Colissimo (domicile)',
      delivery_estimate: {
        minimum: { unit: 'business_day', value: 2 },
        maximum: { unit: 'business_day', value: 3 },
      },
    },
  },
];

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  let items;
  try {
    ({ items } = JSON.parse(event.body));
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid body' }) };
  }

  if (!Array.isArray(items) || items.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Panier vide' }) };
  }

  /* Build line_items from server-side catalogue (never trust client prices) */
  const line_items = [];
  for (const item of items) {
    const product = PRODUCTS[item.id];
    if (!product) continue;
    line_items.push({
      price_data: {
        currency: 'eur',
        product_data: {
          name: product.name,
          description: `Taille : ${item.size}`,
          metadata: { colorway: item.colorway, size: item.size },
        },
        unit_amount: product.price,
      },
      quantity: item.qty,
    });
  }

  if (line_items.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Aucun produit valide' }) };
  }

  /* Compute subtotal to decide free shipping */
  const subtotal = line_items.reduce(
    (sum, li) => sum + li.price_data.unit_amount * li.quantity,
    0
  );

  const shippingOptions = subtotal >= 5000
    ? [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: { amount: 0, currency: 'eur' },
            display_name: 'Livraison offerte',
            delivery_estimate: {
              minimum: { unit: 'business_day', value: 2 },
              maximum: { unit: 'business_day', value: 5 },
            },
          },
        },
        ...SHIPPING,
      ]
    : SHIPPING;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      shipping_address_collection: {
        allowed_countries: ['FR', 'BE', 'LU', 'CH'],
      },
      shipping_options: shippingOptions,
      locale: 'fr',
      success_url: `${process.env.URL}/merci.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.URL}/`,
      metadata: {
        items: JSON.stringify(items.map(i => ({ id: i.id, size: i.size, qty: i.qty }))),
      },
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ url: session.url }),
    };
  } catch (err) {
    console.error('Stripe error:', err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
