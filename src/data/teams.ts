import { BowlPace, EmblemKind, Player, Team } from '../types/cricket';

interface TeamSeed {
  id: string;
  name: string;
  shortCode: string;
  region: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  emblem: EmblemKind;
  batRating: number;
  bowlRating: number;
  fieldRating: number;
  firstNames: string[];
  lastNames: string[];
}

const TEAM_SEEDS: TeamSeed[] = [
  {
    id: 'india',
    name: 'India',
    shortCode: 'IND',
    region: 'South Asia',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F97316',
    accentColor: '#F8FAFC',
    emblem: 'chakra',
    batRating: 92,
    bowlRating: 89,
    fieldRating: 88,
    firstNames: ['Aarav', 'Rohan', 'Kabir', 'Dev', 'Vihaan', 'Arjun', 'Karan', 'Ishaan', 'Neel', 'Samar', 'Yash'],
    lastNames: ['Verma', 'Sharma', 'Patel', 'Nair', 'Bhatt', 'Rao', 'Malhotra', 'Suri', 'Gill', 'Desai', 'Bose'],
  },
  {
    id: 'pakistan',
    name: 'Pakistan',
    shortCode: 'PAK',
    region: 'South Asia',
    primaryColor: '#047857',
    secondaryColor: '#FDE047',
    accentColor: '#FFFFFF',
    emblem: 'crescent',
    batRating: 87,
    bowlRating: 91,
    fieldRating: 84,
    firstNames: ['Zain', 'Hamza', 'Bilal', 'Usman', 'Tariq', 'Saad', 'Farhan', 'Haris', 'Salman', 'Adeel', 'Kamran'],
    lastNames: ['Malik', 'Khan', 'Qureshi', 'Raza', 'Siddiqui', 'Javed', 'Abbas', 'Aslam', 'Shah', 'Tariq', 'Nawaz'],
  },
  {
    id: 'australia',
    name: 'Australia',
    shortCode: 'AUS',
    region: 'Oceania',
    primaryColor: '#CA8A04',
    secondaryColor: '#14532D',
    accentColor: '#FEF08A',
    emblem: 'southern_star',
    batRating: 90,
    bowlRating: 90,
    fieldRating: 92,
    firstNames: ['Lachlan', 'Cooper', 'Mitchell', 'Blake', 'Riley', 'Caleb', 'Nathan', 'Liam', 'Trent', 'Jordan', 'Scott'],
    lastNames: ['Hogan', 'Doyle', 'Fraser', 'Kemp', 'Dalton', 'Bates', 'Reeves', 'Paine', 'Gunn', 'Webb', 'Miller'],
  },
  {
    id: 'england',
    name: 'England',
    shortCode: 'ENG',
    region: 'Europe',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    accentColor: '#F8FAFC',
    emblem: 'crown',
    batRating: 89,
    bowlRating: 87,
    fieldRating: 89,
    firstNames: ['Oliver', 'Harry', 'Arthur', 'George', 'Theo', 'Henry', 'Sam', 'Ben', 'Charlie', 'Alfie', 'Jack'],
    lastNames: ['Bramwell', 'Sterling', 'Ward', 'Finch', 'Ashford', 'Clarke', 'Barton', 'Wren', 'Hollis', 'Pryce', 'Lowe'],
  },
  {
    id: 'new_zealand',
    name: 'New Zealand',
    shortCode: 'NZL',
    region: 'Oceania',
    primaryColor: '#18181B',
    secondaryColor: '#E2E8F0',
    accentColor: '#38BDF8',
    emblem: 'fern',
    batRating: 87,
    bowlRating: 88,
    fieldRating: 92,
    firstNames: ['Kane', 'Declan', 'Wiremu', 'Tane', 'Hamish', 'Brodie', 'Isaac', 'Reid', 'Cole', 'Kieran', 'Mika'],
    lastNames: ['Matthews', 'Tait', 'Hemi', 'Sutton', 'McLeod', 'Nolan', 'Fulton', 'Rangi', 'Parr', 'Sinclair', 'Reid'],
  },
  {
    id: 'south_africa',
    name: 'South Africa',
    shortCode: 'RSA',
    region: 'Africa',
    primaryColor: '#065F46',
    secondaryColor: '#FBBF24',
    accentColor: '#A7F3D0',
    emblem: 'protea',
    batRating: 88,
    bowlRating: 89,
    fieldRating: 90,
    firstNames: ['Thabo', 'Pieter', 'Kagiso', 'Ruan', 'Darius', 'Lunga', 'Heinrich', 'Marco', 'Siya', 'Willem', 'Zane'],
    lastNames: ['Botha', 'Mokoena', 'Nel', 'Steyn', 'Khumalo', 'Venter', 'Dube', 'Meyer', 'Ndlovu', 'Pretorius', 'Louw'],
  },
  {
    id: 'sri_lanka',
    name: 'Sri Lanka',
    shortCode: 'SLK',
    region: 'South Asia',
    primaryColor: '#1E40AF',
    secondaryColor: '#F59E0B',
    accentColor: '#7F1D1D',
    emblem: 'lion',
    batRating: 84,
    bowlRating: 86,
    fieldRating: 85,
    firstNames: ['Kasun', 'Dilshan', 'Roshan', 'Chamara', 'Nimal', 'Asela', 'Tharindu', 'Mahesh', 'Sahan', 'Lahiru', 'Dinesh'],
    lastNames: ['Perera', 'Silva', 'Fernando', 'Bandara', 'Mendis', 'Dias', 'Peiris', 'Senanayake', 'Ratnayake', 'Kumara', 'Jayasuriya'],
  },
  {
    id: 'west_indies',
    name: 'West Indies',
    shortCode: 'WIN',
    region: 'Caribbean',
    primaryColor: '#881337',
    secondaryColor: '#F59E0B',
    accentColor: '#FDE047',
    emblem: 'trident',
    batRating: 88,
    bowlRating: 84,
    fieldRating: 86,
    firstNames: ['Andre', 'Daren', 'Devon', 'Kieran', 'Rohan', 'Shamar', 'Jaden', 'Marlon', 'Kemar', 'Akeem', 'Nicholas'],
    lastNames: ['Baptiste', 'Holder', 'Edwards', 'Thomas', 'Charles', 'Joseph', 'Chase', 'Ramdin', 'Cottrell', 'Lewis', 'King'],
  },
  {
    id: 'bangladesh',
    name: 'Bangladesh',
    shortCode: 'BAN',
    region: 'South Asia',
    primaryColor: '#064E3B',
    secondaryColor: '#DC2626',
    accentColor: '#A7F3D0',
    emblem: 'tiger',
    batRating: 83,
    bowlRating: 85,
    fieldRating: 84,
    firstNames: ['Tamim', 'Shakib', 'Mushfiq', 'Mahmud', 'Taskin', 'Litton', 'Mehidy', 'Mustafiz', 'Soumya', 'Afif', 'Shoriful'],
    lastNames: ['Hasan', 'Ahmed', 'Islam', 'Rahman', 'Hossain', 'Chowdhury', 'Miah', 'Karim', 'Sarkar', 'Mondal', 'Uddin'],
  },
  {
    id: 'afghanistan',
    name: 'Afghanistan',
    shortCode: 'AFG',
    region: 'Central Asia',
    primaryColor: '#1D4ED8',
    secondaryColor: '#DC2626',
    accentColor: '#10B981',
    emblem: 'peak',
    batRating: 82,
    bowlRating: 88,
    fieldRating: 84,
    firstNames: ['Rashid', 'Ibrahim', 'Rahman', 'Nabi', 'Fazal', 'Naveen', 'Azmat', 'Noor', 'Hashmat', 'Gulbadin', 'Mujeeb'],
    lastNames: ['Zadran', 'Arman', 'Gurbaz', 'Omarzai', 'Farooqi', 'Ahmad', 'Shinwari', 'Shahidi', 'Stanikzai', 'Naib', 'Jan'],
  },
  {
    id: 'ireland',
    name: 'Ireland',
    shortCode: 'IRE',
    region: 'Europe',
    primaryColor: '#15803D',
    secondaryColor: '#F97316',
    accentColor: '#F8FAFC',
    emblem: 'shamrock',
    batRating: 80,
    bowlRating: 82,
    fieldRating: 85,
    firstNames: ['Paul', 'Andrew', 'Lorcan', 'Harry', 'Curtis', 'Mark', 'Joshua', 'Craig', 'Gareth', 'Barry', 'George'],
    lastNames: ['Stirling', 'Balbirnie', 'Tucker', 'Tector', 'Campher', 'Adair', 'Little', 'Young', 'Delany', 'McCarthy', 'Dockrell'],
  },
  {
    id: 'zimbabwe',
    name: 'Zimbabwe',
    shortCode: 'ZIM',
    region: 'Africa',
    primaryColor: '#B91C1C',
    secondaryColor: '#FACC15',
    accentColor: '#16A34A',
    emblem: 'bird',
    batRating: 79,
    bowlRating: 81,
    fieldRating: 83,
    firstNames: ['Sikandar', 'Craig', 'Sean', 'Blessing', 'Richard', 'Ryan', 'Wesley', 'Tadiwa', 'Luke', 'Tendai', 'Wellington'],
    lastNames: ['Raza', 'Ervine', 'Williams', 'Muzarabani', 'Ngarava', 'Burl', 'Madhevere', 'Marumani', 'Jongwe', 'Chatara', 'Masakadza'],
  },
];

function cap(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function buildRoster(seed: TeamSeed): Player[] {
  const roles: Array<{ role: Player['role']; pace: BowlPace }> = [
    { role: 'BAT', pace: 'MEDIUM' },
    { role: 'BAT', pace: 'SPIN' },
    { role: 'BAT', pace: 'MEDIUM' },
    { role: 'WK', pace: 'MEDIUM' },
    { role: 'BAT', pace: 'SPIN' },
    { role: 'ALL', pace: 'MEDIUM' },
    { role: 'ALL', pace: 'SPIN' },
    { role: 'BOWL', pace: 'FAST' },
    { role: 'BOWL', pace: 'SPIN' },
    { role: 'BOWL', pace: 'FAST' },
    { role: 'BOWL', pace: 'FAST' },
  ];

  return roles.map((slot, index) => {
    const batBoost = slot.role === 'BAT' || slot.role === 'WK' ? 6 : slot.role === 'ALL' ? 2 : -14;
    const bowlBoost = slot.role === 'BOWL' ? 8 : slot.role === 'ALL' ? 3 : -18;
    return {
      id: `${seed.id}_p${index + 1}`,
      name: `${cap(seed.firstNames[index])} ${cap(seed.lastNames[index])}`,
      role: slot.role,
      battingHand: index % 4 === 1 ? 'L' : 'R',
      bowlingPace: slot.pace,
      batRating: Math.min(96, Math.max(55, seed.batRating + batBoost - (index % 3) * 2)),
      bowlRating: Math.min(96, Math.max(45, seed.bowlRating + bowlBoost - (index % 2) * 2)),
    };
  });
}

export const TEAMS: Team[] = TEAM_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  shortCode: seed.shortCode,
  region: seed.region,
  primaryColor: seed.primaryColor,
  secondaryColor: seed.secondaryColor,
  accentColor: seed.accentColor,
  emblem: seed.emblem,
  batRating: seed.batRating,
  bowlRating: seed.bowlRating,
  fieldRating: seed.fieldRating,
  players: buildRoster(seed),
}));

export function getTeamById(id: string): Team {
  return TEAMS.find((t) => t.id === id) ?? TEAMS[0];
}
