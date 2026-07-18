import React, { useEffect, useState } from 'react';
import { Trash2, RotateCcw, AlertOctagon, ShieldAlert, Users, ClipboardList } from 'lucide-react';
import { StudentEvaluation, User } from '../types';

interface RecycleBinProps {
  currentActorId: string;
  onRestoreTrigger?: () => void;
}

export default function RecycleBin({ currentActorId, onRestoreTrigger }: RecycleBinProps) {
  const [deletedRecords, setDeletedRecords] = useState<StudentEvaluation[]>([]);
  const [deletedUsers, setDeletedUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchDeleted = async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const [evalsRes, usersRes] = await Promise.all([
        fetch('/api/evaluations?isDeleted=true'),
        fetch('/api/users/trash')
      ]);

      if (evalsRes.ok) {
        setDeletedRecords(await evalsRes.json());
      } else {
        setDeletedRecords([]);
      }

      if (usersRes.ok) {
        setDeletedUsers(await usersRes.json());
      } else {
        const err = await usersRes.json().catch(() => ({}));
        setDeletedUsers([]);
        setFetchError(err.error || 'Could not load deleted users.');
      }
    } catch (err) {
      console.error('Error fetching deleted items:', err);
      setFetchError('Could not load Recycle Bin.');
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreEval = async (id: string) => {
    try {
      const res = await fetch(`/api/evaluations/${id}/restore`, {
        method: 'POST',
        headers: { 'x-user-id': currentActorId }
      });
      if (res.ok) {
        fetchDeleted();
        onRestoreTrigger?.();
      }
    } catch (err) {
      console.error('Error restoring record:', err);
    }
  };

  const handlePermanentDeleteEval = async (id: string, name: string) => {
    if (!confirm(`Permanently erase student ${name}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/evaluations/${id}/permanent`, {
        method: 'DELETE',
        headers: { 'x-user-id': currentActorId }
      });
      if (res.ok) fetchDeleted();
    } catch (err) {
      console.error('Error purging record permanently:', err);
    }
  };

  const handleRestoreUser = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}/restore`, {
        method: 'POST',
        headers: { 'x-user-id': currentActorId }
      });
      if (res.ok) {
        fetchDeleted();
        onRestoreTrigger?.();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to restore user.');
      }
    } catch (err) {
      console.error('Error restoring user:', err);
    }
  };

  const handlePermanentDeleteUser = async (id: string, name: string) => {
    if (!confirm(`Permanently erase user ${name}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/users/${id}/permanent`, {
        method: 'DELETE',
        headers: { 'x-user-id': currentActorId }
      });
      if (res.ok) fetchDeleted();
      else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to permanently delete user.');
      }
    } catch (err) {
      console.error('Error purging user permanently:', err);
    }
  };

  const handleEmptyTrash = async () => {
    const total = deletedRecords.length + deletedUsers.length;
    if (total === 0) return;
    if (!confirm(`Permanently purge ALL ${total} items in the Recycle Bin? This cannot be undone.`)) return;

    try {
      const res = await fetch('/api/evaluations/empty-trash', {
        method: 'POST',
        headers: { 'x-user-id': currentActorId }
      });
      if (res.ok) fetchDeleted();
    } catch (err) {
      console.error('Error emptying recycle bin:', err);
    }
  };

  useEffect(() => {
    fetchDeleted();
  }, []);

  const totalCount = deletedRecords.length + deletedUsers.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-4">
        <div>
          <h2 className="text-xl font-display font-bold flex items-center gap-2">
            <Trash2 className="w-6 h-6" />
            System Recycle Bin
          </h2>
          <p className="text-xs mt-1 font-medium opacity-70">
            Deleted evaluations and users stay here until you restore or permanently delete them.
          </p>
        </div>

        <button
          onClick={handleEmptyTrash}
          disabled={totalCount === 0}
          className="bg-zust-blue disabled:opacity-50 rounded-xl px-4 py-2.5 text-xs font-display font-semibold flex items-center gap-1.5 transition-all cursor-pointer self-start"
        >
          <ShieldAlert className="w-4 h-4" /> Purge All Trash ({totalCount})
        </button>
      </div>

      {fetchError && (
        <div className="section-subtle rounded-xl p-3 text-xs font-semibold">{fetchError}</div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <svg className="animate-spin h-8 w-8" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Deleted users — always visible */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold flex items-center gap-2">
              <Users className="w-4 h-4" /> Deleted Users ({deletedUsers.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="section-subtle font-semibold">
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Deleted Date</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deletedUsers.map(user => (
                    <tr key={user.id} className="hover:opacity-90">
                      <td className="p-3 font-semibold">{user.name}</td>
                      <td className="p-3 font-mono text-[11px]">{user.email}</td>
                      <td className="p-3 font-semibold">{user.role}</td>
                      <td className="p-3">
                        <span className="flex items-center gap-1 font-mono">
                          <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                          {user.deletedAt ? new Date(user.deletedAt).toLocaleString() : 'N/A'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleRestoreUser(user.id)}
                            className="p-1.5 section-subtle rounded-lg transition-all cursor-pointer font-bold flex items-center gap-1"
                          >
                            <RotateCcw className="w-4 h-4" /> Restore
                          </button>
                          <button
                            onClick={() => handlePermanentDeleteUser(user.id, user.name)}
                            className="p-1.5 section-subtle rounded-lg transition-all cursor-pointer"
                            title="Permanently delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {deletedUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center font-semibold italic opacity-70">
                        No deleted users yet. When you delete a staff account, it appears here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Deleted evaluations — always visible */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold flex items-center gap-2">
              <ClipboardList className="w-4 h-4" /> Deleted Evaluations ({deletedRecords.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="section-subtle font-semibold">
                    <th className="p-3">Student Name</th>
                    <th className="p-3">High School</th>
                    <th className="p-3">Intended Faculty</th>
                    <th className="p-3">Deleted Date</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deletedRecords.map(rec => (
                    <tr key={rec.id} className="hover:opacity-90">
                      <td className="p-3">
                        <div className="font-semibold">{rec.studentName}</div>
                        <div className="text-[10px] font-mono mt-0.5 opacity-70">{rec.phoneNumber}</div>
                      </td>
                      <td className="p-3 font-semibold">{rec.schoolName}</td>
                      <td className="p-3 font-semibold">{rec.interestedFaculty.replace('Faculty of ', '')}</td>
                      <td className="p-3">
                        <span className="flex items-center gap-1 font-mono">
                          <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                          {rec.deletedAt ? new Date(rec.deletedAt).toLocaleString() : 'N/A'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleRestoreEval(rec.id)}
                            className="p-1.5 section-subtle rounded-lg transition-all cursor-pointer font-bold flex items-center gap-1"
                          >
                            <RotateCcw className="w-4 h-4" /> Restore
                          </button>
                          <button
                            onClick={() => handlePermanentDeleteEval(rec.id, rec.studentName)}
                            className="p-1.5 section-subtle rounded-lg transition-all cursor-pointer"
                            title="Permanently delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {deletedRecords.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center font-semibold italic opacity-70">
                        No deleted evaluations. Trashed student records appear here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
