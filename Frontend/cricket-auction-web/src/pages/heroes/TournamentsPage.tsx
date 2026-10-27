import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trophy, Calendar, MapPin, ArrowRight, Search, Plus, Zap, Filter, Shield } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';
import { Tournament } from '@/types/cricketHeroes';
import { CreateTournamentModal } from '@/components/heroes/CreateTournamentModal';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';

export const TournamentsPage: React.FC = () => {
  const { isContentManager } = useAuth();
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');

  const [showCreateTournament, setShowCreateTournament] = useState(false);
  const [showStartMatch, setShowStartMatch] = useState(false);

  const fetchTournaments = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getTournaments({ search, pageSize: 50 });
      if (res.data.success && res.data.data) {
        setTournaments(res.data.data.items);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
  }, [search]);

  const filteredTournaments = tournaments.filter((t) => {
    if (formatFilter === 'ALL') return true;
    const fmtLower = (formatFilter || '').toLowerCase();
    const tFormat = (t.format || '').toLowerCase();
    const tType = (t.tournamentType || '').toLowerCase();
    return tFormat === fmtLower || tType.includes(fmtLower);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight flex items-center gap-3">
            <Trophy className="w-8 h-8 text-amber-400 shrink-0" />
            <span>Cricket <span className="emerald-gradient-text">Tournaments & Leagues</span></span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Host or follow Box Cricket, Tennis Ball, Corporate, and Leather Ball Tournaments with live points tables.
          </p>
        </div>

        {/* Top Action Buttons (Scorers & Admins only) */}
        {isContentManager && (
          <div className="flex items-center gap-3">
            <Link
              to="/heroes/admin/teams"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-400 font-bold text-xs transition cursor-pointer shadow-md"
            >
              <Shield className="w-4 h-4 text-indigo-400" /> Teams & Squads
            </Link>

            <button
              onClick={() => setShowStartMatch(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-400 font-bold text-xs transition cursor-pointer shadow-md"
            >
              <Zap className="w-4 h-4 text-emerald-400" /> Start Match
            </button>

            <button
              onClick={() => setShowCreateTournament(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Host New Tournament
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tournament by name or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 outline-none shadow-inner"
          />
        </div>

        {/* Format Badges */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
          {['ALL', 'T20', 'T10', 'Box Cricket', 'ODI'].map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormatFilter(fmt)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                formatFilter === fmt
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 shadow-sm'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* Tournaments Grid */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400 font-mono">Loading tournaments...</p>
        </div>
      ) : filteredTournaments.length === 0 ? (
        <div className="py-20 text-center rounded-3xl glass-panel bg-slate-900/60 border border-slate-800/80 space-y-4 shadow-xl">
          <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No tournaments matching your search</h3>
          <p className="text-xs text-slate-400">Be the first to create a grassroots cricket league!</p>
          <button
            onClick={() => setShowCreateTournament(true)}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition"
          >
            Create Tournament Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTournaments.map((t) => (
            <div
              key={t.id}
              className="group p-6 rounded-3xl glass-panel bg-slate-900/80 hover:bg-slate-900/95 border border-slate-800/90 hover:border-emerald-500/50 shadow-xl transition-all block space-y-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-950 p-2 border border-slate-800 flex items-center justify-center shrink-0 shadow-inner">
                  <img
                    src={t.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200'}
                    alt=""
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider block">
                    {t.tournamentType} • {t.format}
                  </span>
                  <h3 className="text-base font-black text-white group-hover:text-emerald-400 font-display transition-colors truncate">
                    {t.tournamentName}
                  </h3>
                  <p className="text-xs font-mono text-slate-400">Season: {t.season || '2026'}</p>
                </div>
              </div>

              {t.description && (
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed font-sans">{t.description}</p>
              )}

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                <Link
                  to={`/tournaments/${t.id}`}
                  className="font-bold text-emerald-400 hover:text-emerald-300 transition flex items-center gap-1.5"
                >
                  <span>View Standings & Matches</span> <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={() => setShowStartMatch(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 hover:shadow-lg hover:shadow-emerald-500/20 text-[11px] font-bold transition flex items-center gap-1.5 border border-slate-700/80 cursor-pointer"
                >
                  <Zap className="w-3 h-3 text-amber-400 group-hover:text-slate-950" /> <span>Play</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <CreateTournamentModal
        isOpen={showCreateTournament}
        onClose={() => setShowCreateTournament(false)}
        onCreated={() => fetchTournaments()}
      />

      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
      />
    </div>
  );
};

export default TournamentsPage;
