import React, { useMemo, useState } from 'react';
import {
  Award,
  Copy,
  Shield,
  ShieldBan,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import { RankEmblem } from '../components/RankEmblem';
import {
  buildPortableCardFromProfile,
  decodePortableProfileCard,
  encodePortableProfileCard,
  friendFromPortableCard,
  getAuraConnectStatus,
} from '../services/auraConnectService';
import type { ProfileVisibility } from '../types/study';
import { addDaysToDateKey, toDateKey } from '../utils/studyLogic';

export const AuraConnectModule: React.FC = () => {
  const {
    profile,
    updateProfile,
    rankInfo,
    levelInfo,
    lifetimeXp,
    focusSessions,
    friends,
    upsertRecord,
    removeRecord,
    notify,
  } = useStudy();

  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [importErr, setImportErr] = useState('');
  const status = useMemo(() => getAuraConnectStatus(), []);

  const weeklyMinutes = useMemo(() => {
    const startKey = addDaysToDateKey(toDateKey(), -6);
    return focusSessions
      .filter((s) => s.completedAt.slice(0, 10) >= startKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [focusSessions]);

  const myPortableCode = useMemo(() => {
    const card = buildPortableCardFromProfile({
      profile,
      rankLabel: rankInfo.fullLabel,
      level: levelInfo.minXp === 0 ? 1 : Math.max(1, Math.floor(lifetimeXp / 150) + 1),
      lifetimeXp,
      weeklyMinutes,
    });
    return encodePortableProfileCard(card);
  }, [profile, rankInfo.fullLabel, levelInfo.minXp, lifetimeXp, weeklyMinutes]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(myPortableCode);
      notify('Aura Card Copied', 'Share this AURA-CARD code with classmates to compare study stats offline.', 'success');
    } catch {
      notify('Copy Notice', 'Select the AURA-CARD text and press Ctrl+C / Cmd+C.', 'info');
    }
  };

  const handleImportFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = decodePortableProfileCard(friendCodeInput);
    if (!res.ok || !res.card) {
      setImportErr(res.error ?? 'Invalid AURA-CARD code.');
      return;
    }
    if (res.card.auraUid === profile.auraUid) {
      setImportErr('That is your own AURA-CARD code.');
      return;
    }
    setImportErr('');
    const friend = friendFromPortableCard(res.card);
    await upsertRecord('friends', friend);
    setFriendCodeInput('');
    notify('Friend Added Locally', `${friend.displayName} (${friend.auraUid}) added to your Study Circle.`, 'success');
  };

  const activeFriends = friends.filter((f) => !f.blocked);
  const leaderboardEntries = useMemo(() => {
    const me = {
      id: 'me',
      name: `${profile.name} (You)`,
      uid: profile.auraUid || 'AURA-100001',
      rankLabel: rankInfo.fullLabel,
      lifetimeXp,
      weeklyMinutes,
    };
    const others = activeFriends.map((f) => ({
      id: f.id,
      name: f.displayName,
      uid: f.auraUid,
      rankLabel: f.rankLabel,
      lifetimeXp: f.lifetimeXp,
      weeklyMinutes: f.weeklyMinutes,
    }));
    return [me, ...others].sort((a, b) => b.weeklyMinutes - a.weeklyMinutes);
  }, [profile, rankInfo.fullLabel, lifetimeXp, weeklyMinutes, activeFriends]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="aura-connect" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Aura Connect & Study Identity</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              100% Free Local Mode · Shareable offline AURA-CARD codes with zero paid cloud servers.
            </p>
          </div>
        </div>
        <div
          className="rounded-xl border px-3.5 py-2 text-xs font-bold"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--accent-light-sage)' }}
        >
          Your UID: <span className="font-mono-tabular">{profile.auraUid || 'AURA-100001'}</span>
        </div>
      </div>

      {/* Honest 100% Free Local Mode Banner */}
      <div
        className="rounded-2xl border p-4 flex items-start gap-3 text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
      >
        <Shield className="h-4.5 w-4.5 shrink-0 mt-0.5 text-emerald-700" />
        <div>
          <div className="font-bold">100% Free Architecture · No Paid Cloud Storage</div>
          <p className="mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {status.message}
          </p>
        </div>
      </div>

      {/* My Identity Card & Privacy Controls */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 aura-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RankEmblem tier={rankInfo.tier} size="md" />
              <div>
                <h2 className="text-base font-extrabold">{profile.name}</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {profile.auraUid} · {rankInfo.fullLabel} · {lifetimeXp} XP
                </p>
              </div>
            </div>
            <span className="rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {weeklyMinutes}m this week
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-semibold mb-1">Profile Privacy</label>
              <select
                value={profile.profileVisibility ?? 'friends'}
                onChange={(e) =>
                  void updateProfile({ profileVisibility: e.target.value as ProfileVisibility })
                }
                className="w-full rounded-xl border px-3 py-2"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <option value="public">Public Card</option>
                <option value="friends">Friends Only</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={profile.shareWeeklyStats !== false}
                  onChange={(e) => void updateProfile({ shareWeeklyStats: e.target.checked })}
                  className="accent-emerald-800"
                />
                <span>Include Weekly Study Hours in Card</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Bio / Study Motto</label>
            <input
              type="text"
              value={profile.bio ?? ''}
              onChange={(e) => void updateProfile({ bio: e.target.value })}
              placeholder="Write a calm motto for your Aura Card..."
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
          </div>

          <div className="rounded-xl border p-3 space-y-2" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Portable Offline AURA-CARD Code</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Copy className="h-3 w-3" /> Copy Code
              </button>
            </div>
            <textarea
              readOnly
              rows={2}
              value={myPortableCode}
              className="w-full rounded-lg border bg-white/70 p-2 font-mono text-[10px] select-all"
              style={{ borderColor: 'var(--border-subtle)' }}
            />
          </div>
        </div>

        {/* Add Friend via Portable Card & Study Circle Leaderboard */}
        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={handleImportFriend} className="aura-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-emerald-700" />
              Import Classmate AURA-CARD
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Paste a classmate’s `AURA-CARD:...` code to add them to your local Study Circle.
            </p>
            <textarea
              rows={2}
              value={friendCodeInput}
              onChange={(e) => setFriendCodeInput(e.target.value)}
              placeholder="Paste AURA-CARD:... here"
              className="w-full rounded-xl border p-2.5 font-mono text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            {importErr && <p className="text-xs font-semibold text-red-600">{importErr}</p>}
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Add to Study Circle
            </button>
          </form>

          <div className="aura-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-700" />
              Study Circle Weekly Leaderboard ({leaderboardEntries.length})
            </h2>
            <div className="space-y-2">
              {leaderboardEntries.map((row, idx) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: row.id === 'me' ? 'var(--accent-light-sage)' : 'var(--bg-canvas)' }}
                >
                  <div>
                    <div className="font-bold">
                      #{idx + 1} {row.name}
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      {row.uid} · {row.rankLabel} · {row.lifetimeXp} XP
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-extrabold">{row.weeklyMinutes}m</span>
                    {row.id !== 'me' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const f = friends.find((x) => x.id === row.id);
                            if (f) void upsertRecord('friends', { ...f, blocked: true });
                          }}
                          title="Block user"
                          className="text-amber-700 hover:opacity-80"
                        >
                          <ShieldBan className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeRecord('friends', row.id)}
                          title="Remove friend"
                          className="text-red-600 hover:opacity-80"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Multi-User Collaboration Capabilities Info */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
        <div className="aura-card rounded-2xl p-4 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-700" /> Study Rooms & Group Duels
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Service interface ready. Live shared countdown rooms require connecting a free WebSocket / REST peer server when hosted.
          </p>
        </div>
        <div className="aura-card rounded-2xl p-4 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-amber-700" /> Anti-Abuse Fairness
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Duplicate action deduplication and configurable daily XP caps protect every student’s Rank Points integrity.
          </p>
        </div>
        <div className="aura-card rounded-2xl p-4 space-y-1">
          <div className="font-bold">Privacy Controls</div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Switch your profile visibility between Public, Friends Only, or Private anytime, and manage blocked classmates locally.
          </p>
        </div>
      </div>
    </div>
  );
};
