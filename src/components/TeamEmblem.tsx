import React from 'react';
import { Team } from '../types/cricket';

interface TeamEmblemProps {
  team: Team;
  size?: number;
  className?: string;
}

export const TeamEmblem: React.FC<TeamEmblemProps> = ({ team, size = 40, className = '' }) => {
  const renderMotif = () => {
    switch (team.emblem) {
      case 'chakra':
        return (
          <g stroke={team.secondaryColor} strokeWidth="2.2" fill="none">
            <circle cx="24" cy="24" r="9" />
            <circle cx="24" cy="24" r="2.2" fill={team.accentColor} />
            <line x1="24" y1="15" x2="24" y2="33" />
            <line x1="15" y1="24" x2="33" y2="24" />
            <line x1="17.6" y1="17.6" x2="30.4" y2="30.4" />
            <line x1="30.4" y1="17.6" x2="17.6" y2="30.4" />
          </g>
        );
      case 'crown':
        return (
          <path
            d="M12 31 L14 18 L20 23 L24 14 L28 23 L34 18 L36 31 Z M13 33 H35 V36 H13 Z"
            fill={team.secondaryColor}
          />
        );
      case 'southern_star':
        return (
          <g fill={team.secondaryColor}>
            <circle cx="24" cy="14" r="2.6" />
            <circle cx="15" cy="22" r="2.2" />
            <circle cx="33" cy="21" r="2.2" />
            <circle cx="24" cy="34" r="2.8" />
            <circle cx="28" cy="27" r="1.6" />
          </g>
        );
      case 'fern':
        return (
          <path
            d="M24 36 C24 27 26 19 33 13 C27 16 23 20 22 25 C20 20 17 16 14 14 C18 19 20 26 20 36 Z"
            fill={team.secondaryColor}
          />
        );
      case 'protea':
        return (
          <path
            d="M24 12 L29 21 L36 20 L31 28 L24 35 L17 28 L12 20 L19 21 Z"
            fill={team.secondaryColor}
          />
        );
      case 'crescent':
        return (
          <g fill={team.secondaryColor}>
            <path d="M26 13 A11 11 0 1 0 33 32 A8.5 8.5 0 1 1 26 13 Z" />
            <circle cx="29" cy="21" r="2.8" fill={team.accentColor} />
          </g>
        );
      case 'lion':
        return (
          <path
            d="M16 32 L18 19 L24 13 L30 19 L32 32 L24 28 Z M21 21 H27 V24 H21 Z"
            fill={team.secondaryColor}
          />
        );
      case 'trident':
        return (
          <path
            d="M22 36 V15 L24 11 L26 15 V36 Z M16 15 V23 C16 26 20 28 24 28 C28 28 32 26 32 23 V15 L30 17 V22 C30 24 27 25 24 25 C21 25 18 24 18 22 V17 Z"
            fill={team.secondaryColor}
          />
        );
      case 'tiger':
        return (
          <g fill={team.secondaryColor}>
            <path d="M14 29 L18 17 L24 21 L30 17 L34 29 L24 35 Z" />
            <circle cx="20" cy="24" r="1.8" fill={team.accentColor} />
            <circle cx="28" cy="24" r="1.8" fill={team.accentColor} />
          </g>
        );
      case 'peak':
        return (
          <path
            d="M10 33 L19 16 L24 24 L29 14 L38 33 Z"
            fill={team.secondaryColor}
          />
        );
      case 'shamrock':
        return (
          <g fill={team.secondaryColor}>
            <circle cx="24" cy="17" r="4.5" />
            <circle cx="19" cy="25" r="4.5" />
            <circle cx="29" cy="25" r="4.5" />
            <rect x="22.8" y="25" width="2.4" height="10" rx="1" />
          </g>
        );
      case 'bird':
      default:
        return (
          <path
            d="M14 31 L22 14 L29 19 L34 15 L28 31 L24 35 Z"
            fill={team.secondaryColor}
          />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-label={`${team.name} emblem`}
    >
      <path
        d="M8 8 H40 V25 C40 34 31 41 24 44 C17 41 8 34 8 25 V8 Z"
        fill={team.primaryColor}
        stroke={team.accentColor}
        strokeWidth="2.2"
      />
      {renderMotif()}
    </svg>
  );
};
