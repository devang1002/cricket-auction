import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { playerApi } from '../../api/playerApi';
import { teamApi } from '../../api/teamApi';
import { 
  Player, 
  PlayerRegistration, 
  Team, 
  TeamSquadMember, 
  PlayerType,
  RegistrationStatus,
  PlayerAuctionStatus
} from '../../types';
import { 
  formatCurrency, 
  formatPlayerType, 
  formatBattingStyle, 
  formatBowlingStyle
} from '../../utils/formatters';
import { 
  User as UserIcon, 
  ShieldCheck, 
  Clock, 
  Trophy, 
  Users, 
  Coins, 
  Gavel, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  PlusCircle, 
  Sparkles,
  Award,
  Globe,
  Activity,
  Layers
} from 'lucide-react';

export const PlayerProfileHub: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [player, setPlayer] = useState<Player | null>(null);
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [signedTeams, setSignedTeams] = useState<{ [seasonId: number]: { team: Team; squad: TeamSquadMember[]; boughtPrice: number } }>({});
  const [activeTab, setActiveTab] = useState<'my-team' | 'nominations' | 'career'>('my-team');

  useEffect(() => {
    const loadPlayerData = async () => {
      setLoading(true);
      try {
        // 1. Fetch player by matching displayName / fullName or search
        const searchTerm = user?.fullName || user?.username || '';
        const pagedPlayers = await playerApi.getPlayers({ search: searchTerm, pageSize: 50 });
        const playerList = pagedPlayers?.items || [];
        
        // Find exact or closest match
        const lowerSearch = searchTerm.trim().toLowerCase();
        const foundPlayer = (lowerSearch
          ? playerList.find(p => 
              (p.displayName && p.displayName.toLowerCase() === lowerSearch) ||
              (`${p.firstName || ''} ${p.lastName || ''}`.trim().toLowerCase() === lowerSearch)
            )
          : null) || playerList[0] || null;

        if (foundPlayer) {
          // Fetch full detailed player info
          const detailed = await playerApi.getPlayerById(foundPlayer.id);
          setPlayer(detailed);

          // 2. Fetch all registrations for this player
          const allRegs = await playerApi.getRegistrations();
          const playerRegs = allRegs.filter(r => r.playerId === foundPlayer.id);
          setRegistrations(playerRegs);

          // 3. Check which team(s) bought this player by checking squads
          const allTeams = await teamApi.getTeams();
          const teamsMap: { [seasonId: number]: { team: Team; squad: TeamSquadMember[]; boughtPrice: number } } = {};

          await Promise.all(
            allTeams.map(async (t) => {
              try {
                const sq = await teamApi.getTeamSquad(t.id);
                const match = sq.find(m => 
                  (m.playerId && foundPlayer.id && m.playerId === foundPlayer.id) ||
                  (Boolean(m.playerName) && Boolean(foundPlayer.displayName) && m.playerName.toLowerCase() === foundPlayer.displayName.toLowerCase())
                );
                if (match) {
                  teamsMap[t.seasonId || 1] = {
                    team: t,
                    squad: sq,
                    boughtPrice: match.boughtPrice || 0
                  };
                }
              } catch {
                // Ignore single team squad fail
              }
            })
          );
          setSignedTeams(teamsMap);
        }
      } catch (err) {
        console.error('Failed to load player hub profile', err);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadPlayerData();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400 font-mono text-xs flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        <span>Loading Player Profile & Team Data...</span>
      </div>
    );
  }

  const primarySignedSeason = Object.keys(signedTeams)[0];
  const primarySignedInfo = primarySignedSeason ? signedTeams[Number(primarySignedSeason)] : null;

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Player Profile & Franchise Hub"
        subtitle="Manage your tournament nominations, view signed franchise rosters, and track live auction status"
        badge="PLAYER PORTAL"
      >
        <div className="flex items-center space-x-3">
          <Link
            to="/league-register"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-500/20 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Nominate for League</span>
          </Link>
          <Link
            to="/gallery/teams"
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs flex items-center space-x-1.5 transition"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>View All Franchises</span>
          </Link>
        </div>
      </PageHeader>

      {/* Main Player Profile Banner */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 bg-slate-900/80 shadow-2xl relative overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            {/* Player Avatar */}
            <div className="relative group">
              <img
                src={player?.profileImage || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=200'}
                alt={player?.displayName || user?.fullName || 'Player'}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-amber-500/40 shadow-2xl shadow-amber-500/10"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=200';
                }}
              />
              <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-black uppercase font-mono shadow-md">
                Active
              </div>
            </div>

            {/* Identity Info */}
            <div className="space-y-2">
              <div className="flex items-center justify-center sm:justify-start space-x-2 flex-wrap gap-1">
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold text-xs uppercase tracking-wider font-mono">
                  {player?.playerType ? formatPlayerType(player.playerType) : 'Cricketer'}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-slate-800 text-slate-300 font-mono text-xs">
                  {player?.country || 'India'} {player?.isOverseas ? '✈️ (Overseas)' : '🇮🇳 (Domestic)'}
                </span>
                {player?.isWicketKeeper && (
                  <span className="px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-mono text-xs">
                    🧤 Wicket-Keeper
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white font-display tracking-tight">
                {player?.displayName || user?.fullName || user?.username}
              </h1>

              <div className="flex items-center justify-center sm:justify-start space-x-4 text-xs text-slate-400 font-mono flex-wrap">
                <span>🏏 Batting: <strong className="text-slate-200">{player?.battingStyle ? formatBattingStyle(player.battingStyle) : 'Right-Hand Bat'}</strong></span>
                <span>⚡ Bowling: <strong className="text-slate-200">{player?.bowlingStyle ? formatBowlingStyle(player.bowlingStyle) : 'Right-Arm Fast'}</strong></span>
              </div>
            </div>
          </div>

          {/* Player Status Snapshot */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 min-w-[240px] text-xs font-mono">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-slate-400">Signed Franchise:</span>
              {primarySignedInfo ? (
                <span className="font-bold text-amber-400 flex items-center space-x-1">
                  <span>🏆 {primarySignedInfo.team.teamName}</span>
                </span>
              ) : (
                <span className="text-slate-500 italic">In Auction Pool</span>
              )}
            </div>

            {primarySignedInfo && (
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400">Sold Price:</span>
                <span className="font-extrabold text-emerald-400 text-sm">
                  {formatCurrency(primarySignedInfo.boughtPrice)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-slate-400">Leagues Applied:</span>
              <span className="font-bold text-white">{registrations.length} Tournaments</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-3 mt-8 pt-6 border-t border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('my-team')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
              activeTab === 'my-team'
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>My Signed Franchise & Squad ({primarySignedInfo ? 1 : 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('nominations')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
              activeTab === 'nominations'
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Gavel className="w-4 h-4" />
            <span>Tournament Registrations & Status ({registrations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('career')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
              activeTab === 'career'
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Career Profile & Bio</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MY SIGNED FRANCHISE & SQUAD */}
      {activeTab === 'my-team' && (
        <div className="space-y-6">
          {primarySignedInfo ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 bg-slate-900/70 shadow-2xl space-y-6">
              {/* Franchise Banner */}
              <div className="flex flex-wrap items-center justify-between pb-6 border-b border-slate-800 gap-4">
                <div className="flex items-center space-x-4">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-sm text-black font-mono shadow-xl"
                    style={{ backgroundColor: primarySignedInfo.team.primaryColor || '#f59e0b' }}
                  >
                    {primarySignedInfo.team.shortCode || primarySignedInfo.team.teamName.slice(0, 3)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px] uppercase font-mono">
                        ✓ OFFICIALLY SIGNED
                      </span>
                    </div>
                    <h2 className="text-2xl font-black text-white font-display mt-0.5">
                      {primarySignedInfo.team.teamName}
                    </h2>
                    <p className="text-xs text-slate-400 font-mono">
                      Owner: <strong className="text-slate-200">{primarySignedInfo.team.ownerName || 'Board'}</strong> • Home City: {primarySignedInfo.team.homeCity || 'India'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-xs font-mono bg-slate-950 px-4 py-3 rounded-2xl border border-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Your Bought Price</div>
                    <div className="text-base font-black text-emerald-400">{formatCurrency(primarySignedInfo.boughtPrice)}</div>
                  </div>
                  <div className="w-px h-8 bg-slate-800" />
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Total Squad Size</div>
                    <div className="text-base font-black text-white">{primarySignedInfo.squad.length} Players</div>
                  </div>
                  <div className="w-px h-8 bg-slate-800" />
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Remaining Purse</div>
                    <div className="text-base font-black text-amber-400">{formatCurrency(primarySignedInfo.team.currentPurse)}</div>
                  </div>
                </div>
              </div>

              {/* Teammates Squad Roster */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider flex items-center space-x-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Official Franchise Teammates ({primarySignedInfo.squad.length})</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    ✈️ Overseas: {primarySignedInfo.squad.filter(s => s.isOverseas).length}/{primarySignedInfo.team.maxForeignPlayers}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {primarySignedInfo.squad.map((teammate) => {
                    const isMe = Boolean(
                      (teammate.playerId && player?.id && teammate.playerId === player.id) ||
                      (teammate.playerName && player?.displayName && teammate.playerName.toLowerCase() === player.displayName.toLowerCase())
                    );
                    return (
                      <div
                        key={teammate.id}
                        className={`p-3.5 rounded-2xl border transition flex items-center justify-between ${
                          isMe
                            ? 'bg-amber-500/10 border-amber-500/50 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30'
                            : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-3 overflow-hidden">
                          <img
                            src={teammate.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80'}
                            alt={teammate.playerName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80';
                            }}
                          />
                          <div className="overflow-hidden">
                            <div className="font-bold text-white text-xs flex items-center space-x-1.5 truncate">
                              <span>{teammate.playerName}</span>
                              {isMe && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">YOU</span>}
                              {teammate.isCaptain && <span className="px-1.5 py-0.2 rounded bg-yellow-400 text-black font-black text-[9px]">C</span>}
                              {teammate.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                              {formatPlayerType(teammate.playerType)} • {teammate.country}
                            </div>
                          </div>
                        </div>

                        <div className="text-right font-mono shrink-0 ml-2">
                          <div className="text-xs font-bold text-amber-400">{formatCurrency(teammate.boughtPrice)}</div>
                          <div className="text-[9px] text-slate-500">{teammate.isRetained ? 'Retained' : 'Signed'}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-12 text-center border border-slate-800 bg-slate-900/60 max-w-xl mx-auto space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
                <Gavel className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white font-display">Awaiting Auction Bidding</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                You are registered in the tournament player pool! Once the live auction begins and a franchise wins the hammer for your profile, your signed team and teammate roster will appear here.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <Link
                  to="/gallery/teams"
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                >
                  Explore League Franchises (View Only)
                </Link>
                <Link
                  to="/league-register"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold transition"
                >
                  Apply to Another League
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TOURNAMENT REGISTRATIONS & STATUS */}
      {activeTab === 'nominations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              My League Nominations & Applications ({registrations.length})
            </h3>
            <Link
              to="/league-register"
              className="text-xs font-bold text-amber-400 hover:underline flex items-center space-x-1"
            >
              <span>+ Apply for New League</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {registrations.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {registrations.map((reg) => {
                const isApproved = reg.registrationStatus === RegistrationStatus.Approved || (reg.registrationStatus as any) === 2 || (reg.registrationStatus as any) === 'Approved';
                const isPending = reg.registrationStatus === RegistrationStatus.Pending || (reg.registrationStatus as any) === 1 || (reg.registrationStatus as any) === 'Pending';
                const isSold = reg.auctionStatus === PlayerAuctionStatus.Sold || (reg.auctionStatus as any) === 4 || (reg.auctionStatus as any) === 'Sold';

                return (
                  <div
                    key={reg.id}
                    className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] text-slate-500 font-mono uppercase">Tournament / Auction</span>
                        <h4 className="text-lg font-black text-white font-display">
                          {reg.auctionName || `Auction #${reg.auctionId}`}
                        </h4>
                      </div>

                      {/* Approval Badge */}
                      {isApproved ? (
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold font-mono flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>APPROVED</span>
                        </span>
                      ) : isPending ? (
                        <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 text-xs font-bold font-mono flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>PENDING REVIEW</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 text-xs font-bold font-mono">
                          REJECTED
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <div>
                        <span className="text-slate-500">Base Price:</span>
                        <div className="font-bold text-amber-400">{formatCurrency(reg.basePrice)}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Category:</span>
                        <div className="font-bold text-slate-200">{reg.categoryName || 'Standard'}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Jersey:</span>
                        <div className="font-bold text-slate-200">{reg.jerseyNumber ? `#${reg.jerseyNumber}` : 'N/A'}</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Auction Outcome:</span>
                        <div className={`font-bold ${isSold ? 'text-emerald-400' : 'text-slate-400'}`}>
                          {isSold ? '✓ SOLD' : 'In Pool'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-8 border border-slate-800 bg-slate-900/50 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <h4 className="text-sm font-bold text-white">No Nominations Found</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                You haven't submitted a player nomination application yet. Nominate your profile now to join upcoming league auctions.
              </p>
              <Link
                to="/league-register"
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs"
              >
                <span>+ Self Nominate as Player</span>
              </Link>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CAREER STATS & BIO */}
      {activeTab === 'career' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 bg-slate-900/60 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white font-display">Player Career Overview & Biography</h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Matches</div>
              <div className="text-2xl font-black text-white font-mono mt-1">
                {player?.careerStats?.matches || 0}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Total Runs</div>
              <div className="text-2xl font-black text-amber-400 font-mono mt-1">
                {player?.careerStats?.runs || 0}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Total Wickets</div>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                {player?.careerStats?.wickets || 0}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Strike Rate</div>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                {player?.careerStats?.strikeRate || '0.00'}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase font-mono">Biography & Scouting Notes</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {player?.biography || 'No biography recorded yet. Nominated as verified player for league auctions.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
