import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Activity } from 'lucide-react';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page] = useState(1);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getAuditLogs({ pageNumber: page, pageSize: 20 });
      if (res.data.success && res.data.data) {
        setLogs(res.data.data.items || []);
      }
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page]);

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-display">
          <Activity className="w-6 h-6 text-teal-400" /> Security Audit Trail & Mutation Logs
        </h1>
        <p className="text-xs text-slate-400 font-mono">Chronological history of admin actions, player stat modifications, and scoring changes</p>
      </div>

      {/* Logs Table */}
      <div className="glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-4 px-5">Timestamp</th>
                <th className="py-4 px-4">Module</th>
                <th className="py-4 px-4">Action</th>
                <th className="py-4 px-4">Operator</th>
                <th className="py-4 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500 font-mono">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500 font-mono">
                    No audit records registered yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5 text-slate-400 font-mono">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-950 text-teal-400 font-bold text-[11px] border border-teal-500/30 font-mono">
                        {log.module}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-white">{log.action}</td>

                    <td className="py-3.5 px-4 font-semibold text-slate-300 font-mono">{log.performedBy || 'System Admin'}</td>

                    <td className="py-3.5 px-4 text-slate-400 max-w-md line-clamp-1 font-mono">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
