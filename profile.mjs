import { getStore } from '@netlify/blobs';

const STORE_NAME = 'user-profiles';
const DEFAULT_UNLOCKED = [
  'cloth_tee',
  'cloth_overalls',
  'shoe_default',
  'acc_none',
  'acc_glasses',
  'acc_blush'
];
const DEFAULT_AVATAR = {
  skin: '#FDE2C8',
  hair: 'short',
  clothing: 'cloth_tee',
  shoe: 'shoe_default',
  accessory: 'acc_none'
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function getAuthenticatedUser(context) {
  const user = context?.clientContext?.user;
  if (!user || !user.sub) return null;
  return user;
}

function sanitizeArrayOfStrings(val, maxLen = 500) {
  if (!Array.isArray(val)) return [];
  return Array.from(new Set(val.filter(v => typeof v === 'string').slice(0, maxLen)));
}

export default async (req, context) => {
  const user = getAuthenticatedUser(context);
  if (!user) {
    return jsonResponse({ error: 'Unauthorized. Please sign in with Netlify Identity.' }, 401);
  }

  const store = getStore(STORE_NAME);
  const key = `profile:${user.sub}`;
  const existing = (await store.get(key, { type: 'json' })) || {
    userId: user.sub,
    email: user.email || '',
    name: user.user_metadata?.full_name || (user.email ? user.email.split('@')[0] : 'Explorer'),
    coins: 0,
    unlockedItems: DEFAULT_UNLOCKED,
    avatar: DEFAULT_AVATAR,
    masteredIds: [],
    writtenIds: [],
    mathWonLevels: [],
    totalScore: 0,
    gamesPlayed: 0,
    activityLog: [],
    updatedAt: new Date().toISOString()
  };

  if (req.method === 'GET') {
    return jsonResponse({ profile: existing });
  }

  if (req.method === 'POST') {
    let payload = {};
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON body.' }, 400);
    }

    // Merge progress arrays safely so learning progress isn't accidentally wiped across devices
    const mergedMastered = Array.from(
      new Set([...(existing.masteredIds || []), ...sanitizeArrayOfStrings(payload.masteredIds, 2000)])
    );
    const mergedWritten = Array.from(
      new Set([...(existing.writtenIds || []), ...sanitizeArrayOfStrings(payload.writtenIds, 2000)])
    );
    const mergedMathLevels = Array.from(
      new Set([
        ...(existing.mathWonLevels || []),
        ...(Array.isArray(payload.mathWonLevels) ? payload.mathWonLevels.filter(n => Number.isInteger(n) && n >= 1 && n <= 10) : [])
      ])
    ).sort((a, b) => a - b);

    // Keep unlocked items monotonic (never lose paid purchases during sync)
    const mergedUnlocked = Array.from(
      new Set([
        ...DEFAULT_UNLOCKED,
        ...(existing.unlockedItems || []),
        ...sanitizeArrayOfStrings(payload.unlockedItems, 300)
      ])
    );

    const coinDelta = Number.isFinite(payload.coinDelta) ? Math.max(-500, Math.min(200, Math.round(payload.coinDelta))) : 0;
    const nextCoins = Math.max(0, (Number(existing.coins) || 0) + coinDelta);

    const nextActivity = Array.isArray(existing.activityLog) ? existing.activityLog.slice(-99) : [];
    if (payload.activity && typeof payload.activity.type === 'string') {
      nextActivity.push({
        type: String(payload.activity.type).slice(0, 40),
        detail: String(payload.activity.detail || '').slice(0, 120),
        coins: coinDelta,
        at: new Date().toISOString()
      });
    }

    const updated = {
      ...existing,
      email: user.email || existing.email || '',
      name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim().slice(0, 24) : existing.name,
      coins: coinDelta !== 0 ? nextCoins : (Number.isFinite(payload.coins) ? Math.max(Number(existing.coins) || 0, Math.round(payload.coins)) : existing.coins),
      unlockedItems: mergedUnlocked,
      avatar: payload.avatar && typeof payload.avatar === 'object' ? { ...DEFAULT_AVATAR, ...payload.avatar } : existing.avatar,
      masteredIds: mergedMastered,
      writtenIds: mergedWritten,
      mathWonLevels: mergedMathLevels,
      totalScore: Math.max(Number(existing.totalScore) || 0, Number(payload.totalScore) || 0),
      gamesPlayed: Math.max(Number(existing.gamesPlayed) || 0, Number(payload.gamesPlayed) || 0),
      activityLog: nextActivity,
      updatedAt: new Date().toISOString()
    };

    await store.setJSON(key, updated);
    return jsonResponse({ profile: updated });
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
};
