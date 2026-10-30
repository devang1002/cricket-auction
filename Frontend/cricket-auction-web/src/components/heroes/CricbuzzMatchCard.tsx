import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, Trophy, Calendar, ExternalLink } from 'lucide-react';
import { Match } from '@/types/cricketHeroes';
import { MatchCountdown } from './MatchCountdown';

interface CricbuzzMatchCardProps {
  match: Match;
  isSelected?: boolean;
  onSelect?: (match: Match) => void;
  className?: string;
  showPointsTableModal?: (tournamentId: number) => void;
}

export const CricbuzzMatchCard: React.FC<CricbuzzMatchCardProps> = ({
  match,
  isSelected = false,
  onSelect,
  className = '',
  showPointsTableModal,
}) => {
  const isLive = match.status === 'Live';
  const isCompleted = match.status === 'Completed';
  const isUpcoming = match.status === 'Upcoming' || match.status === 'Scheduled';
  const isScheduled = match.status === 'Scheduled' || match.status === 'Upcoming';

  const team1Score = match.team1ScoreSummary || match.team1Score;
  const team2Score = match.team2ScoreSummary || match.team2Score;

  const isTeam1Batting = isLive && (
    match.currentBattingTeamId === match.team1Id ||
    (!match.currentBattingTeamId && Boolean(team1Score && !team2Score))
  );
  const isTeam2Batting = isLive && (
    match.currentBattingTeamId === match.team2Id ||
    (!match.currentBattingTeamId && Boolean(team2Score && !team1Score))
  );

  const getFormatLabel = () => {
    const raw = (match.matchType || 'T20').toUpperCase();
    if (raw.includes('TEST') || raw.includes('FIRST') || raw === 'FC') return 'FC';
    if (raw.includes('T20')) return raw.includes('I') ? 'T20I' : 'T20';
    if (raw.includes('ODI') || raw.includes('50') || raw.includes('ONE')) return 'ODI';
    if (raw.includes('100')) return '100';
    return raw;
  };

  const getFormatBadgeStyle = () => {
    const label = getFormatLabel();
    if (label === 'FC' || label === 'TEST') {
      return 'bg-red-600 text-white border-red-500';
    }
    if (label === 'T20I' || label === 'T20' || label === '100') {
      return 'bg-slate-800 text-slate-200 border-slate-700';
    }
    if (label === 'ODI') {
      return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
    }
    return 'bg-slate-800 text-slate-300 border-slate-700';
  };

  const getStatusText = () => {
    if (isLive) {
      return match.liveMatchStatusText || match.resultSummary || 'Match in progress';
    }
    if (isCompleted) {
      return match.resultSummary || `${match.winnerTeamName || 'Match'} won`;
    }
    if (match.matchDate) {
      try {
        const dateObj = new Date(match.matchDate);
        const formattedDate = dateObj.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric'
        });
        return match.startTime ? `${formattedDate} • ${match.startTime}` : `${formattedDate} • Scheduled`;
      } catch {
        return match.venue ? `Upcoming at ${match.venue}` : 'Fixture Scheduled';
      }
    }
    return match.venue ? `Upcoming at ${match.venue}` : 'Fixture Scheduled';
  };

  const statusTextColor = isLive
    ? 'text-rose-400 font-bold'
    : isCompleted
    ? 'text-blue-400 font-semibold'
    : 'text-slate-400 font-medium';

  return (
    <div
      onClick={() => onSelect && onSelect(match)}
      className={`rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-sm select-none ${
        onSelect ? 'cursor-pointer' : ''
      } ${
        isSelected
          ? 'bg-slate-900 border-blue-500 ring-2 ring-blue-500/40 shadow-lg'
          : 'bg-slate-900/90 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
      } ${className}`}
    >
      {/* 1. Header: Match Info & Format Badge */}
      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2 border-b border-slate-800/60">
        <div className="flex items-center gap-1.5 min-w-0">
          {isLive && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
          )}
          {isScheduled && (
            <Calendar className="w-3 h-3 text-blue-400 shrink-0" />
          )}
          <span className="text-xs font-mono font-medium text-slate-300 truncate" title={`${match.matchNumber || ''} ${match.tournamentName || match.matchType}`}>
            {match.matchNumber ? `${match.matchNumber} • ` : ''}
            {match.tournamentName || match.season || match.matchType || 'Match'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isSelected && (
            <span className="text-[9px] font-mono font-black text-blue-400 uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/30">
              Active
            </span>
          )}
          <span className={`px-2 py-0.5 rounded-sm text-[10px] font-mono font-bold uppercase tracking-wider border ${getFormatBadgeStyle()}`}>
            {getFormatLabel()}
          </span>
        </div>
      </div>

      {/* 2. Middle: Teams & Scores */}
      <div className="px-4 py-3 space-y-2.5 font-mono">
        {/* Team 1 */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {match.team1Logo ? (
              <img
                src={match.team1Logo}
                alt={match.team1Name}
                className="w-5 h-5 rounded-full object-cover shrink-0 border border-slate-700"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-[9px] font-black text-white shrink-0">
                {(match.team1ShortName || match.team1Name || 'T1').slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className={`text-sm truncate font-semibold ${isTeam1Batting ? 'text-white font-bold' : 'text-slate-200'}`}>
              {match.team1ShortName || match.team1Name}
            </span>
            {isTeam1Batting && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse shrink-0" title="Batting" />
            )}
            {isCompleted && match.winnerTeamId === match.team1Id && (
              <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
            )}
          </div>

          <div className="text-right shrink-0">
            <span className={`text-sm font-bold tracking-tight ${
              isTeam1Batting ? 'text-white font-black' : 'text-slate-300'
            }`}>
              {team1Score || (isUpcoming ? '-' : 'Yet to bat')}
            </span>
          </div>
        </div>

        {/* Team 2 */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {match.team2Logo ? (
              <img
                src={match.team2Logo}
                alt={match.team2Name}
                className="w-5 h-5 rounded-full object-cover shrink-0 border border-slate-700"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center text-[9px] font-black text-white shrink-0">
                {(match.team2ShortName || match.team2Name || 'T2').slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className={`text-sm truncate font-semibold ${isTeam2Batting ? 'text-white font-bold' : 'text-slate-200'}`}>
              {match.team2ShortName || match.team2Name}
            </span>
            {isTeam2Batting && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse shrink-0" title="Batting" />
            )}
            {isCompleted && match.winnerTeamId === match.team2Id && (
              <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
            )}
          </div>

          <div className="text-right shrink-0">
            <span className={`text-sm font-bold tracking-tight ${
              isTeam2Batting ? 'text-white font-black' : 'text-slate-300'
            }`}>
              {team2Score || (isUpcoming ? '-' : 'Yet to bat')}
            </span>
          </div>
        </div>

        {/* Status Text Line — for scheduled matches, show live countdown */}
        <div className="pt-1 text-xs truncate">
          {(isScheduled || isUpcoming) && match.matchDate ? (
            <MatchCountdown
              matchDate={match.matchDate}
              startTime={match.startTime}
              status={match.status}
              variant="pill"
              className="!items-start"
            />
          ) : (
            <span className={`truncate block font-mono text-[11px] leading-relaxed ${statusTextColor}`}>
              {getStatusText()}
            </span>
          )}
        </div>
      </div>

      {/* 3. Footer Action Links (Cricbuzz Style) */}
      <div className="px-4 py-2 bg-slate-950/70 border-t border-slate-800/80 flex items-center justify-end gap-3 text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400">
        {match.tournamentId && showPointsTableModal && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              showPointsTableModal(match.tournamentId!);
            }}
            className="hover:text-amber-400 transition cursor-pointer"
          >
            Points Table
          </button>
        )}

        {isLive && (
          <Link
            to={`/heroes/admin/scorer?matchId=${match.id}`}
            onClick={(e) => e.stopPropagation()}
            className="text-rose-400 hover:text-rose-300 transition flex items-center gap-1"
          >
            <Radio className="w-2.5 h-2.5 animate-pulse" /> Live Scorer
          </Link>
        )}

        <Link
          to={`/heroes/matches/${match.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-blue-400 hover:text-blue-300 transition flex items-center gap-0.5"
        >
          Scorecard <ExternalLink className="w-2.5 h-2.5" />
        </Link>
      </div>
    </div>
  );
};
