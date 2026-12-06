import type { FriendConnection, StudentProfile } from '../types/study';

export interface AuraConnectBackendStatus {
  mode: 'local-free';
  sharedDatabaseConfigured: boolean;
  message: string;
}

export interface PortableAuraProfileCard {
  v: 1;
  auraUid: string;
  displayName: string;
  grade: string;
  rankLabel: string;
  level: number;
  lifetimeXp: number;
  weeklyMinutes: number;
  featuredBadges: string[];
  bio: string;
}

export function getAuraConnectStatus(): AuraConnectBackendStatus {
  return {
    mode: 'local-free',
    sharedDatabaseConfigured: false,
    message:
      'Running in 100% Free Local Mode (IndexedDB only, no paid cloud storage). Friend comparisons work via portable AURA-CARD profile codes without a shared server; cross-device live sync requires configuring a shared backend API.',
  };
}

export function encodePortableProfileCard(card: PortableAuraProfileCard): string {
  const json = JSON.stringify(card);
  const encoded = btoa(unescape(encodeURIComponent(json)));
  return `AURA-CARD:${encoded}`;
}

export function decodePortableProfileCard(raw: string): {
  ok: boolean;
  card?: PortableAuraProfileCard;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('AURA-CARD:')) {
    return { ok: false, error: 'Profile code must start with AURA-CARD:' };
  }
  try {
    const payload = trimmed.slice('AURA-CARD:'.length);
    const json = decodeURIComponent(escape(atob(payload)));
    const parsed = JSON.parse(json) as PortableAuraProfileCard;
    if (
      parsed.v !== 1 ||
      typeof parsed.auraUid !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.lifetimeXp !== 'number'
    ) {
      return { ok: false, error: 'Invalid AURA-CARD data format.' };
    }
    return { ok: true, card: parsed };
  } catch {
    return { ok: false, error: 'Could not decode AURA-CARD profile code.' };
  }
}

export function buildPortableCardFromProfile(params: {
  profile: StudentProfile;
  rankLabel: string;
  level: number;
  lifetimeXp: number;
  weeklyMinutes: number;
}): PortableAuraProfileCard {
  return {
    v: 1,
    auraUid: params.profile.auraUid || 'AURA-100001',
    displayName: params.profile.name,
    grade: params.profile.grade,
    rankLabel: params.rankLabel,
    level: params.level,
    lifetimeXp: params.lifetimeXp,
    weeklyMinutes: params.profile.shareWeeklyStats === false ? 0 : params.weeklyMinutes,
    featuredBadges: params.profile.featuredBadges ?? [],
    bio: params.profile.bio ?? '',
  };
}

export function friendFromPortableCard(card: PortableAuraProfileCard): FriendConnection {
  return {
    id: `friend_${card.auraUid}`,
    auraUid: card.auraUid,
    displayName: card.displayName,
    grade: card.grade,
    rankLabel: card.rankLabel,
    level: card.level,
    lifetimeXp: card.lifetimeXp,
    weeklyMinutes: card.weeklyMinutes,
    featuredBadges: card.featuredBadges,
    bio: card.bio,
    blocked: false,
    addedAt: new Date().toISOString(),
  };
}
