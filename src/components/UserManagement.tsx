import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Plus, Edit, Trash2, Mail, CheckCircle, XCircle, X, ShieldAlert, UserCheck, Eye, EyeOff, Lock } from 'lucide-react';
import { User, UserRole, UserStatus } from '../types';

interface UserManagementProps {
  currentActorId: string;
}

export default function UserManagement({ currentActorId }: UserManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showAllPasswords, setShowAllPasswords] = useState<Record<string, boolean>>({});

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Data Entry' as UserRole,
    status: 'Active' as UserStatus,
    password: ''
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error('Error fetching administrative users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user: User) => {
    setEditingUser(user);
    const defaultPassword = user.id === 'usr_1' ? 'admin123' : (user.id === 'usr_2' ? 'fatima123' : 'abdi123');
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      password: user.password || defaultPassword
    });
    setShowForm(true);
    setErrorMsg(null);
  };

  const handleAddClick = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      role: 'Data Entry',
      status: 'Active',
      password: 'user' + Math.floor(100 + Math.random() * 900)
    });
    setShowForm(true);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setErrorMsg('Name, email, and password are required fields.');
      return;
    }

    try {
      let res;
      if (editingUser) {
        // Update user
        res = await fetch(`/api/users/${editingUser.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': currentActorId
          },
          body: JSON.stringify(formData)
        });
      } else {
        // Create user
        res = await fetch('/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': currentActorId
          },
          body: JSON.stringify(formData)
        });
      }

      if (res.ok) {
        setShowForm(false);
        setEditingUser(null);
        fetchUsers();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || 'Failed to persist user profile.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred.');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (id === currentActorId) {
      alert('You cannot delete your own administrative session!');
      return;
    }
    if (!confirm(`Move "${name}" to the Recycle Bin? You can restore them later from Recycle Bin → Deleted Users.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': currentActorId
        }
      });
      if (res.ok) {
        fetchUsers();
        alert(`"${name}" was moved to Recycle Bin (Deleted Users section).`);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || 'Failed to move user to Recycle Bin.');
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Network error while deleting user.');
    }
  };

  const togglePasswordVisibility = (userId: string) => {
    setShowAllPasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="space-y-4 text-xs text-gray-800 dark:text-slate-200">
      <div className="flex justify-between items-center border-b border-slate-200/50 dark:border-slate-800/50 pb-2.5">
        <div>
          <h2 className="text-sm font-display font-bold text-zust-dark dark:text-white flex items-center gap-1.5">
            <Shield className="w-4.5 h-4.5 text-zust-blue" />
            Administrative User Management
          </h2>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">
            Grant, manage, and audit role credentials and passwords for staff entering evaluations.
          </p>
        </div>
        <button
          onClick={handleAddClick}
          className="bg-zust-blue hover:bg-zust-dark text-white rounded-xl px-3.5 py-2 font-display font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer text-xs"
        >
          <Plus className="w-3.5 h-3.5" /> Add System User
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Users list table */}
        <div className={`glass-panel rounded-lg p-4 border border-slate-200/50 dark:border-slate-800/50 shadow-sm ${showForm ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          {loading ? (
            <div className="py-8 flex justify-center">
              <svg className="animate-spin h-6 w-6 text-zust-blue" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[9px]">
                    <th className="px-3 py-2.5">Staff Member</th>
                    <th className="px-3 py-2.5">Work Email</th>
                    <th className="px-3 py-2.5">Password (Admin View)</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-medium text-gray-700 dark:text-slate-300">
                  {users.map(user => {
                    const defaultPassword = user.id === 'usr_1' ? 'admin123' : (user.id === 'usr_2' ? 'fatima123' : 'abdi123');
                    const pwd = user.password || defaultPassword;
                    const isVisible = showAllPasswords[user.id];

                    return (
                      <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors">
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-xl bg-zust-blue/10 text-zust-blue flex items-center justify-center font-bold font-display text-[11px] shrink-0 border border-zust-blue/20">
                              {user.name.charAt(0)}
                            </div>
                            <span className="font-bold text-gray-900 dark:text-white truncate max-w-[120px]">{user.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="flex items-center gap-1 font-mono text-gray-500 dark:text-gray-400">
                            <Mail className="w-3.5 h-3.5 shrink-0" /> {user.email}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-lg border border-slate-200/40 dark:border-slate-700/40">
                              {isVisible ? pwd : '••••••••'}
                            </span>
                            <button
                              onClick={() => togglePasswordVisibility(user.id)}
                              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-gray-500 hover:text-gray-800 dark:hover:text-white cursor-pointer transition-colors"
                              title={isVisible ? 'Hide Password' : 'Show Password'}
                            >
                              {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            user.role === 'Admin' ? 'bg-zust-blue/10 text-zust-blue border border-zust-blue/20 dark:bg-zust-blue/25 dark:text-sky-300 dark:border-zust-blue/30' :
                            'bg-slate-100 text-gray-600 border border-slate-200 dark:bg-slate-800 dark:text-gray-400 dark:border-slate-700/50'
                          }`}>
                            {user.role === 'Admin' && <ShieldAlert className="w-2.5 h-2.5" />}
                            {user.role === 'Data Entry' && <UserCheck className="w-2.5 h-2.5" />}
                            {user.role}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {user.status === 'Active' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-200/50 dark:border-emerald-900/20 px-2 py-0.5 rounded-full font-bold text-[9px]">
                              <CheckCircle className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full font-bold text-[9px]">
                              <XCircle className="w-3 h-3" /> Inactive
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(user)}
                              className="p-1 hover:bg-zust-blue/10 rounded-lg text-gray-500 hover:text-zust-blue transition-all cursor-pointer"
                              title="Edit User Profile & Password"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(user.id, user.name)}
                              disabled={user.id === currentActorId}
                              className={`p-1 rounded-lg transition-all cursor-pointer ${
                                user.id === currentActorId
                                  ? 'text-gray-200 dark:text-gray-800 cursor-not-allowed'
                                  : 'text-gray-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 hover:text-rose-600'
                              }`}
                              title={user.id === currentActorId ? 'Cannot delete your active session' : 'Revoke administrative access'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add/Edit Form Panel */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="lg:col-span-5 glass-panel rounded-lg p-4 border border-slate-200/50 dark:border-slate-800/50 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-2">
                <h3 className="font-display font-bold text-xs text-zust-dark dark:text-white flex items-center gap-1">
                  <ShieldAlert className="w-4.5 h-4.5 text-zust-blue" />
                  {editingUser ? `Modify: ${editingUser.name}` : 'Create Staff Profile'}
                </h3>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-1 text-gray-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-400 text-[11px] rounded p-2.5 font-semibold">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label htmlFor="formName" className="block text-gray-600 dark:text-gray-400 font-bold mb-1 uppercase tracking-wider text-[10px]">Full Name</label>
                  <input
                    id="formName"
                    type="text"
                    required
                    className="w-full glass-input rounded-xl px-3 py-2.5 text-gray-900 dark:text-white"
                    placeholder="e.g. Fatima Mohamed"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                  <label htmlFor="formEmail" className="block text-gray-600 dark:text-gray-400 font-bold mb-1 uppercase tracking-wider text-[10px]">Work Email ID</label>
                  <input
                    id="formEmail"
                    type="email"
                    required
                    className="w-full glass-input rounded-xl px-3 py-2.5 text-gray-900 dark:text-white"
                    placeholder="e.g. fatima@zust.edu.so"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div>
                  <label htmlFor="formPassword" className="block text-gray-600 dark:text-gray-400 font-bold mb-1 uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-gray-400" /> Access Password
                  </label>
                  <input
                    id="formPassword"
                    type="text"
                    required
                    className="w-full glass-input rounded-xl px-3 py-2.5 text-gray-900 dark:text-white font-mono font-bold"
                    placeholder="e.g. secret123"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Provide clear text password so admin can easily recover it if forgotten.</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="formRole" className="block text-gray-600 dark:text-gray-400 font-bold mb-1 uppercase tracking-wider text-[10px]">Authority Role</label>
                    <select
                      id="formRole"
                      className="w-full glass-input rounded-xl px-3 py-2.5 text-gray-900 dark:text-white bg-white dark:bg-slate-950"
                      value={formData.role}
                      onChange={e => setFormData({ ...formData, role: e.target.value as UserRole })}
                    >
                      <option value="Admin">Admin</option>
                      <option value="Data Entry">Data Entry</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="formStatus" className="block text-gray-600 dark:text-gray-400 font-bold mb-1 uppercase tracking-wider text-[10px]">Status</label>
                    <select
                      id="formStatus"
                      className="w-full glass-input rounded-xl px-3 py-2.5 text-gray-900 dark:text-white bg-white dark:bg-slate-950"
                      value={formData.status}
                      onChange={e => setFormData({ ...formData, status: e.target.value as UserStatus })}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-gray-700 dark:bg-slate-800 dark:text-slate-300 rounded-xl px-3.5 py-2 font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-zust-blue hover:bg-zust-dark text-white rounded-xl px-4 py-2 font-bold shadow-sm transition-all cursor-pointer"
                  >
                    {editingUser ? 'Save changes' : 'Generate User'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
