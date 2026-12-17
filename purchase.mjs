import { getStore } from '@netlify/blobs';

const STORE_NAME = 'user-profiles';
const ITEM_PRICES = {
  "cloth_tee": 0,
  "cloth_overalls": 0,
  "cloth_dress": 30,
  "cloth_yellow_dress": 30,
  "cloth_rainbow": 35,
  "cloth_hoodie": 40,
  "cloth_suit": 45,
  "cloth_chef": 50,
  "cloth_cape": 50,
  "cloth_puffer": 35,
  "cloth_jeans": 30,
  "cloth_white_pants": 30,
  "cloth_red_shorts": 30,
  "cloth_green_skirt": 35,
  "cloth_gundam": 50,
  "cloth_army": 40,
  "cloth_knight": 50,
  "cloth_elsa": 50,
  "cloth_fairy": 45,
  "cloth_tiedye": 35,
  "cloth_teenieping": 50,
  "cloth_po": 45,
  "cloth_dipsy": 45,
  "cloth_lala": 45,
  "cloth_tinkywinky": 45,
  "cloth_cupcake": 40,
  "cloth_djcatnip": 50,
  "cloth_police": 45,
  "cloth_firefighter": 45,
  "cloth_doctor": 45,
  "shoe_default": 0,
  "shoe_black_pumas": 30,
  "shoe_white_runners": 30,
  "shoe_pink_platforms": 35,
  "shoe_fluffy_slippers": 30,
  "shoe_unicorn_slippers": 40,
  "shoe_red_flats": 30,
  "shoe_leopard_flats": 35,
  "shoe_army_boots": 40,
  "acc_none": 0,
  "acc_glasses": 0,
  "acc_blush": 0,
  "acc_sunglasses": 30,
  "acc_bunny": 35,
  "acc_crown": 45,
  "acc_wizard": 50,
  "acc_knight_helmet": 45,
  "acc_diamond_set": 50,
  "acc_pearl_set": 45,
  "acc_teddy_bear": 35,
  "acc_fluffy_bunny": 35,
  "acc_cat_ears": 30,
  "acc_fairy_wand_crown": 50,
  "acc_witch_hat": 40,
  "acc_police_hat": 35,
  "acc_fire_helmet": 35,
  "acc_stethoscope": 35
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export default async (req, context) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const user = context?.clientContext?.user;
  if (!user || !user.sub) {
    return jsonResponse({ error: 'Unauthorized. Please sign in with Netlify Identity.' }, 401);
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
  if (!(itemId in ITEM_PRICES)) {
    return jsonResponse({ error: `Unknown shop item: ${itemId}` }, 400);
  }

  const price = ITEM_PRICES[itemId];
  const store = getStore(STORE_NAME);
  const key = `profile:${user.sub}`;
  const existing = (await store.get(key, { type: 'json' })) || {
    userId: user.sub,
    email: user.email || '',
    coins: 0,
    unlockedItems: ['cloth_tee', 'cloth_overalls', 'shoe_default', 'acc_none', 'acc_glasses', 'acc_blush'],
    activityLog: []
  };

  const unlocked = new Set(Array.isArray(existing.unlockedItems) ? existing.unlockedItems : []);
  if (unlocked.has(itemId)) {
    return jsonResponse({ ok: true, alreadyOwned: true, profile: existing });
  }

  const currentCoins = Number(existing.coins) || 0;
  if (currentCoins < price) {
    return jsonResponse(
      { error: 'Not enough coins', required: price, balance: currentCoins },
      400
    );
  }

  unlocked.add(itemId);
  const activityLog = Array.isArray(existing.activityLog) ? existing.activityLog.slice(-99) : [];
  activityLog.push({
    type: 'purchase',
    detail: `Unlocked ${itemId}`,
    coins: -price,
    at: new Date().toISOString()
  });

  const updated = {
    ...existing,
    coins: currentCoins - price,
    unlockedItems: Array.from(unlocked),
    activityLog,
    updatedAt: new Date().toISOString()
  };

  await store.setJSON(key, updated);
  return jsonResponse({ ok: true, itemId, price, profile: updated });
};
