import React, { useState } from 'react';
import {
  User,
  Phone,
  MapPin,
  Flame,
  Award,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  Image,
  Globe
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player } from '@/types/cricketHeroes';

interface CreatePlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (player: Player) => void;
}

export const CreatePlayerModal: React.FC<CreatePlayerModalProps> = ({
  isOpen,
  onClose,
  onCreated
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [nationality, setNationality] = useState('India');
  const [playingRole, setPlayingRole] = useState('Batsman');
  const [battingStyle, setBattingStyle] = useState('Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState('Right-arm medium');
  const [jerseyNumber, setJerseyNumber] = useState<number | ''>('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please provide player full name.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await cricketApi.createPlayer({
        fullName: fullName.trim(),
        displayName: displayName.trim() || fullName.trim().split(' ')[0],
        shortName: fullName.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
        playingRole: playingRole,
        battingStyle: battingStyle,
        bowlingStyle: bowlingStyle,
        jerseyNumber: jerseyNumber ? Number(jerseyNumber) : null,
        nationality: nationality.trim() || 'India',
        profileImage: profileImage.trim() || null,
        biography: city ? `Local grassroots cricketer from ${city}.` : 'Grassroots cricket hero.'
      });

      if (res.data.success && res.data.data) {
        onClose();
        if (onCreated) onCreated(res.data.data);
      } else {
        setError(res.data.message || 'Failed to register player.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error registering player.');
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
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Register Local Player <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30 font-semibold">CricHeroes Player</span>
              </h2>
              <p className="text-xs text-slate-400">Add players to teams and calculate live Hero Scores</p>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sameer Patel"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-sm focus:border-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Nickname / Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Sam"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-sm focus:border-purple-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Mobile Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">City</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Surat, Pune, Delhi"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Country / Nationality</label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="e.g. India, Australia, England"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Profile Photo (Image URL)</label>
              <div className="relative">
                <Image className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="https://... (Optional)"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Role & Styles Grid */}
          <div className="space-y-3">
            <div className={`grid grid-cols-1 ${playingRole === 'AllRounder' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Playing Role *</label>
                <select
                  value={playingRole}
                  onChange={(e) => {
                    const newRole = e.target.value;
                    setPlayingRole(newRole);
                    if (newRole === 'Batsman' || newRole === 'WicketKeeper') {
                      setBowlingStyle('None');
                    } else if (bowlingStyle === 'None') {
                      setBowlingStyle('Right-arm medium');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                >
                  <option value="Batsman">🏏 Batsman</option>
                  <option value="Bowler">🎯 Bowler</option>
                  <option value="AllRounder">⚡ All-Rounder (Dual Threat)</option>
                  <option value="WicketKeeper">🧤 Wicket Keeper</option>
                </select>
              </div>

              {/* Batsman, WicketKeeper, or AllRounder: Show Batting Style */}
              {(playingRole === 'Batsman' || playingRole === 'WicketKeeper' || playingRole === 'AllRounder') && (
                <div className="animate-in fade-in">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">🏏 Batting Style *</label>
                  <select
                    value={battingStyle}
                    onChange={(e) => setBattingStyle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                  >
                    <option value="Right-hand bat">Right-hand bat</option>
                    <option value="Left-hand bat">Left-hand bat</option>
                  </select>
                </div>
              )}

              {/* Bowler or AllRounder: Show Bowling Style */}
              {(playingRole === 'Bowler' || playingRole === 'AllRounder') && (
                <div className="animate-in fade-in">
                  <label className="block text-xs font-semibold text-purple-400 mb-1.5">🎯 Bowling Style *</label>
                  <select
                    value={bowlingStyle === 'None' ? 'Right-arm medium' : bowlingStyle}
                    onChange={(e) => setBowlingStyle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
                  >
                    <option value="Right-arm fast">Right-arm fast</option>
                    <option value="Right-arm medium">Right-arm medium</option>
                    <option value="Right-arm spin">Right-arm spin</option>
                    <option value="Left-arm fast">Left-arm fast</option>
                    <option value="Left-arm spin">Left-arm spin</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Jersey Number</label>
            <input
              type="number"
              value={jerseyNumber}
              onChange={(e) => setJerseyNumber(e.target.value ? Number(e.target.value) : '')}
              placeholder="e.g. 7, 18, 45, 99"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-xs focus:border-purple-500 outline-none"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-500/20 hover:brightness-110 active:scale-95 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Registering Player...</span>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  <span>Register Player Profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
