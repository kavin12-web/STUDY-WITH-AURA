import React from 'react';
import type { AuraRankTier } from '../types/study';

interface RankEmblemProps {
  tier: AuraRankTier;
  size?: 'sm' | 'md' | 'lg';
}

const TIER_PALETTE: Record<
  AuraRankTier,
  { outer: string; inner: string; accent: string; stroke: string }
> = {
  BRONZE: { outer: '#9A6338', inner: '#C48A5A', accent: '#F4EAE0', stroke: '#6E4221' },
  SILVER: { outer: '#64748B', inner: '#94A3B8', accent: '#F1F5F9', stroke: '#475569' },
  GOLD: { outer: '#B48324', inner: '#DDA93B', accent: '#FEF6DF', stroke: '#875F12' },
  PLATINUM: { outer: '#1F7A7A', inner: '#49A3A3', accent: '#E4F7F7', stroke: '#145555' },
  DIAMOND: { outer: '#3B6998', inner: '#6898C9', accent: '#EBF3FB', stroke: '#25476B' },
  HEROIC: { outer: '#9E3A64', inner: '#C95E8B', accent: '#FCEBF2', stroke: '#732345' },
  MASTER: { outer: '#6D4C9E', inner: '#9774CA', accent: '#F2ECFC', stroke: '#4C3275' },
  'GRAND MASTER': { outer: '#8C5B18', inner: '#D19937', accent: '#FFF7E0', stroke: '#5C3A0B' },
};

export const RankEmblem: React.FC<RankEmblemProps> = ({ tier, size = 'md' }) => {
  const pal = TIER_PALETTE[tier] ?? TIER_PALETTE.BRONZE;
  const px = size === 'sm' ? 24 : size === 'lg' ? 56 : 36;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 48 48"
      fill="none"
      aria-label={`${tier} rank emblem`}
      className="shrink-0"
    >
      <path
        d="M24 3L41 11V24.5C41 34.4 33.6 42.1 24 45C14.4 42.1 7 34.4 7 24.5V11L24 3Z"
        fill={pal.outer}
        stroke={pal.stroke}
        strokeWidth="2"
      />
      <path
        d="M24 7.5L36.5 13.4V24.2C36.5 31.8 31.1 37.8 24 40.3C16.9 37.8 11.5 31.8 11.5 24.2V13.4L24 7.5Z"
        fill={pal.inner}
      />
      {tier === 'GRAND MASTER' || tier === 'MASTER' || tier === 'HEROIC' ? (
        <path
          d="M24 13L27.4 20L35 21L29.4 26.2L30.8 33.8L24 30.1L17.2 33.8L18.6 26.2L13 21L20.6 20L24 13Z"
          fill={pal.accent}
        />
      ) : (
        <path
          d="M24 13.5L32.5 24L24 34.5L15.5 24L24 13.5Z"
          fill={pal.accent}
        />
      )}
    </svg>
  );
};
