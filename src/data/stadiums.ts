export interface StadiumVenue {
  id: string;
  name: string;
  city: string;
  capacity: string;
  turfDayA: string;
  turfDayB: string;
  turfNightA: string;
  turfNightB: string;
  standColor: string;
  standTrimColor: string;
  cushionColor: string;
  pitchColorTop: string;
  pitchColorBottom: string;
  skyTopDay: string;
  skyBottomDay: string;
  skyTopNight: string;
  skyBottomNight: string;
}

export const STADIUM_VENUES: StadiumVenue[] = [
  {
    id: 'emerald_royal',
    name: 'Royal Emerald Stadium',
    city: 'Championship Park',
    capacity: '88,000',
    turfDayA: '#16A34A',
    turfDayB: '#22C55E',
    turfNightA: '#0E4F33',
    turfNightB: '#146240',
    standColor: '#1E3A8A',
    standTrimColor: '#F59E0B',
    cushionColor: '#2563EB',
    pitchColorTop: '#D6B98D',
    pitchColorBottom: '#BC9A6A',
    skyTopDay: '#1D4ED8',
    skyBottomDay: '#93C5FD',
    skyTopNight: '#040914',
    skyBottomNight: '#172554',
  },
  {
    id: 'crimson_pavilion',
    name: 'Sunset Crimson Pavilion',
    city: 'Grand Harbor',
    capacity: '74,000',
    turfDayA: '#15803D',
    turfDayB: '#16A34A',
    turfNightA: '#124628',
    turfNightB: '#185934',
    standColor: '#7F1D1D',
    standTrimColor: '#FBBF24',
    cushionColor: '#B91C1C',
    pitchColorTop: '#E2BA87',
    pitchColorBottom: '#C79B63',
    skyTopDay: '#0369A1',
    skyBottomDay: '#FDE68A',
    skyTopNight: '#1A0B14',
    skyBottomNight: '#451A2B',
  },
  {
    id: 'sapphire_dome',
    name: 'Sapphire Twilight Dome',
    city: 'Coastal Bay',
    capacity: '96,000',
    turfDayA: '#0D9488',
    turfDayB: '#14B8A6',
    turfNightA: '#0A4744',
    turfNightB: '#0F5E59',
    standColor: '#0F172A',
    standTrimColor: '#38BDF8',
    cushionColor: '#0284C7',
    pitchColorTop: '#C9AD82',
    pitchColorBottom: '#AC8F63',
    skyTopDay: '#0F766E',
    skyBottomDay: '#99F6E4',
    skyTopNight: '#020617',
    skyBottomNight: '#0C4A6E',
  },
  {
    id: 'golden_oval',
    name: 'Golden Heritage Oval',
    city: 'Highland Gardens',
    capacity: '82,000',
    turfDayA: '#65A30D',
    turfDayB: '#84CC16',
    turfNightA: '#2C4A12',
    turfNightB: '#3B6119',
    standColor: '#451A03',
    standTrimColor: '#FACC15',
    cushionColor: '#D97706',
    pitchColorTop: '#DFC59B',
    pitchColorBottom: '#C2A475',
    skyTopDay: '#2563EB',
    skyBottomDay: '#BFDBFE',
    skyTopNight: '#09090B',
    skyBottomNight: '#27272A',
  },
  {
    id: 'violet_coliseum',
    name: 'Amethyst Night Coliseum',
    city: 'Metro Crescent',
    capacity: '92,000',
    turfDayA: '#059669',
    turfDayB: '#10B981',
    turfNightA: '#0B4635',
    turfNightB: '#115B46',
    standColor: '#4C1D95',
    standTrimColor: '#F472B6',
    cushionColor: '#7C3AED',
    pitchColorTop: '#CFAF80',
    pitchColorBottom: '#B28F5E',
    skyTopDay: '#4338CA',
    skyBottomDay: '#C7D2FE',
    skyTopNight: '#090418',
    skyBottomNight: '#2E1065',
  },
];

export function getVenueById(id?: string): StadiumVenue {
  return STADIUM_VENUES.find((v) => v.id === id) ?? STADIUM_VENUES[0];
}

export function pickVenueForMatch(seedStr: string, explicitId?: string): StadiumVenue {
  if (explicitId) return getVenueById(explicitId);
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) | 0;
  }
  return STADIUM_VENUES[Math.abs(hash) % STADIUM_VENUES.length];
}
