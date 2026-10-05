import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { teamApi } from '../../api/teamApi';
import { Team, TeamSquadMember, PlayerType } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Award, Star, Shield, Users, CheckCircle, Globe } from 'lucide-react';

export const SquadManagement: React.FC = () => {
  const { user, hasAdminPrivileges } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTeamId = searchParams.get('teamId') ? parseInt(searchParams.get('teamId')!) : null;

  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(queryTeamId || user?.teamId || null);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [isCaptainModalOpen, setIsCaptainModalOpen] = useState(false);
  const [selectedCaptain, setSelectedCaptain] = useState<number | undefined>(undefined);
  const [selectedViceCaptain, setSelectedViceCaptain] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  // Sync with searchParams if changed
  useEffect(() => {
    if (queryTeamId && queryTeamId !== selectedTeamId) {
      setSelectedTeamId(queryTeamId);
    }
  }, [queryTeamId]);

  const handleSelectTeam = (id: number) => {
    setSelectedTeamId(id);
    setSearchParams({ teamId: String(id) });
  };

  // Fetch all active teams
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const data = await teamApi.getTeams();
        const list = Array.isArray(data) ? data : [];
        setTeams(list);
        if (!selectedTeamId && list.length > 0) {
          const defaultId = queryTeamId || (user?.teamId && list.some(t => t.id === user.teamId) ? user.teamId : list[0].id);
          setSelectedTeamId(defaultId);
        }
      } catch (e) {
        console.error('Failed fetching teams for squad management', e);
      }
    };
    fetchTeams();
  }, [user?.teamId]);

  const fetchSquad = async () => {
    if (!selectedTeamId) return;
    setLoading(true);
    try {
      const data = await teamApi.getTeamSquad(selectedTeamId);
      setSquad(Array.isArray(data) ? data : []);
      const cap = data.find((p) => p.isCaptain);
      const vc = data.find((p) => p.isViceCaptain);
      setSelectedCaptain(cap?.playerId);
      setSelectedViceCaptain(vc?.playerId);
    } catch (e) {
      console.error(e);
      setSquad([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSquad();
  }, [selectedTeamId]);

  const activeTeam = teams.find(t => t.id === selectedTeamId);

  const handleSaveCaptaincy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId) return;
    try {
      await teamApi.assignCaptaincy(selectedTeamId, {
        captainPlayerId: selectedCaptain,
        viceCaptainPlayerId: selectedViceCaptain
      });
      setIsCaptainModalOpen(false);
      fetchSquad();
    } catch (err) {
      console.error(err);
    }
  };

  const batsmen = squad.filter((p) => p.playerType === PlayerType.Batsman);
  const bowlers = squad.filter((p) => p.playerType === PlayerType.Bowler);
  const allRounders = squad.filter((p) => p.playerType === PlayerType.AllRounder);
  const keepers = squad.filter((p) => p.playerType === PlayerType.WicketKeeper);

  const renderSection = (title: string, list: TeamSquadMember[], emoji: string) => (
    <div className="space-y-3">
      <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 font-mono uppercase">
        <span>{emoji}</span>
        <span>{title} ({list.length})</span>
      </div>
      {list.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map((member) => (
            <div
              key={member.id}
              className="p-3.5 rounded-2xl glass-panel bg-slate-900/60 border border-slate-800 flex items-center justify-between hover:border-amber-500/30 transition shadow-md"
            >
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shrink-0">
                  <img
                    src={member.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                    alt={member.playerName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>

                <div>
                  <div className="font-bold text-white text-xs flex items-center space-x-1.5">
                    <span>{member.playerName}</span>
                    {member.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">C</span>}
                    {member.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {member.country} {member.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                  </div>
                </div>
              </div>

              <div className="text-right font-mono">
                <div className="text-xs font-bold text-amber-400">{formatCurrency(member.boughtPrice)}</div>
                <div className="text-[9px] text-slate-500">{member.isRetained ? 'Retained' : 'Auction Buy'}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-slate-500 text-xs text-center">
          No {title.toLowerCase()} in this squad yet.
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Official Squad Roster"
        subtitle="Manage assigned franchise players, positional balance, and team leadership"
        badge={activeTeam ? `${activeTeam.teamName.toUpperCase()} (${squad.length})` : `SQUAD: ${squad.length}`}
      >
        <button
          disabled={squad.length === 0}
          onClick={() => setIsCaptainModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Award className="w-4 h-4" />
          <span>Assign Captain / Vice Captain</span>
        </button>
      </PageHeader>

      {/* Franchise Switcher Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <Shield className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-bold text-slate-300 font-mono">SELECT FRANCHISE:</span>
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-2">
          {teams.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTeam(t.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono transition flex items-center space-x-1.5 border ${
                selectedTeamId === t.id
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20 font-extrabold'
                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-400 hover:bg-slate-800'
              }`}
            >
              <span>{t.teamName}</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] ${selectedTeamId === t.id ? 'bg-black text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                {t.playersBoughtCount || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Franchise Summary Banner */}
      {activeTeam && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm text-black font-mono shadow-md"
              style={{ backgroundColor: activeTeam.primaryColor || '#f59e0b' }}
            >
              {activeTeam.shortCode || activeTeam.teamName.slice(0, 3)}
            </div>
            <div>
              <h3 className="text-base font-black text-white font-display">{activeTeam.teamName}</h3>
              <p className="text-xs text-slate-400 font-mono">Owner: {activeTeam.ownerName || 'Franchise Board'}</p>
            </div>
          </div>

          <div className="flex items-center space-x-6 text-xs font-mono">
            <div>
              <div className="text-slate-400">REMAINING PURSE</div>
              <div className="font-extrabold text-emerald-400 text-sm">{formatCurrency(activeTeam.currentPurse)}</div>
            </div>
            <div>
              <div className="text-slate-400">INVESTED</div>
              <div className="font-extrabold text-slate-200 text-sm">{formatCurrency(activeTeam.spentAmount)}</div>
            </div>
            <div>
              <div className="text-slate-400">SQUAD SIZE</div>
              <div className="font-extrabold text-white text-sm">{squad.length} / {activeTeam.maxSquadSize}</div>
            </div>
            <div>
              <div className="text-slate-400">OVERSEAS</div>
              <div className="font-extrabold text-amber-400 text-sm">{squad.filter(s => s.isOverseas).length} / {activeTeam.maxForeignPlayers}</div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500 font-mono text-xs">
          Loading franchise squad roster...
        </div>
      ) : squad.length === 0 ? (
        <div className="text-center py-12 glass-panel rounded-3xl border border-dashed border-slate-800 bg-slate-900/40">
          <Users className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-white">No Players in Squad Yet</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            This franchise has not signed any players in the auction yet. As players are sold on the Live Floor, they will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {renderSection('Batsmen', batsmen, '🏏')}
          {renderSection('All-Rounders', allRounders, '⚡')}
          {renderSection('Wicket-Keepers', keepers, '🧤')}
          {renderSection('Bowlers', bowlers, '🎯')}
        </div>
      )}

      {/* Leadership Assignment Modal */}
      <Modal
        isOpen={isCaptainModalOpen}
        onClose={() => setIsCaptainModalOpen(false)}
        title="Assign Squad Leadership"
        subtitle={`Select the official captain and vice-captain for ${activeTeam?.teamName || 'this franchise'}`}
      >
        <form onSubmit={handleSaveCaptaincy} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Franchise Captain (C)</label>
            <select
              value={selectedCaptain || ''}
              onChange={(e) => setSelectedCaptain(e.target.value ? parseInt(e.target.value) : undefined)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              <option value="">-- Select Captain --</option>
              {squad.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.playerName} ({formatPlayerType(p.playerType)} - {p.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Vice Captain (VC)</label>
            <select
              value={selectedViceCaptain || ''}
              onChange={(e) => setSelectedViceCaptain(e.target.value ? parseInt(e.target.value) : undefined)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              <option value="">-- Select Vice Captain --</option>
              {squad.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.playerName} ({formatPlayerType(p.playerType)} - {p.country})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsCaptainModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-wider shadow-lg shadow-amber-500/20"
            >
              Save Leadership
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
