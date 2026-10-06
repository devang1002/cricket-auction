import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { teamApi } from '../../api/teamApi';
import { auctionApi } from '../../api/auctionApi';
import { Team, TeamSquadMember, Season, SeasonStatus } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Users, Coins, Globe, ArrowRight, Shield, Search, LayoutGrid, ListFilter, Award, Eye, Trophy } from 'lucide-react';
import { Modal } from '../../components/common/Modal';

export const TeamsGallery: React.FC = () => {
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [allSquads, setAllSquads] = useState<{ [teamId: number]: TeamSquadMember[] }>({});
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'cards' | 'rosters'>('cards');
  const [playerSearch, setPlayerSearch] = useState('');
  const [activeTabTeamId, setActiveTabTeamId] = useState<number | 'all'>('all');

  // Load Seasons list
  useEffect(() => {
    const loadSeasons = async () => {
      try {
        const data = await auctionApi.getSeasons();
        const list = Array.isArray(data) ? data : [];
        setSeasons(list);
        if (list.length > 0) {
          const activeSeason = list.find((s) => s.status === SeasonStatus.Active || Number(s.status) === 3);
          if (activeSeason) {
            setSelectedSeasonId(activeSeason.id);
          }
        }
      } catch (e) {
        console.error('Failed to load seasons', e);
      }
    };
    loadSeasons();
  }, []);

  // Fetch Teams and their squads based on selected season
  useEffect(() => {
    const fetchTeamsAndSquads = async () => {
      setLoading(true);
      try {
        const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
        const data = await teamApi.getTeams(seasonParam);
        const list = Array.isArray(data) ? data : [];
        setTeams(list);

        // Pre-fetch squads for all teams
        const squadMap: { [teamId: number]: TeamSquadMember[] } = {};
        await Promise.all(
          list.map(async (t) => {
            try {
              const sq = await teamApi.getTeamSquad(t.id);
              squadMap[t.id] = Array.isArray(sq) ? sq : [];
            } catch {
              squadMap[t.id] = [];
            }
          })
        );
        setAllSquads(squadMap);
      } catch (e) {
        console.error('Failed to fetch teams', e);
        setTeams([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTeamsAndSquads();
  }, [selectedSeasonId]);

  const handleViewSquad = async (team: Team) => {
    setSelectedTeam(team);
    const existing = allSquads[team.id];
    if (existing) {
      setSquad(existing);
      setIsSquadModalOpen(true);
    } else {
      try {
        const data = await teamApi.getTeamSquad(team.id);
        setSquad(Array.isArray(data) ? data : []);
        setIsSquadModalOpen(true);
      } catch (e) {
        console.error(e);
        setSquad([]);
      }
    }
  };

  const filteredTeams = activeTabTeamId === 'all' 
    ? teams 
    : teams.filter(t => t.id === activeTabTeamId);

  const currentSeasonObj = seasons.find(s => s.id === selectedSeasonId);

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Franchise Hub & Squad Gallery"
        subtitle="Explore all league franchises, active rosters, purse balances, and signed players (View Only Mode)"
        badge="LEAGUE FRANCHISES"
      >
        <div className="flex items-center space-x-3">
          <Link
            to="/register-franchise"
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/40 transition flex items-center space-x-1.5 shadow-sm"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Apply for Franchise</span>
          </Link>
          <div className="flex items-center space-x-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                viewMode === 'cards'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Franchise Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('rosters')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                viewMode === 'rosters'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>All Teams Roster</span>
            </button>
          </div>
        </div>
      </PageHeader>

      {/* View-Only League Selector Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              SELECT LEAGUE / TOURNAMENT
            </div>
            <div className="text-sm font-extrabold text-white">
              {currentSeasonObj ? `${currentSeasonObj.name} (${currentSeasonObj.code || (currentSeasonObj.startDate ? new Date(currentSeasonObj.startDate).getFullYear() : '')})` : 'All Registered Tournaments'}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3 flex-wrap gap-2">
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400 font-mono">League:</span>
            <select
              value={selectedSeasonId}
              onChange={(e) => {
                const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                setSelectedSeasonId(val);
                setActiveTabTeamId('all');
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-bold font-mono focus:outline-none focus:border-amber-500"
            >
              <option value="all">🌐 All Leagues & Tournaments</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  🏆 {s.name} ({s.code || (s.startDate ? new Date(s.startDate).getFullYear() : '')})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono">
            <Eye className="w-3.5 h-3.5" />
            <span>SPECTATOR / VIEW ONLY</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-400 font-mono text-xs flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          <span>Loading League Franchises & Rosters...</span>
        </div>
      ) : teams.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl border border-slate-800 bg-slate-900/60 text-center max-w-md mx-auto space-y-3">
          <Users className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white font-display">No Franchises Found</h3>
          <p className="text-xs text-slate-400">
            There are no registered franchises in this league yet.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        /* View Mode: Cards Overview */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {teams.map((team) => {
            const teamSquad = allSquads[team.id] || [];
            return (
              <div
                key={team.id}
                className="glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/60 flex flex-col justify-between hover:border-amber-500/40 transition group shadow-xl relative overflow-hidden"
              >
                {/* Team accent border top */}
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                />

                <div>
                  {/* Header Badge */}
                  <div className="flex items-center justify-between mb-4 mt-1">
                    <span
                      className="px-3 py-1 rounded-xl text-xs font-black text-black font-mono shadow-lg"
                      style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                    >
                      {team.shortCode || team.teamName.slice(0, 3)}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {team.homeCity || 'India'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 mb-2">
                    {team.logo ? (
                      <img
                        src={team.logo}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : null}
                    <div>
                      <h3 className="text-lg font-black text-white font-display leading-tight">{team.teamName}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Owner: <strong className="text-slate-200">{team.ownerName || 'Board'}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Stats Box */}
                  <div className="mt-4 p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">Remaining Purse:</span>
                      <span className="font-extrabold text-emerald-400 font-mono text-sm">
                        {formatCurrency(team.currentPurse)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">Spent Amount:</span>
                      <span className="text-slate-300 font-mono">{formatCurrency(team.spentAmount)}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Squad: <strong className="text-white">{teamSquad.length || team.playersBoughtCount}/{team.maxSquadSize}</strong></span>
                      <span>✈️ Overseas: <strong className="text-amber-400">{teamSquad.filter(s => s.isOverseas).length}/{team.maxForeignPlayers}</strong></span>
                    </div>
                  </div>

                  {/* Quick Player Badges Preview */}
                  {teamSquad.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-800/60">
                      <div className="text-[10px] text-slate-400 font-mono mb-2 uppercase">Signed Players ({teamSquad.length}):</div>
                      <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                        {teamSquad.map((p) => (
                          <div key={p.id} className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-950/80 border border-slate-800">
                            <span className="font-bold text-white truncate flex items-center space-x-1">
                              <span>{p.playerName}</span>
                              {p.isCaptain && <span className="text-[9px] px-1 bg-amber-500 text-black font-black rounded">C</span>}
                            </span>
                            <span className="text-amber-400 font-mono text-[11px] shrink-0 ml-2 font-bold">{formatCurrency(p.boughtPrice)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleViewSquad(team)}
                  className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center space-x-1.5"
                >
                  <span>Inspect Full Squad ({teamSquad.length || team.playersBoughtCount})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* View Mode: All Teams Full Squad Rosters */
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Filter player across all teams in this league..."
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            {/* Team Filter Pills */}
            <div className="flex items-center space-x-1.5 flex-wrap gap-1.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setActiveTabTeamId('all')}
                className={`px-3 py-1.5 rounded-xl font-bold transition border ${
                  activeTabTeamId === 'all'
                    ? 'bg-amber-500 text-black border-amber-400 font-extrabold'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                All Franchises ({teams.length})
              </button>
              {teams.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTabTeamId(t.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition border ${
                    activeTabTeamId === t.id
                      ? 'bg-amber-500 text-black border-amber-400 font-extrabold'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {t.teamName} ({(allSquads[t.id] || []).length})
                </button>
              ))}
            </div>
          </div>

          {/* Team Squad Sections */}
          <div className="space-y-6">
            {filteredTeams.map((team) => {
              const fullSquad = allSquads[team.id] || [];
              const filteredSquad = playerSearch
                ? fullSquad.filter(p => p.playerName.toLowerCase().includes(playerSearch.toLowerCase()) || p.country?.toLowerCase().includes(playerSearch.toLowerCase()))
                : fullSquad;

              return (
                <div key={team.id} className="glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
                  {/* Franchise Banner */}
                  <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-800 gap-4">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-black font-mono shadow-md"
                        style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                      >
                        {team.shortCode || team.teamName.slice(0, 3)}
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-white font-display">{team.teamName}</h3>
                        <p className="text-xs text-slate-400 font-mono">Owner: {team.ownerName || 'Board'}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-5 text-xs font-mono">
                      <div>
                        <span className="text-slate-400">Purse Left: </span>
                        <strong className="text-emerald-400 text-sm">{formatCurrency(team.currentPurse)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Spent: </span>
                        <strong className="text-slate-200">{formatCurrency(team.spentAmount)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Squad: </span>
                        <strong className="text-white">{fullSquad.length}/{team.maxSquadSize}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Players Grid */}
                  {filteredSquad.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {filteredSquad.map((player) => (
                        <div
                          key={player.id}
                          className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 hover:border-amber-500/40 transition flex items-center justify-between"
                        >
                          <div className="flex items-center space-x-3 overflow-hidden">
                            <img
                              src={player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80'}
                              alt={player.playerName}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80';
                              }}
                            />
                            <div className="overflow-hidden">
                              <div className="font-bold text-white text-xs flex items-center space-x-1.5 truncate">
                                <span>{player.playerName}</span>
                                {player.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">C</span>}
                                {player.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {formatPlayerType(player.playerType)} • {player.country} {player.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                              </div>
                            </div>
                          </div>

                          <div className="text-right font-mono shrink-0 ml-2">
                            <div className="text-xs font-bold text-amber-400">{formatCurrency(player.boughtPrice)}</div>
                            <div className="text-[9px] text-slate-500">{player.isRetained ? 'Retained' : 'Auction Buy'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-slate-500 text-xs text-center font-mono">
                      {playerSearch ? 'No matching players found for this franchise.' : 'No players signed to this franchise squad yet.'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Squad Inspection Modal */}
      <Modal
        isOpen={isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        title={`${selectedTeam?.teamName} Official Squad (${squad.length})`}
        subtitle="Complete roster of acquired and retained cricketers"
        maxWidth="xl"
      >
        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
          {squad.length > 0 ? (
            squad.map((player) => (
              <div
                key={player.id}
                className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80'}
                    alt={player.playerName}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div>
                    <div className="font-bold text-white flex items-center space-x-1.5">
                      <span>{player.playerName}</span>
                      {player.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">C</span>}
                      {player.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {formatPlayerType(player.playerType)} • {player.country} {player.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <div className="text-sm font-bold text-amber-400">{formatCurrency(player.boughtPrice)}</div>
                  <div className="text-[9px] text-slate-500">{player.isRetained ? 'Retained' : 'Auction Buy'}</div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-xs text-slate-500">
              No players added to this squad yet.
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
