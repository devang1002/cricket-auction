import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { AuditLog, PagedResponse } from '../../types';
import { reportApi } from '../../api/reportApi';
import { formatDateTime } from '../../utils/formatters';
import { ShieldAlert, Search, Filter, ShieldCheck, Activity } from 'lucide-react';

export const AuditLogsViewer: React.FC = () => {
  const [logsData, setLogsData] = useState<PagedResponse<AuditLog> | null>(null);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const data = await reportApi.getAuditLogs({
        pageNumber: page,
        pageSize: 15,
        action: actionFilter || undefined
      });
      setLogsData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Security & System Audit Logs"
        subtitle="Immutable ledger of all administrative decisions, live auction transactions, and role actions"
        badge="SUPER ADMIN"
      />

      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center space-x-2 w-full max-w-sm">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filter by action (e.g. BID_PLACED, PLAYER_SOLD)..."
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>
        <span className="text-xs font-mono text-slate-400">
          Total Logs: <strong className="text-amber-400">{logsData?.totalRecords || 0}</strong>
        </span>
      </div>

      <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800 bg-slate-950/60 font-mono uppercase">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Description / Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {logsData?.items.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300 font-sans">
                    {log.module}
                  </td>
                  <td className="py-3 px-4 text-white font-sans font-semibold">
                    {log.username || 'System Engine'}
                  </td>
                  <td className="py-3 px-4 text-slate-300 font-sans text-xs">
                    {log.newValue || log.oldValue || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {logsData && logsData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-mono">
          <span>Page {logsData.pageNumber} of {logsData.totalPages}</span>
          <div className="flex items-center space-x-2">
            <button
              disabled={!logsData.hasPreviousPage}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={!logsData.hasNextPage}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
