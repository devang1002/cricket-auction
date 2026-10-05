import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Player, PlayerType, PagedResponse } from '../../types';
import { playerApi } from '../../api/playerApi';
import { formatPlayerType, formatBattingStyle, formatBowlingStyle } from '../../utils/formatters';
import { Search, Globe, Activity, Eye } from 'lucide-react';
import { Modal } from '../../components/common/Modal';

export const PlayersGallery: React.FC = () => {
  const [playersData, setPlayersData] = useState<PagedResponse<Player> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<number | undefined>(undefined);
  const [isOverseasFilter, setIsOverseasFilter] = useState<boolean | undefined>(undefined);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  const fetchPlayers = async () => {
    try {
      const data = await playerApi.getPlayers({
        pageNumber: page,
        pageSize: 16,
        search: search || undefined,
        playerType: selectedRole,
        isOverseas: isOverseasFilter
      });
      setPlayersData(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [page, search, selectedRole, isOverseasFilter]);

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Cricket Player Pool Gallery"
        subtitle="Explore international and domestic players registered for the auction with verified stats"
        badge="TALENT POOL"
      />

      {/* Filter and Search Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2 flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search player name or country..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-2 text-xs">
          <select
            value={selectedRole || ''}
            onChange={(e) => {
              setSelectedRole(e.target.value ? parseInt(e.target.value) : undefined);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200"
          >
            <option value="">All Roles</option>
            <option value={PlayerType.Batsman}>Batsmen</option>
            <option value={PlayerType.Bowler}>Bowlers</option>
            <option value={PlayerType.AllRounder}>All-Rounders</option>
            <option value={PlayerType.WicketKeeper}>Wicket-Keepers</option>
          </select>

          <select
            value={isOverseasFilter === undefined ? '' : isOverseasFilter ? 'true' : 'false'}
            onChange={(e) => {
              setIsOverseasFilter(e.target.value === '' ? undefined : e.target.value === 'true');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200"
          >
            <option value="">All Regions</option>
            <option value="false">Domestic</option>
            <option value="true">Overseas</option>
          </select>
        </div>
      </div>

      {/* Players Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {playersData?.items.map((player) => (
          <div
            key={player.id}
            onClick={() => setSelectedPlayer(player)}
            className="glass-panel rounded-2xl p-4 border border-slate-800 bg-slate-900/60 hover:border-amber-500/40 cursor-pointer transition flex flex-col justify-between group shadow-lg"
          >
            <div>
              <div className="flex items-start space-x-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shrink-0 group-hover:border-amber-400 transition">
                  <img
                    src={player.profileImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                    alt={player.displayName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>

                <div className="overflow-hidden">
                  <h4 className="text-sm font-black text-white font-display truncate">
                    {player.displayName}
                  </h4>
                  <div className="text-[11px] text-amber-400 font-semibold mt-0.5">
                    {formatPlayerType(player.playerType)}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
                    <Globe className="w-3 h-3 text-cyan-400" />
                    <span>{player.country}</span>
                    {player.isOverseas && <span className="text-amber-400 font-bold">(O)</span>}
                  </div>
                </div>
              </div>

              {player.careerStats && (
                <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-1 text-center font-mono text-[10px]">
                  <div className="p-1.5 rounded-lg bg-slate-950">
                    <div className="text-slate-500">RUNS</div>
                    <div className="font-bold text-white mt-0.5">{player.careerStats.runs}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-950">
                    <div className="text-slate-500">SR</div>
                    <div className="font-bold text-cyan-400 mt-0.5">{player.careerStats.strikeRate.toFixed(1)}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-950">
                    <div className="text-slate-500">WKTS</div>
                    <div className="font-bold text-purple-400 mt-0.5">{player.careerStats.wickets}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>{formatBattingStyle(player.battingStyle)}</span>
              <span className="text-amber-400 font-bold flex items-center space-x-1 group-hover:translate-x-0.5 transition">
                <span>Inspect Profile</span>
                <Eye className="w-3 h-3" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Bar */}
      {playersData && playersData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-mono">
          <span>
            Page {playersData.pageNumber} of {playersData.totalPages} ({playersData.totalRecords} registered)
          </span>
          <div className="flex items-center space-x-2">
            <button
              disabled={!playersData.hasPreviousPage}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={!playersData.hasNextPage}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Player Details Modal */}
      <Modal
        isOpen={!!selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        title={selectedPlayer?.displayName || 'Player Profile'}
        maxWidth="lg"
      >
        {selectedPlayer && (
          <div className="space-y-4">
            <div className="flex items-center space-x-4 pb-4 border-b border-slate-800">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-500/40 bg-slate-950 p-0.5 shrink-0">
                <img
                  src={selectedPlayer.profileImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'}
                  alt={selectedPlayer.displayName}
                  className="w-full h-full object-cover rounded-xl"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80';
                  }}
                />
              </div>

              <div>
                <h3 className="text-xl font-bold text-white">{selectedPlayer.displayName}</h3>
                <div className="text-xs text-amber-400 font-semibold mt-0.5">
                  {formatPlayerType(selectedPlayer.playerType)} • {selectedPlayer.country}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Batting: <strong className="text-slate-200">{formatBattingStyle(selectedPlayer.battingStyle)}</strong> • Bowling: <strong className="text-slate-200">{formatBowlingStyle(selectedPlayer.bowlingStyle)}</strong>
                </div>
              </div>
            </div>

            {selectedPlayer.biography && (
              <p className="text-xs text-slate-300 italic bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                "{selectedPlayer.biography}"
              </p>
            )}

            {selectedPlayer.careerStats && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="text-xs font-mono font-bold text-amber-400 uppercase mb-2">Verified Career Stats</div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center font-mono text-xs">
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">MATCHES</div>
                    <div className="font-bold text-white mt-0.5">{selectedPlayer.careerStats.matches}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">RUNS</div>
                    <div className="font-bold text-amber-400 mt-0.5">{selectedPlayer.careerStats.runs}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">BAT AVG</div>
                    <div className="font-bold text-emerald-400 mt-0.5">{selectedPlayer.careerStats.battingAverage.toFixed(1)}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">SR</div>
                    <div className="font-bold text-cyan-400 mt-0.5">{selectedPlayer.careerStats.strikeRate.toFixed(1)}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">WKTS</div>
                    <div className="font-bold text-purple-400 mt-0.5">{selectedPlayer.careerStats.wickets}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">ECONOMY</div>
                    <div className="font-bold text-rose-400 mt-0.5">{selectedPlayer.careerStats.bowlingEconomy > 0 ? selectedPlayer.careerStats.bowlingEconomy.toFixed(2) : '-'}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
