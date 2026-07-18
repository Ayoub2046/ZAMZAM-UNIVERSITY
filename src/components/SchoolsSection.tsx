import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  School,
  Search,
  Trophy,
  TrendingUp,
  TrendingDown,
  Users,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  FileDown,
  X,
  ArrowUpRight,
  Medal,
  BarChart3
} from 'lucide-react';

interface SchoolStat {
  schoolName: string;
  studentCount: number;
  wantToStudyCount: number;
  percentInterested: number;
}

interface StudentEvaluation {
  id: string;
  studentName: string;
  phoneNumber: string;
  interestedFaculty: string;
  interestedDepartment: string;
  studyShift: string;
  wantToStudy: boolean;
  dateOfVisit: string;
}

type SortField = 'schoolName' | 'studentCount' | 'wantToStudyCount' | 'percentInterested';
type SortDir = 'asc' | 'desc';

const MEDAL_COLORS = [
  { bg: 'bg-amber-50 dark:bg-amber-950/20', border: 'border-amber-300 dark:border-amber-700', text: 'text-amber-600 dark:text-amber-400', ring: 'ring-amber-400/30', icon: 'text-amber-500', label: '#1 Gold' },
  { bg: 'bg-slate-100 dark:bg-slate-800/60', border: 'border-slate-300 dark:border-slate-600', text: 'text-slate-500 dark:text-slate-400', ring: 'ring-slate-400/20', icon: 'text-slate-400', label: '#2 Silver' },
  { bg: 'bg-orange-50 dark:bg-orange-950/20', border: 'border-orange-300 dark:border-orange-700', text: 'text-orange-600 dark:text-orange-400', ring: 'ring-orange-400/25', icon: 'text-orange-500', label: '#3 Bronze' },
];

export default function SchoolsSection() {
  const [schools, setSchools] = useState<SchoolStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('studentCount');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  // Detail drawer
  const [selectedSchool, setSelectedSchool] = useState<string | null>(null);
  const [schoolStudents, setSchoolStudents] = useState<StudentEvaluation[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const fetchSchools = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/stats/schools');
      if (res.ok) {
        const data = await res.json();
        setSchools(data.allSchools || data.topSchools || []);
      }
    } catch (err) {
      console.error('Error fetching school stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSchoolStudents = async (schoolName: string) => {
    try {
      setDrawerLoading(true);
      const res = await fetch('/api/evaluations');
      if (res.ok) {
        const data: StudentEvaluation[] = await res.json();
        setSchoolStudents(data.filter(e => e.schoolName === schoolName));
      }
    } catch (err) {
      console.error('Error fetching school students:', err);
    } finally {
      setDrawerLoading(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, []);

  useEffect(() => {
    if (selectedSchool) {
      fetchSchoolStudents(selectedSchool);
    }
  }, [selectedSchool]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const filteredSchools = schools
    .filter(s => s.schoolName.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

  const topThree = [...schools].sort((a, b) => b.studentCount - a.studentCount).slice(0, 3);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronsUpDown className="w-3 h-3 text-gray-400" />;
    return sortDir === 'asc'
      ? <ChevronUp className="w-3 h-3 text-zust-blue" />
      : <ChevronDown className="w-3 h-3 text-zust-blue" />;
  };

  const handleExportSchool = (schoolName: string, students: StudentEvaluation[]) => {
    const header = 'Student Name,Phone,Faculty,Department,Shift,Interest,Visit Date\n';
    const rows = students.map(s =>
      `"${s.studentName}","${s.phoneNumber}","${s.interestedFaculty}","${s.interestedDepartment}","${s.studyShift}","${s.wantToStudy ? 'Yes' : 'No'}","${s.dateOfVisit}"`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `${schoolName.replace(/\s+/g, '_')}_students.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-4 border-slate-100 dark:border-slate-800 border-t-zust-blue animate-spin" />
            <School className="w-5 h-5 text-zust-blue absolute animate-pulse" />
          </div>
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest font-mono">Loading School Directory...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* ─── Page Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60 dark:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 text-[10px] text-gray-400 dark:text-gray-500 font-extrabold uppercase tracking-widest font-mono">
            <span>Admin Panel</span>
            <span className="text-gray-300 dark:text-gray-700">/</span>
            <span className="text-zust-blue dark:text-sky-400 font-black">School Directory</span>
          </div>
          <h2 className="text-2xl font-display font-extrabold text-gray-950 dark:text-white tracking-tight mt-1 leading-none">
            Feeder Schools Overview
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 font-medium">
            {schools.length} schools registered · {schools.reduce((s, c) => s + c.studentCount, 0)} total student visits tracked
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400 font-semibold bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 px-3 py-2 rounded-xl shadow-sm">
          <BarChart3 className="w-4 h-4 text-zust-blue shrink-0" />
          Avg. interest rate: <strong className="text-zust-blue dark:text-sky-400 font-black ml-1">
            {schools.length ? Math.round(schools.reduce((s, c) => s + c.percentInterested, 0) / schools.length) : 0}%
          </strong>
        </div>
      </div>

      {/* ─── Top 3 Podium ─── */}
      {topThree.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
            <Trophy className="w-3.5 h-3.5 text-amber-500" /> Top Performing Schools
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((sch, i) => {
              const colors = MEDAL_COLORS[i];
              return (
                <motion.div
                  key={sch.schoolName}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  onClick={() => setSelectedSchool(sch.schoolName)}
                  className={`relative rounded-2xl p-4 border-2 ${colors.border} ${colors.bg} shadow-sm cursor-pointer hover:shadow-md transition-all group ring-4 ${colors.ring}`}
                >
                  {/* Rank badge */}
                  <div className={`absolute -top-3 -left-2 flex items-center gap-1 ${colors.text} bg-white dark:bg-slate-900 border ${colors.border} px-2 py-0.5 rounded-full text-[10px] font-black shadow-sm`}>
                    <Medal className={`w-3 h-3 ${colors.icon}`} />
                    {colors.label}
                  </div>

                  <div className="mt-2 space-y-2">
                    <h4 className="font-display font-extrabold text-sm text-gray-900 dark:text-white leading-tight line-clamp-2 group-hover:text-zust-blue dark:group-hover:text-sky-400 transition-colors">
                      {sch.schoolName}
                    </h4>
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-2xl font-black text-gray-950 dark:text-white font-display leading-none">{sch.studentCount}</div>
                        <div className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">Total visits</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-xl font-black font-display leading-none ${colors.text}`}>{sch.percentInterested}%</div>
                        <div className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">Interest</div>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full bg-white/60 dark:bg-slate-800/40 h-1.5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${sch.percentInterested}%` }}
                        transition={{ delay: i * 0.07 + 0.2, duration: 0.6 }}
                        className="bg-zust-blue h-full rounded-full"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle className="w-3 h-3" /> {sch.wantToStudyCount} interested
                      </span>
                      <span className="flex items-center gap-1 text-gray-400 dark:text-gray-500">
                        <XCircle className="w-3 h-3" /> {sch.studentCount - sch.wantToStudyCount} not yet
                      </span>
                    </div>
                  </div>

                  <ArrowUpRight className="absolute top-3 right-3 w-4 h-4 text-gray-300 dark:text-gray-700 group-hover:text-zust-blue dark:group-hover:text-sky-400 transition-colors" />
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Search + Table ─── */}
      <div className="glass-panel rounded-2xl border border-white/50 dark:border-slate-800/50 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-sm font-display font-bold text-gray-900 dark:text-white">
            <School className="w-4.5 h-4.5 text-zust-blue" />
            All Schools Directory
            <span className="ml-1 text-[10px] bg-zust-blue/10 text-zust-blue dark:bg-sky-900/30 dark:text-sky-400 font-black px-2 py-0.5 rounded-full">
              {filteredSchools.length}
            </span>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search school name..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full glass-input rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:ring-zust-blue text-gray-800 dark:text-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[9px]">
                <th className="px-4 py-3 w-8">#</th>
                <th
                  className="px-4 py-3 cursor-pointer hover:text-zust-blue dark:hover:text-sky-400 transition-colors select-none"
                  onClick={() => handleSort('schoolName')}
                >
                  <div className="flex items-center gap-1.5">
                    School Name <SortIcon field="schoolName" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 cursor-pointer hover:text-zust-blue dark:hover:text-sky-400 transition-colors select-none text-center"
                  onClick={() => handleSort('studentCount')}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    Total Visits <SortIcon field="studentCount" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 cursor-pointer hover:text-zust-blue dark:hover:text-sky-400 transition-colors select-none text-center"
                  onClick={() => handleSort('wantToStudyCount')}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    Interested <SortIcon field="wantToStudyCount" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 cursor-pointer hover:text-zust-blue dark:hover:text-sky-400 transition-colors select-none text-center"
                  onClick={() => handleSort('percentInterested')}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    Yield Rate <SortIcon field="percentInterested" />
                  </div>
                </th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSchools.map((sch, i) => {
                const rank = schools.findIndex(s => s.schoolName === sch.schoolName);
                const isTop3 = rank < 3;
                return (
                  <motion.tr
                    key={sch.schoolName}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors group"
                  >
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-black font-mono ${isTop3 ? MEDAL_COLORS[rank].text : 'text-gray-400 dark:text-gray-600'}`}>
                        {rank + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${isTop3 ? MEDAL_COLORS[rank].border + ' ' + MEDAL_COLORS[rank].bg : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                          <School className={`w-3.5 h-3.5 ${isTop3 ? MEDAL_COLORS[rank].text : 'text-gray-400 dark:text-gray-500'}`} />
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white text-xs leading-none">{sch.schoolName}</div>
                          {isTop3 && (
                            <span className={`text-[9px] font-black ${MEDAL_COLORS[rank].text} uppercase tracking-wider`}>
                              {MEDAL_COLORS[rank].label}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Users className="w-3 h-3 text-gray-400 dark:text-gray-500" />
                        <span className="font-bold text-gray-900 dark:text-white">{sch.studentCount}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle className="w-3 h-3" /> {sch.wantToStudyCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-zust-blue h-full rounded-full transition-all duration-500"
                            style={{ width: `${sch.percentInterested}%` }}
                          />
                        </div>
                        <span className={`font-black text-[11px] font-mono ${sch.percentInterested >= 70 ? 'text-emerald-600 dark:text-emerald-400' : sch.percentInterested >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-500 dark:text-rose-400'}`}>
                          {sch.percentInterested}%
                        </span>
                        {sch.percentInterested >= 60
                          ? <TrendingUp className="w-3 h-3 text-emerald-500" />
                          : <TrendingDown className="w-3 h-3 text-rose-400" />
                        }
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedSchool(sch.schoolName)}
                        className="px-2.5 py-1 bg-zust-blue/10 dark:bg-sky-900/20 hover:bg-zust-blue/20 dark:hover:bg-sky-900/40 text-zust-blue dark:text-sky-400 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ml-auto"
                      >
                        View Students <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </motion.tr>
                );
              })}
              {filteredSchools.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <School className="w-8 h-8 text-slate-200 dark:text-slate-700 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 dark:text-gray-600 uppercase tracking-wider">
                      {searchQuery ? 'No schools match your search' : 'No schools recorded yet'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── School Detail Drawer / Modal ─── */}
      <AnimatePresence>
        {selectedSchool && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-brand-accent dark:bg-sky-900/30 text-zust-blue dark:text-sky-400 rounded-xl shrink-0">
                    <School className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">School Profile</p>
                    <h3 className="text-base font-display font-extrabold text-gray-900 dark:text-white mt-0.5 leading-tight">
                      {selectedSchool}
                    </h3>
                    {!drawerLoading && (
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 font-semibold mt-0.5">
                        {schoolStudents.length} registered students · {schoolStudents.filter(s => s.wantToStudy).length} interested
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!drawerLoading && schoolStudents.length > 0 && (
                    <button
                      onClick={() => handleExportSchool(selectedSchool, schoolStudents)}
                      className="flex items-center gap-1.5 text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/30 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  )}
                  <button
                    onClick={() => { setSelectedSchool(null); setSchoolStudents([]); }}
                    className="p-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-gray-400 hover:text-gray-800 dark:hover:text-white rounded-xl transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stats bar */}
              {!drawerLoading && (() => {
                const stat = schools.find(s => s.schoolName === selectedSchool);
                return stat ? (
                  <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800 shrink-0 bg-slate-50/70 dark:bg-slate-950/40">
                    <div className="text-center py-3">
                      <div className="text-lg font-black text-gray-900 dark:text-white font-display">{stat.studentCount}</div>
                      <div className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Total Visits</div>
                    </div>
                    <div className="text-center py-3">
                      <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-display">{stat.wantToStudyCount}</div>
                      <div className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Interested</div>
                    </div>
                    <div className="text-center py-3">
                      <div className="text-lg font-black text-zust-blue dark:text-sky-400 font-display">{stat.percentInterested}%</div>
                      <div className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Yield Rate</div>
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Students List */}
              <div className="overflow-y-auto flex-1">
                {drawerLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 rounded-full border-4 border-slate-100 dark:border-slate-800 border-t-zust-blue animate-spin" />
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0">
                      <tr className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[9px]">
                        <th className="px-4 py-2.5">Student Name</th>
                        <th className="px-4 py-2.5">Faculty / Department</th>
                        <th className="px-4 py-2.5">Shift</th>
                        <th className="px-4 py-2.5 text-center">Interest</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {schoolStudents.map(s => (
                        <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-gray-900 dark:text-white">{s.studentName}</div>
                            <div className="text-[9px] font-mono text-gray-400 dark:text-gray-500 mt-0.5">{s.phoneNumber}</div>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-zust-blue dark:text-sky-400 text-[11px]">{s.interestedFaculty.replace('Faculty of ', '')}</div>
                            <div className="text-[9px] text-gray-400 dark:text-gray-500 mt-0.5">{s.interestedDepartment}</div>
                          </td>
                          <td className="px-4 py-2.5 text-gray-600 dark:text-slate-400 font-medium">{s.studyShift}</td>
                          <td className="px-4 py-2.5 text-center">
                            {s.wantToStudy ? (
                              <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-bold">
                                <CheckCircle className="w-3 h-3" /> Yes
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full text-[9px] font-bold">
                                <XCircle className="w-3 h-3" /> No
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {schoolStudents.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-gray-400 dark:text-gray-600 font-semibold italic text-xs">
                            No student records for this school.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
