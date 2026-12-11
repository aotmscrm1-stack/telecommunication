import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  FaTrashCan, FaRotateLeft, FaMagnifyingGlass, FaTriangleExclamation, FaPhone, FaXmark,
} from 'react-icons/fa6';
import { leadsAPI } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import PageHero from '../../../components/common/PageHero';
import AotmsSpinner from '../../../components/common/AotmsSpinner';

const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : '—');

function ConfirmDialog({ open, title, body, confirmLabel, danger, onCancel, onConfirm, busy }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200"
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${danger ? 'bg-rose-50 text-rose-600' : 'bg-sky-50 text-sky-600'}`}>
              {danger ? <FaTriangleExclamation className="w-5 h-5" /> : <FaRotateLeft className="w-5 h-5" />}
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600">{body}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer">
                Cancel
              </button>
              <button
                type="button" onClick={onConfirm} disabled={busy}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer disabled:opacity-60 ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'}`}
              >
                {busy ? 'Working…' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function LeadBin() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(() => new Set());
  const [confirm, setConfirm] = useState(null); // { type: 'restore'|'purge', ids }
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leadsAPI.getBin({ page, limit: 50, search: search || undefined });
      setRows(res.data?.leads || []);
      setTotal(res.data?.total || 0);
      setPages(res.data?.pages || 1);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not load the Lead Bin');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  useEffect(() => { setSelected(new Set()); }, [page, search]);

  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r._id));
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r._id)));
  const toggle = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const selectedIds = useMemo(() => Array.from(selected), [selected]);

  const run = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.type === 'restore') {
        const res = await leadsAPI.restoreFromBin(confirm.ids);
        toast.success(`${res.data?.restored ?? confirm.ids.length} lead(s) restored to All Leads`);
      } else {
        const res = await leadsAPI.purgeFromBin(confirm.ids);
        toast.success(`${res.data?.purged ?? confirm.ids.length} lead(s) permanently deleted`);
      }
      setConfirm(null);
      setSelected(new Set());
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-5 sm:p-7 max-w-[1500px] mx-auto">
      <PageHero
        icon={FaTrashCan}
        eyebrow="Leads"
        title="Lead Bin"
        subtitle="Deleted leads stay here with all their notes and history. Restore them anytime."
        accent="from-rose-500 to-orange-500"
        stats={[
          { label: 'Leads in bin', value: total.toLocaleString('en-IN') },
          { label: 'Selected', value: selected.size },
        ]}
        actions={selected.size > 0 && (
          <>
            <button
              type="button"
              onClick={() => setConfirm({ type: 'restore', ids: selectedIds })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold text-slate-900 bg-gradient-to-r from-emerald-300 to-teal-200 shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <FaRotateLeft className="w-3.5 h-3.5" /> Restore {selected.size}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setConfirm({ type: 'purge', ids: selectedIds })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold text-white bg-rose-600/90 hover:bg-rose-600 border border-white/10 cursor-pointer"
              >
                <FaTrashCan className="w-3.5 h-3.5" /> Delete forever
              </button>
            )}
          </>
        )}
      />

      <div className="rounded-[22px] border border-slate-200 bg-white/95 shadow-[0_24px_48px_-32px_rgba(15,23,42,0.35)] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between p-4 border-b border-slate-100">
          <div className="relative w-full sm:max-w-sm">
            <FaMagnifyingGlass className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, phone or email"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-800"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Clear search">
                <FaXmark className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="text-xs text-slate-500">
            Restoring puts a lead back in All Leads exactly as it was.
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center"><AotmsSpinner size={32} text="Loading bin…" /></div>
        ) : rows.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <FaTrashCan className="w-6 h-6" />
            </div>
            <div className="font-bold text-slate-800">{search ? 'No matching leads in the bin' : 'The bin is empty'}</div>
            <div className="text-sm text-slate-500 mt-1">Deleted leads will appear here.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-3 w-10 text-left">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all" className="w-4 h-4 accent-sky-600 cursor-pointer" />
                  </th>
                  <th className="px-4 py-3 text-left">Lead</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Source</th>
                  <th className="px-4 py-3 text-left">Assignee</th>
                  <th className="px-4 py-3 text-left">Deleted</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id} className={`border-t border-slate-100 ${selected.has(r._id) ? 'bg-sky-50/60' : ''}`}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selected.has(r._id)} onChange={() => toggle(r._id)} aria-label={`Select ${r.name}`} className="w-4 h-4 accent-sky-600 cursor-pointer" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 truncate max-w-[240px]" title={r.name}>{r.name || 'Unnamed lead'}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><FaPhone className="w-2.5 h-2.5" /> {r.phone || '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">{r.status || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.leadSource || '—'}</td>
                    <td className="px-4 py-3 text-slate-700">{r.assignedTo?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{fmtDate(r.deletedAt)}</div>
                      <div className="text-xs text-slate-500">
                        {r.deletedBy?.name ? `by ${r.deletedBy.name}` : ''}{r.deleteReason ? ` · ${r.deleteReason}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setConfirm({ type: 'restore', ids: [r._id] })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 cursor-pointer"
                      >
                        <FaRotateLeft className="w-3 h-3" /> Restore
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setConfirm({ type: 'purge', ids: [r._id] })}
                          className="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 border border-rose-100 hover:bg-rose-100 cursor-pointer"
                          title="Delete forever"
                        >
                          <FaTrashCan className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 text-sm">
            <span className="text-slate-500">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer">Previous</button>
              <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer">Next</button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        busy={busy}
        danger={confirm?.type === 'purge'}
        title={confirm?.type === 'purge' ? `Delete ${confirm?.ids.length} lead(s) forever?` : `Restore ${confirm?.ids.length} lead(s)?`}
        body={confirm?.type === 'purge'
          ? 'This permanently erases the selected leads and their history. It cannot be undone.'
          : 'They will reappear in All Leads with their notes, calls and assignee.'}
        confirmLabel={confirm?.type === 'purge' ? 'Delete forever' : 'Restore'}
        onCancel={() => !busy && setConfirm(null)}
        onConfirm={run}
      />
    </div>
  );
}
