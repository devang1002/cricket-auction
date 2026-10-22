import React, { useState, useEffect } from 'react';
import {
  Shield,
  MapPin,
  User,
  Users,
  X,
  Plus,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, Team } from '@/types/cricketHeroes';

interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (team: Team) => void;
}

export const CreateTeamModal: React.FC<CreateTeamModalProps> = ({
  isOpen,
  onClose,
  onCreated
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [teamName, setTeamName] = useState('');
  const [shortName, setShortName] = useState('');
  const [teamType, setTeamType] = useState('Grassroots');
  const [homeGround, setHomeGround] = useState('');
  const [captain, setCaptain] = useState('');
  const [description, setDescription] = useState('');

  // Players
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([]);

  useEffect(() => {
    if (isOpen) {
      cricketApi.getPlayers({ pageSize: 1000, isActive: true }).then((res) => {
        if (res.data.success) {
          setAvailablePlayers((res.data.data.items || []).filter((p) => p.isActive !== false));
        }
      }).catch(console.error);
    }
  }, [isOpen]);

  const togglePlayer = (id: number) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !shortName.trim()) {
      setError('Please provide Team Name and Short Code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await cricketApi.createTeam({
        teamName: teamName.trim(),
        shortName: shortName.trim().toUpperCase(),
        teamType: teamType,
        homeGround: homeGround.trim() || 'City Ground',
        captain: captain.trim() || 'Captain',
        description: description.trim()
      });

      if (res.data.success && res.data.data) {
        const newTeam = res.data.data;
        // Associate selected players
        if (selectedPlayerIds.length > 0) {
          await Promise.all(
            selectedPlayerIds.map((pid) => cricketApi.addPlayerToTeam(newTeam.id, pid).catch(() => {}))
          );
        }

        onClose();
        if (onCreated) onCreated(newTeam);
      } else {
        setError(res.data.message || 'Failed to create team.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error creating team.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/70 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Register New Team <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold">CricHeroes Squad</span>
              </h2>
              <p className="text-xs text-slate-400">Build your team and manage player rosters</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleCreate} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Team Name *</label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Royal Strikers XI"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-sm focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Short Code *</label>
              <input
                type="text"
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. RSXI"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-sm focus:border-blue-500 outline-none uppercase font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Team Category</label>
              <select
                value={teamType}
                onChange={(e) => setTeamType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-blue-500 outline-none"
              >
                <option value="Grassroots">🎾 Grassroots / Gully</option>
                <option value="Box Cricket">📦 Box Cricket</option>
                <option value="Club">🛡️ Club</option>
                <option value="Corporate">🏢 Corporate</option>
                <option value="Franchise">🌟 Franchise</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Home Ground / City</label>
              <input
                type="text"
                value={homeGround}
                onChange={(e) => setHomeGround(e.target.value)}
                placeholder="e.g. Bandra Turf Ground"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Captain Name</label>
            <input
              type="text"
              value={captain}
              onChange={(e) => setCaptain(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-blue-500 outline-none"
            />
          </div>

          {/* Add Squad Players */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
              <span>Select Initial Squad Players ({selectedPlayerIds.length} Selected)</span>
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-slate-950/60 rounded-xl border border-slate-800">
              {availablePlayers.map((player) => {
                const isSelected = selectedPlayerIds.includes(player.id);
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => togglePlayer(player.id)}
                    className={`p-2 rounded-lg text-left text-xs font-medium border flex items-center justify-between transition ${
                      isSelected
                        ? 'bg-blue-500/20 border-blue-500/50 text-blue-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{player.displayName}</span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-500/20 hover:brightness-110 active:scale-95 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Creating Team...</span>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  <span>Create Team Roster</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
