import { BallColorId, BatStyleId } from '../types/cricket';

export interface BallStyleOption {
  id: BallColorId;
  name: string;
  highlight: string;
  base: string;
  shadow: string;
  seam: string;
  trailRgb: string;
}

export interface BatStyleOption {
  id: BatStyleId;
  name: string;
  gripColor: string;
  bladeColor: string;
  edgeColor: string;
  stickerPrimary: string;
  stickerSecondary: string;
}

export const BALL_COLOR_OPTIONS: BallStyleOption[] = [
  {
    id: 'red_leather',
    name: 'Red Leather',
    highlight: '#F87171',
    base: '#DC2626',
    shadow: '#7F1D1D',
    seam: '#FEF3C7',
    trailRgb: '248, 113, 113',
  },
  {
    id: 'white_odi',
    name: 'White Pro',
    highlight: '#FFFFFF',
    base: '#E2E8F0',
    shadow: '#94A3B8',
    seam: '#1E293B',
    trailRgb: '226, 232, 240',
  },
  {
    id: 'pink_test',
    name: 'Pink Night',
    highlight: '#F9A8D4',
    base: '#EC4899',
    shadow: '#9D174D',
    seam: '#1E293B',
    trailRgb: '244, 114, 182',
  },
  {
    id: 'gold_trophy',
    name: 'Golden Cup',
    highlight: '#FDE68A',
    base: '#F59E0B',
    shadow: '#92400E',
    seam: '#FFFBEB',
    trailRgb: '251, 191, 36',
  },
  {
    id: 'neon_lime',
    name: 'Lime Tape',
    highlight: '#D9F99D',
    base: '#84CC16',
    shadow: '#3F6212',
    seam: '#FFFFFF',
    trailRgb: '163, 230, 53',
  },
  {
    id: 'sky_blue',
    name: 'Electric Blue',
    highlight: '#BAE6FD',
    base: '#0EA5E9',
    shadow: '#075985',
    seam: '#F8FAFC',
    trailRgb: '56, 189, 248',
  },
];

export const BAT_STYLE_OPTIONS: BatStyleOption[] = [
  {
    id: 'english_willow',
    name: 'Classic Willow',
    gripColor: '#0F172A',
    bladeColor: '#E6C280',
    edgeColor: '#92400E',
    stickerPrimary: '#1D4ED8',
    stickerSecondary: '#F59E0B',
  },
  {
    id: 'flame_striker',
    name: 'Flame Striker',
    gripColor: '#991B1B',
    bladeColor: '#F3D4A2',
    edgeColor: '#7C2D12',
    stickerPrimary: '#DC2626',
    stickerSecondary: '#FBBF24',
  },
  {
    id: 'royal_gold',
    name: 'Royal Gold',
    gripColor: '#1E3A8A',
    bladeColor: '#FDE68A',
    edgeColor: '#B45309',
    stickerPrimary: '#F59E0B',
    stickerSecondary: '#1E3A8A',
  },
  {
    id: 'carbon_beast',
    name: 'Carbon Beast',
    gripColor: '#020617',
    bladeColor: '#334155',
    edgeColor: '#0F172A',
    stickerPrimary: '#38BDF8',
    stickerSecondary: '#F59E0B',
  },
  {
    id: 'emerald_thunder',
    name: 'Emerald Thunder',
    gripColor: '#064E3B',
    bladeColor: '#F1F5F9',
    edgeColor: '#475569',
    stickerPrimary: '#10B981',
    stickerSecondary: '#FACC15',
  },
];

export function getBallStyle(id?: BallColorId): BallStyleOption {
  return BALL_COLOR_OPTIONS.find((b) => b.id === id) ?? BALL_COLOR_OPTIONS[0];
}

export function getBatStyle(id?: BatStyleId): BatStyleOption {
  return BAT_STYLE_OPTIONS.find((b) => b.id === id) ?? BAT_STYLE_OPTIONS[0];
}
