import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, School, Trash2, Edit2, FileDown, Eye, Check, X, ShieldAlert, Heart, Calendar, Phone, Clock, Bookmark, ArrowRight } from 'lucide-react';
import { StudentEvaluation, SchoolStats, StudyShift } from '../types';

interface EvaluationSectionProps {
  currentActorId: string;
  onRefreshTrigger?: () => void;
}

const COMMON_FACULTIES = [
  'Faculty of Agricultural Sciences',
  'Faculty of Health Science',
  'Faculty of Business and Management Sciences',
  'Faculty of Computer and Information Science'
];

export default function EvaluationSection({ currentActorId, onRefreshTrigger }: EvaluationSectionProps) {
  const [evaluations, setEvaluations] = useState<StudentEvaluation[]>([]);
  const [schoolsStats, setSchoolsStats] = useState<SchoolStats[]>([]);
  const [topSchools, setTopSchools] = useState<SchoolStats[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState('');
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState('');
  const [selectedShiftFilter, setSelectedShiftFilter] = useState('');
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState('');

  // School Selector Feature (For specific school deep dive & export)
  const [selectedDeepDiveSchool, setSelectedDeepDiveSchool] = useState<string>('');

  // Selected Student Detail Drawer State
  const [viewingStudent, setViewingStudent] = useState<StudentEvaluation | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentEvaluation | null>(null);

  const fetchEvaluationsAndStats = async () => {
    try {
      setLoading(true);
      const [evalsRes, schoolsRes] = await Promise.all([
        fetch('/api/evaluations'),
        fetch('/api/stats/schools')
      ]);

      if (evalsRes.ok && schoolsRes.ok) {
        const evalsData = await evalsRes.json();
        const schoolsData = await schoolsRes.json();
        setEvaluations(evalsData);
        setSchoolsStats(schoolsData.allSchools || []);
        setTopSchools(schoolsData.topSchools || []);
        
        // Auto-select the top school for deep dive if none selected
        if (schoolsData.allSchools && schoolsData.allSchools.length > 0 && !selectedDeepDiveSchool) {
          setSelectedDeepDiveSchool(schoolsData.allSchools[0].schoolName);
        }
      }
    } catch (err) {
      console.error('Error fetching evaluation data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSoftDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to move ${name}'s evaluation form to the Recycle Bin?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/evaluations/${id}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': currentActorId
        }
      });
      if (res.ok) {
        fetchEvaluationsAndStats();
        if (onRefreshTrigger) onRefreshTrigger();
        if (viewingStudent?.id === id) setViewingStudent(null);
      }
    } catch (err) {
      console.error('Error trashing evaluation:', err);
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    try {
      const res = await fetch(`/api/evaluations/${editingStudent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentActorId
        },
        body: JSON.stringify(editingStudent)
      });

      if (res.ok) {
        setEditingStudent(null);
        fetchEvaluationsAndStats();
        if (onRefreshTrigger) onRefreshTrigger();
      }
    } catch (err) {
      console.error('Error updating evaluation details:', err);
    }
  };

  // Export specific school's data to CSV/JSON
  const handleExportSchoolData = (schoolName: string) => {
    const schoolEvaluations = evaluations.filter(e => e.schoolName.toLowerCase() === schoolName.toLowerCase());
    if (schoolEvaluations.length === 0) {
      alert('No student records found to export for this school.');
      return;
    }

    // Generate CSV contents
    const headers = 'ID,Student Name,Phone,Graduation Year,Visit Date,Interested ZUST,Faculty,Department,Study Shift,Comments\n';
    const rows = schoolEvaluations.map(e => 
      `"${e.id}","${e.studentName}","${e.phoneNumber}",${e.graduationYear},"${e.dateOfVisit}",${e.wantToStudy},"${e.interestedFaculty}","${e.interestedDepartment}","${e.studyShift}","${e.comments.replace(/"/g, '""')}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ZUST_Baidoa_${schoolName.replace(/\s+/g, '_')}_Evaluations.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export all filtered data to CSV
  const handleExportFilteredCSV = () => {
    if (filteredEvals.length === 0) {
      alert('No filtered records to export.');
      return;
    }

    const headers = 'ID,Student Name,Phone,High School,Graduation Year,Visit Date,Interested ZUST,Faculty,Department,Study Shift,Comments\n';
    const rows = filteredEvals.map(e => 
      `"${e.id}","${e.studentName}","${e.phoneNumber}","${e.schoolName}",${e.graduationYear},"${e.dateOfVisit}",${e.wantToStudy},"${e.interestedFaculty}","${e.interestedDepartment}","${e.studyShift}","${e.comments.replace(/"/g, '""')}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ZUST_Filtered_Student_Evaluations_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    fetchEvaluationsAndStats();
  }, []);

  // Filter evaluations list
  const filteredEvals = evaluations.filter(e => {
    const matchesSearch = searchQuery ? (
      e.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.phoneNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.schoolName.toLowerCase().includes(searchQuery.toLowerCase())
    ) : true;

    const matchesSchool = selectedSchoolFilter ? e.schoolName === selectedSchoolFilter : true;
    const matchesFaculty = selectedFacultyFilter ? e.interestedFaculty === selectedFacultyFilter : true;
    const matchesShift = selectedShiftFilter ? e.studyShift === selectedShiftFilter : true;
    const matchesDepartment = selectedDepartmentFilter ? e.interestedDepartment === selectedDepartmentFilter : true;

    return matchesSearch && matchesSchool && matchesFaculty && matchesShift && matchesDepartment;
  });

  // Specific Deep Dive School Details
  const deepDiveStats = schoolsStats.find(s => s.schoolName === selectedDeepDiveSchool);
  const deepDiveStudents = evaluations.filter(e => e.schoolName === selectedDeepDiveSchool);

  return (
    <div className="space-y-4">
      
      {/* 1. TOP THREE SCHOOLS SUMMARY PANEL */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {topSchools.slice(0, 3).map((sch, i) => (
          <div key={sch.schoolName} className="glass-panel rounded-lg p-3.5 border border-black shadow-sm flex items-center justify-between gap-3 relative overflow-hidden">
            <div className="space-y-0.5">
              <span className="text-[9px] font-bold text-zust-blue uppercase tracking-wider flex items-center gap-1">
                <School className="w-3.5 h-3.5" /> Rank #{i + 1} Feeder School
              </span>
              <h4 className="font-bold text-xs text-black truncate max-w-[170px]" title={sch.schoolName}>
                {sch.schoolName}
              </h4>
              <p className="text-[10px] text-black font-medium">
                {sch.studentCount} prospective visits logged
              </p>
            </div>
            <div className="text-right">
              <div className="text-base font-bold text-zust-blue font-display">{sch.percentInterested}%</div>
              <div className="text-[8px] text-black font-bold uppercase tracking-wider">Interest</div>
            </div>
            {/* Background design circle */}
            <div className="absolute -right-6 -bottom-6 w-12 h-12 bg-zust-blue/5 rounded-full" />
          </div>
        ))}
      </div>

      {/* 2. SPECIFIC SCHOOL SELECTOR DEEP-DIVE SECTION */}
      <div className="glass-panel rounded-lg p-4 border border-white/50 dark:border-slate-800/50 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-black pb-2 gap-3">
          <div>
            <h3 className="font-display font-bold text-xs md:text-sm text-zust-blue flex items-center gap-1.5">
              <School className="w-4 h-4 text-zust-blue" />
              Comprehensive Feeder School Deep Dive
            </h3>
            <p className="text-[10px] text-black mt-0.5">
              Select any high school in Baidoa to inspect enrollment interest ratios, total candidates, and export.
            </p>
          </div>

          {/* School Selector Dropdown */}
          <div className="flex gap-2">
            <select
              value={selectedDeepDiveSchool}
              onChange={e => setSelectedDeepDiveSchool(e.target.value)}
              className="glass-input rounded-lg px-2.5 py-1.5 text-[11px] font-bold focus:ring-zust-blue text-gray-800 dark:text-white"
            >
              <option value="" disabled>Select high school...</option>
              {schoolsStats.map(s => (
                <option key={s.schoolName} value={s.schoolName}>{s.schoolName}</option>
              ))}
            </select>

            <button
              onClick={() => handleExportSchoolData(selectedDeepDiveSchool)}
              disabled={!selectedDeepDiveSchool}
              className="bg-zust-blue hover:bg-zust-dark disabled:opacity-50 text-white text-[10px] font-bold rounded-lg px-3 py-1.5 flex items-center gap-1 shadow-sm transition-all cursor-pointer"
            >
              <FileDown className="w-3 h-3" /> Export School
            </button>
          </div>
        </div>

        {deepDiveStats ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-2.5 rounded-lg border border-black">
            <div className="text-center md:text-left">
              <span className="text-[9px] text-black font-bold uppercase tracking-wider">Total Candidates Visited</span>
              <div className="text-lg font-bold font-display text-black mt-0.5">{deepDiveStats.studentCount}</div>
            </div>
            <div className="text-center md:text-left">
              <span className="text-[9px] text-black font-bold uppercase tracking-wider">Interested in enrolling</span>
              <div className="text-lg font-bold font-display text-black mt-0.5">{deepDiveStats.wantToStudyCount}</div>
            </div>
            <div className="text-center md:text-left">
              <span className="text-[9px] text-black font-bold uppercase tracking-wider">Interest Rate</span>
              <div className="text-lg font-bold font-display text-zust-blue mt-0.5">{deepDiveStats.percentInterested}%</div>
            </div>
            <div className="flex items-center justify-center md:justify-end">
              <div className="w-20 bg-gray-200 h-2 rounded-full overflow-hidden">
                <div className="bg-zust-blue h-full" style={{ width: `${deepDiveStats.percentInterested}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-gray-400 dark:text-gray-500 italic font-medium">Please select a school above to analyze its parameters.</p>
        )}

        {/* Selected School's Student Sub-table */}
        {selectedDeepDiveSchool && (
          <div className="space-y-1.5">
            <h4 className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Student Visits roster — {selectedDeepDiveSchool}</h4>
            <div className="overflow-hidden border border-black rounded-lg">
              <table className="w-full text-left border-collapse text-[11px] bg-white">
                <thead>
                  <tr className="bg-gray-100 border-b border-black text-black font-semibold">
                    <th className="px-2.5 py-1.5">Candidate Name</th>
                    <th className="px-2.5 py-1.5">Phone</th>
                    <th className="px-2.5 py-1.5">Target Faculty / Course</th>
                    <th className="px-2.5 py-1.5">Shift</th>
                    <th className="px-2.5 py-1.5 text-center">Interest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black font-medium text-black">
                  {deepDiveStudents.map(std => (
                    <tr key={std.id} className="hover:bg-gray-50">
                      <td className="px-2.5 py-1.5 font-bold text-black">{std.studentName}</td>
                      <td className="px-2.5 py-1.5 font-mono text-black">{std.phoneNumber}</td>
                      <td className="px-2.5 py-1.5">
                        <span className="font-bold text-zust-blue">{std.interestedFaculty.replace('Faculty of ', '')}</span>
                        <span className="text-black text-[9px] block font-medium">{std.interestedDepartment}</span>
                      </td>
                      <td className="px-2.5 py-1.5 text-black">{std.studyShift}</td>
                      <td className="px-2.5 py-1.5 text-center">
                        {std.wantToStudy ? (
                          <span className="bg-black text-white px-2 py-0.5 rounded-md text-[9px] font-bold">Yes</span>
                        ) : (
                          <span className="border border-black text-black px-2 py-0.5 rounded-md text-[9px] font-bold">No</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {deepDiveStudents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-3 text-center text-black italic">No candidates registered for this school.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 3. EVALUATIONS SEARCH & FILTERS TABULATION */}
      <div className="glass-panel rounded-lg p-4 border border-white/50 dark:border-slate-800/50 shadow-sm space-y-4">
        
        {/* Header and filters line */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-2 gap-2">
            <div>
              <h3 className="font-display font-bold text-xs md:text-sm text-zust-blue dark:text-sky-400 flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-zust-blue" />
                Prospect evaluations Registry ({filteredEvals.length})
              </h3>
            </div>
            <button
              onClick={handleExportFilteredCSV}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg px-3 py-1.5 flex items-center gap-1 shadow-sm transition-all cursor-pointer self-start"
            >
              <FileDown className="w-3.5 h-3.5" /> Export Filtered List
            </button>
          </div>

          {/* Filter Controls Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-[11px]">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search candidates, phone..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full glass-input rounded-lg pl-8 pr-2.5 py-1.5 focus:ring-zust-blue text-[11px] font-medium text-gray-700"
              />
            </div>

            {/* School Filter */}
            <select
              value={selectedSchoolFilter}
              onChange={e => setSelectedSchoolFilter(e.target.value)}
              className="w-full glass-input rounded-lg px-2 py-1.5 focus:ring-zust-blue text-[11px] font-medium text-gray-700"
            >
              <option value="">Filter by High School (All)</option>
              {schoolsStats.map(s => (
                <option key={s.schoolName} value={s.schoolName}>{s.schoolName}</option>
              ))}
            </select>

            {/* Faculty Filter */}
            <select
              value={selectedFacultyFilter}
              onChange={e => {
                setSelectedFacultyFilter(e.target.value);
                setSelectedDepartmentFilter(''); // reset department when faculty changes
              }}
              className="w-full glass-input rounded-lg px-2 py-1.5 focus:ring-zust-blue text-[11px] font-medium text-gray-700"
            >
              <option value="">Filter by Faculty (All)</option>
              {COMMON_FACULTIES.map(fac => (
                <option key={fac} value={fac}>{fac.replace('Faculty of ', '')}</option>
              ))}
            </select>

            {/* Department Filter */}
            <select
              value={selectedDepartmentFilter}
              onChange={e => setSelectedDepartmentFilter(e.target.value)}
              className="w-full glass-input rounded-lg px-2 py-1.5 focus:ring-zust-blue text-[11px] font-medium text-gray-700"
            >
              <option value="">Filter by Department (All)</option>
              {Array.from(
                new Set(
                  evaluations
                    .filter(e => !selectedFacultyFilter || e.interestedFaculty === selectedFacultyFilter)
                    .map(e => e.interestedDepartment)
                    .filter(Boolean)
                )
              )
                .sort()
                .map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
            </select>

            {/* Shift Filter */}
            <select
              value={selectedShiftFilter}
              onChange={e => setSelectedShiftFilter(e.target.value)}
              className="w-full glass-input rounded-lg px-2 py-1.5 focus:ring-zust-blue text-[11px] font-medium text-gray-700"
            >
              <option value="">Filter by Shift (All)</option>
              <option value="Full Time">Full Time</option>
              <option value="Part Time">Part Time</option>
            </select>
          </div>
        </div>

        {/* Primary evaluations list table */}
        {loading ? (
          <div className="py-8 flex justify-center">
            <svg className="animate-spin h-6 w-6 text-zust-blue" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-gray-100 border-b border-black text-black font-semibold">
                  <th className="px-2.5 py-1.5">Student Name</th>
                  <th className="px-2.5 py-1.5">High School</th>
                  <th className="px-2.5 py-1.5">Choice Program</th>
                  <th className="px-2.5 py-1.5">Shift</th>
                  <th className="px-2.5 py-1.5 text-center">Interest</th>
                  <th className="px-2.5 py-1.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black font-medium text-black">
                {filteredEvals.map(evalu => (
                  <tr key={evalu.id} className="hover:bg-gray-50">
                    <td className="px-2.5 py-1.5">
                      <div>
                        <div className="font-bold text-black">{evalu.studentName}</div>
                        <div className="text-[9px] text-black font-mono mt-0.5">{evalu.phoneNumber}</div>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 font-bold text-black">{evalu.schoolName}</td>
                    <td className="px-2.5 py-1.5">
                      <div className="font-bold text-zust-blue">{evalu.interestedFaculty.replace('Faculty of ', '')}</div>
                      <div className="text-[9px] text-black block mt-0.5">{evalu.interestedDepartment}</div>
                    </td>
                    <td className="px-2.5 py-1.5 text-black">{evalu.studyShift}</td>
                    <td className="px-2.5 py-1.5 text-center">
                      {evalu.wantToStudy ? (
                        <span className="inline-flex items-center gap-1 text-white bg-black px-2 py-0.5 rounded-md font-bold">
                          Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-black border border-black px-2 py-0.5 rounded-md font-bold">
                          No
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setViewingStudent(evalu)}
                          className="p-1 hover:bg-gray-100 rounded text-black transition-all cursor-pointer"
                          title="View complete feedback"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingStudent(evalu)}
                          className="p-1 hover:bg-zust-blue/10 rounded text-black hover:text-zust-blue transition-all cursor-pointer"
                          title="Edit form details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleSoftDelete(evalu.id, evalu.studentName)}
                          className="p-1 hover:bg-rose-50 rounded text-black hover:text-rose-600 transition-all cursor-pointer"
                          title="Move to Recycle Bin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredEvals.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-black italic font-semibold">
                      No student records found matching active filter bounds.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. DETAIL DRAWER MODAL */}
      <AnimatePresence>
        {viewingStudent && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg p-4 md:p-5 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-black text-black space-y-4"
            >
              <div className="flex justify-between items-start border-b border-black pb-2.5">
                <div>
                  <span className="text-[9px] bg-zust-blue text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Form evaluation Profile
                  </span>
                  <h3 className="text-sm font-display font-bold text-black mt-1">{viewingStudent.studentName}</h3>
                </div>
                <button
                  onClick={() => setViewingStudent(null)}
                  className="p-1 bg-gray-100 hover:bg-gray-200 rounded text-black transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                <div className="space-y-1 bg-gray-50 p-2.5 rounded-lg border border-black">
                  <h5 className="text-[9px] text-black font-bold uppercase tracking-wider">Primary Information</h5>
                  <p className="flex items-center gap-1.5 font-bold text-black">
                    <Phone className="w-3.5 h-3.5 text-black" /> {viewingStudent.phoneNumber}
                  </p>
                  <p className="flex items-center gap-1.5 font-bold text-black">
                    <School className="w-3.5 h-3.5 text-black" /> {viewingStudent.schoolName}
                  </p>
                  <p className="text-[10px] text-black font-semibold pl-5">
                    Graduation: Class of {viewingStudent.graduationYear}
                  </p>
                </div>

                <div className="space-y-1 bg-gray-50 p-2.5 rounded-lg border border-black">
                  <h5 className="text-[9px] text-black font-bold uppercase tracking-wider">Registration Context</h5>
                  <p className="flex items-center gap-1.5 font-bold text-black">
                    <Calendar className="w-3.5 h-3.5 text-black" /> Visited: {viewingStudent.dateOfVisit}
                  </p>
                  <p className="flex items-center gap-1.5 font-bold text-black">
                    <Clock className="w-3.5 h-3.5 text-black" /> Created: {new Date(viewingStudent.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="md:col-span-2 space-y-1 bg-gray-50 p-2.5 rounded-lg border border-black">
                  <h5 className="text-[9px] text-black font-bold uppercase tracking-wider">University study Intentions</h5>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-semibold text-black">Wants to study at ZUST:</span>
                    {viewingStudent.wantToStudy ? (
                      <span className="bg-black text-white px-2.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Yes
                      </span>
                    ) : (
                      <span className="border border-black text-black px-2.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1">
                        <X className="w-3 h-3" /> No
                      </span>
                    )}
                  </div>

                  {viewingStudent.wantToStudy ? (
                    viewingStudent.reasonsYes.length > 0 && (
                      <p className="text-[11px] text-black mt-1.5">
                        <strong className="text-black">Reasons for choosing:</strong> {viewingStudent.reasonsYes.join(', ')}
                        {viewingStudent.reasonsYesOther && ` (${viewingStudent.reasonsYesOther})`}
                      </p>
                    )
                  ) : (
                    viewingStudent.reasonsNo.length > 0 && (
                      <p className="text-[11px] text-black mt-1.5">
                        <strong className="text-black">Reasons of disinterest:</strong> {viewingStudent.reasonsNo.join(', ')}
                        {viewingStudent.reasonsNoOther && ` (${viewingStudent.reasonsNoOther})`}
                      </p>
                    )
                  )}
                </div>

                <div className="md:col-span-2 space-y-1 bg-gray-50 p-2.5 rounded-lg border border-black">
                  <h5 className="text-[9px] text-black font-bold uppercase tracking-wider">Target Course & Academics</h5>
                  <div className="grid grid-cols-2 gap-2 mt-0.5">
                    <div>
                      <span className="text-[10px] text-black font-semibold block">FACULTY</span>
                      <span className="font-bold text-zust-blue text-[11px]">{viewingStudent.interestedFaculty}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-black font-semibold block">DEPARTMENT</span>
                      <span className="font-bold text-zust-blue text-[11px]">{viewingStudent.interestedDepartment}</span>
                    </div>
                    <div className="mt-1">
                      <span className="text-[10px] text-black font-semibold block">SHIFT PREFERENCE</span>
                      <span className="font-semibold text-black text-[10px] bg-gray-100 border border-black px-2 py-0.5 rounded inline-block mt-0.5">{viewingStudent.studyShift}</span>
                    </div>
                    <div className="mt-1">
                      <span className="text-[10px] text-black font-semibold block">REFERRAL INFO</span>
                      <span className="font-semibold text-black text-[10px] inline-block mt-0.5">{viewingStudent.hearAboutZUST.join(', ')}</span>
                    </div>
                  </div>
                </div>

                {viewingStudent.comments && (
                  <div className="md:col-span-2 space-y-0.5 bg-gray-50 p-2.5 rounded-lg border border-black">
                    <h5 className="text-[9px] text-black font-bold uppercase tracking-wider">Student Comments / suggestions</h5>
                    <p className="text-[11px] text-black leading-relaxed font-semibold italic">
                      "{viewingStudent.comments}"
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-black flex justify-end gap-1.5">
                <button
                  onClick={() => handleSoftDelete(viewingStudent.id, viewingStudent.studentName)}
                  className="bg-white border border-black hover:bg-rose-50 text-black rounded-lg px-3 py-1.5 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Move to Trash
                </button>
                <button
                  onClick={() => setViewingStudent(null)}
                  className="bg-black hover:bg-zust-dark text-white rounded-lg px-4 py-1.5 text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. EDIT RECORD MODAL */}
      <AnimatePresence>
        {editingStudent && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg p-4 md:p-5 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-black text-black space-y-3.5"
            >
              <div className="flex justify-between items-start border-b border-black pb-2">
                <h3 className="text-sm font-display font-bold text-zust-blue">
                  Edit evaluation Profile: {editingStudent.studentName}
                </h3>
                <button
                  onClick={() => setEditingStudent(null)}
                  className="p-1 bg-gray-100 hover:bg-gray-200 rounded text-black transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateStudent} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="editName" className="block text-black font-bold mb-1">Student Full Name</label>
                    <input
                      id="editName"
                      type="text"
                      required
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.studentName}
                      onChange={e => setEditingStudent({ ...editingStudent, studentName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label htmlFor="editPhone" className="block text-black font-bold mb-1">Phone Number</label>
                    <input
                      id="editPhone"
                      type="text"
                      required
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.phoneNumber}
                      onChange={e => setEditingStudent({ ...editingStudent, phoneNumber: e.target.value })}
                    />
                  </div>

                  <div>
                    <label htmlFor="editSchool" className="block text-black font-bold mb-1">Graduated High School</label>
                    <input
                      id="editSchool"
                      type="text"
                      required
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.schoolName}
                      onChange={e => setEditingStudent({ ...editingStudent, schoolName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label htmlFor="editGradYear" className="block text-black font-bold mb-1">Graduation Year</label>
                    <input
                      id="editGradYear"
                      type="number"
                      required
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.graduationYear}
                      onChange={e => setEditingStudent({ ...editingStudent, graduationYear: parseInt(e.target.value) })}
                    />
                  </div>

                  <div>
                    <label htmlFor="editFaculty" className="block text-black font-bold mb-1">Faculty Intended</label>
                    <select
                      id="editFaculty"
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.interestedFaculty}
                      onChange={e => setEditingStudent({ ...editingStudent, interestedFaculty: e.target.value })}
                    >
                      {COMMON_FACULTIES.map(fac => (
                        <option key={fac} value={fac}>{fac}</option>
                      ))}
                      <option value="Other Faculty">Other Faculty</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="editDept" className="block text-black font-bold mb-1">Department</label>
                    <input
                      id="editDept"
                      type="text"
                      required
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.interestedDepartment}
                      onChange={e => setEditingStudent({ ...editingStudent, interestedDepartment: e.target.value })}
                    />
                  </div>

                  <div>
                    <label htmlFor="editShift" className="block text-black font-bold mb-1">Study Shift</label>
                    <select
                      id="editShift"
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.studyShift}
                      onChange={e => setEditingStudent({ ...editingStudent, studyShift: e.target.value as StudyShift })}
                    >
                      <option value="Full Time">Full Time</option>
                      <option value="Part Time">Part Time</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="editWantToStudy" className="block text-black font-bold mb-1">Wants to study at ZUST</label>
                    <select
                      id="editWantToStudy"
                      className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                      value={editingStudent.wantToStudy ? 'yes' : 'no'}
                      onChange={e => setEditingStudent({ ...editingStudent, wantToStudy: e.target.value === 'yes' })}
                    >
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="editComments" className="block text-black font-bold mb-1">Evaluation comments</label>
                  <textarea
                    id="editComments"
                    rows={2}
                    className="w-full glass-input rounded-lg px-2.5 py-1.5 text-xs text-black"
                    value={editingStudent.comments}
                    onChange={e => setEditingStudent({ ...editingStudent, comments: e.target.value })}
                  />
                </div>

                <div className="pt-2 flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="bg-white hover:bg-gray-50 text-black border border-black rounded-lg px-3 py-1.5 font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-black hover:bg-zust-dark text-white rounded-lg px-4 py-1.5 font-bold shadow-md transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
