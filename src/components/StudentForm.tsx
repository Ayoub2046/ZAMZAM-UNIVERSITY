import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, ClipboardList, Phone, GraduationCap, Calendar, MessageSquare, Send, X } from 'lucide-react';
import { StudentEvaluation, StudyShift } from '../types';

interface StudentFormProps {
  onSubmitSuccess: () => void;
  isAdminMode?: boolean;
}

const COMMON_BAIDOA_SCHOOLS = [
  'Baidoa Model High School',
  'Horseed Secondary School',
  'Dr. Ayub High School',
  'Salahuddin Secondary School',
  'Al-Qalam High School',
  'Baidoa International School',
  'Abdullahi Ibrahim Secondary School',
  'Baidoa Secondary School'
];

const FACULTY_DEPARTMENTS: Record<string, string[]> = {
  'Faculty of Agricultural Sciences': ['Department of Agriculture'],
  'Faculty of Health Science': [
    'Department of Nursing',
    'Department of Midwifery',
    'Department of Nutrition',
    'Department of Public Health',
    'Department of Medical Laboratory'
  ],
  'Faculty of Business and Management Sciences': [
    'Department of Public Administration',
    'Department of Business Administration'
  ],
  'Faculty of Computer and Information Science': ['Department of Information Technology'],
  'Other Faculty': []
};

export default function StudentForm({ onSubmitSuccess, isAdminMode = false }: StudentFormProps) {
  const [formData, setFormData] = useState<Partial<StudentEvaluation>>({
    studentName: '',
    phoneNumber: '',
    schoolName: '',
    graduationYear: new Date().getFullYear(),
    dateOfVisit: new Date().toISOString().split('T')[0],
    wantToStudy: true,
    reasonsYes: [],
    reasonsYesOther: '',
    reasonsNo: [],
    reasonsNoOther: '',
    interestedFaculty: 'Faculty of Health Science',
    interestedDepartment: 'Department of Nursing',
    studyShift: 'Full Time',
    hearAboutZUST: [],
    hearAboutZUSTOther: '',
    comments: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCheckboxChange = (field: 'reasonsYes' | 'reasonsNo' | 'hearAboutZUST', value: string) => {
    const list = (formData[field] as string[]) || [];
    if (list.includes(value)) {
      setFormData({ ...formData, [field]: list.filter(item => item !== value) });
    } else {
      setFormData({ ...formData, [field]: [...list, value] });
    }
  };

  const handleFacultyChange = (faculty: string) => {
    const departments = FACULTY_DEPARTMENTS[faculty] || [];
    setFormData({
      ...formData,
      interestedFaculty: faculty,
      interestedDepartment: departments[0] || ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentName || !formData.phoneNumber || !formData.schoolName) {
      setErrorMsg('Please fill in all student information (Name, Phone, and School).');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/evaluations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': isAdminMode ? 'usr_2' : 'Student'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to submit form. Please check your network.');
      }

      setSuccessMsg('Form successfully submitted! Thank you for your interest in Zamzam University.');
      
      // Reset form
      setFormData({
        studentName: '',
        phoneNumber: '',
        schoolName: '',
        graduationYear: new Date().getFullYear(),
        dateOfVisit: new Date().toISOString().split('T')[0],
        wantToStudy: true,
        reasonsYes: [],
        reasonsYesOther: '',
        reasonsNo: [],
        reasonsNoOther: '',
        interestedFaculty: 'Faculty of Health Science',
        interestedDepartment: 'Department of Nursing',
        studyShift: 'Full Time',
        hearAboutZUST: [],
        hearAboutZUSTOther: '',
        comments: ''
      });

      setTimeout(() => {
        setSuccessMsg(null);
        onSubmitSuccess();
      }, 3500);
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="student-evaluation-form" className="max-w-3xl mx-auto glass-panel rounded-2xl p-5 md:p-6 text-gray-800 dark:text-slate-100 shadow-md transition-all duration-200">
      <div className="flex flex-col md:flex-row items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-4 mb-5 gap-3">
        <div className="text-left">
          <h2 className="text-base md:text-lg font-display font-black text-zust-dark dark:text-sky-400 flex items-center gap-2">
            <ClipboardList className="w-5.5 h-5.5 text-zust-blue dark:text-sky-400" />
            Student Evaluation Form 2026
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-[10px] font-bold tracking-wider mt-0.5 uppercase">
            ZAMZAM UNIVERSITY OF SCIENCE AND TECHNOLOGY — BAIDOA CAMPUS
          </p>
        </div>
        <div className="bg-brand-accent text-zust-blue border border-zust-blue/20 dark:bg-zust-blue/15 dark:text-sky-300 dark:border-sky-500/20 px-3.5 py-1.5 rounded-full text-[10px] font-bold tracking-wide">
          Academic Year 2026
        </div>
      </div>

      {successMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-300 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800/80 dark:text-emerald-300 rounded-xl p-3.5 mb-5 flex items-start gap-2.5 shadow-sm text-xs font-medium"
        >
          <div className="bg-emerald-500 dark:bg-emerald-600 rounded-full p-0.5 text-white shrink-0 mt-0.5">
            <Check className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <h4 className="font-extrabold text-emerald-900 dark:text-emerald-400 text-xs">Submission Successful</h4>
            <p className="text-[11px] mt-0.5 font-medium">{successMsg}</p>
          </div>
        </motion.div>
      )}

      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-rose-50 border border-rose-300 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800/80 dark:text-rose-300 rounded-xl p-3.5 mb-5 flex items-start gap-2.5 shadow-sm text-xs font-medium"
        >
          <div className="bg-rose-500 dark:bg-rose-600 rounded-full p-0.5 text-white shrink-0 mt-0.5">
            <X className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <h4 className="font-extrabold text-rose-900 dark:text-rose-400 text-xs">Validation Error</h4>
            <p className="text-[11px] mt-0.5 font-medium">{errorMsg}</p>
          </div>
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: STUDENT INFORMATION */}
        <div className="space-y-3.5">
          <h3 className="text-xs font-extrabold text-zust-dark dark:text-sky-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-3 uppercase tracking-wider text-left">
            <span className="bg-zust-blue text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black font-mono">A</span>
            Section A: Student Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            <div className="text-left">
              <label htmlFor="studentName" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5 flex items-center gap-1">
                Student Full Name <span className="text-rose-500 font-extrabold">*</span>
              </label>
              <input
                id="studentName"
                type="text"
                required
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs focus:ring-zust-blue placeholder-gray-400 dark:placeholder-slate-600"
                placeholder="e.g., Anas Mohamed Nur"
                value={formData.studentName}
                onChange={e => setFormData({ ...formData, studentName: e.target.value })}
              />
            </div>

            <div className="text-left">
              <label htmlFor="phoneNumber" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> Phone Number <span className="text-rose-500 font-extrabold">*</span>
              </label>
              <input
                id="phoneNumber"
                type="tel"
                required
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs focus:ring-zust-blue placeholder-gray-400 dark:placeholder-slate-600"
                placeholder="e.g., +252 61 XXXXXXX"
                value={formData.phoneNumber}
                onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
              />
            </div>

            <div className="text-left">
              <label htmlFor="schoolName" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> Graduated High School <span className="text-rose-500 font-extrabold">*</span>
              </label>
              <div className="relative">
                <input
                  id="schoolName"
                  type="text"
                  required
                  list="baidoa-schools"
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs focus:ring-zust-blue placeholder-gray-400 dark:placeholder-slate-600"
                  placeholder="Type or select High School"
                  value={formData.schoolName}
                  onChange={e => setFormData({ ...formData, schoolName: e.target.value })}
                />
                <datalist id="baidoa-schools">
                  {COMMON_BAIDOA_SCHOOLS.map(sch => (
                    <option key={sch} value={sch} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left">
              <div>
                <label htmlFor="graduationYear" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5 flex items-center gap-1">
                  Graduation Year
                </label>
                <select
                  id="graduationYear"
                  className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-zust-blue dark:bg-slate-900"
                  value={formData.graduationYear}
                  onChange={e => setFormData({ ...formData, graduationYear: parseInt(e.target.value) })}
                >
                  {[2027, 2026, 2025, 2024, 2023, 2022].map(yr => (
                    <option key={yr} value={yr} className="dark:bg-slate-950">{yr}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dateOfVisit" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" /> Date of Visit
                </label>
                <input
                  id="dateOfVisit"
                  type="date"
                  className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-zust-blue"
                  value={formData.dateOfVisit}
                  onChange={e => setFormData({ ...formData, dateOfVisit: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* SECTION B: INTEREST IN ZAMZAM UNIVERSITY */}
        <div className="space-y-3.5 text-left">
          <h3 className="text-xs font-extrabold text-zust-dark dark:text-sky-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-3 uppercase tracking-wider text-left">
            <span className="bg-zust-blue text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black font-mono">B</span>
            Section B: Interest in Zamzam University
          </h3>
          
          <div className="space-y-4">
            <div className="text-left">
              <p className="text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">1. Do you want to study at Zamzam University?</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, wantToStudy: true })}
                  className={`flex-1 py-3 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    formData.wantToStudy
                      ? 'bg-brand-accent/70 border-zust-blue text-zust-blue dark:bg-zust-blue/20 dark:border-sky-400 dark:text-sky-300'
                      : 'bg-white border-slate-200 text-gray-500 hover:bg-slate-50 dark:bg-slate-900/40 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/40'
                  }`}
                >
                  Yes, I want to study here
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, wantToStudy: false })}
                  className={`flex-1 py-3 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    !formData.wantToStudy
                      ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-500 text-amber-700 dark:text-amber-400'
                      : 'bg-white border-slate-200 text-gray-500 hover:bg-slate-50 dark:bg-slate-900/40 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/40'
                  }`}
                >
                  No, I prefer options elsewhere
                </button>
              </div>
            </div>

            {formData.wantToStudy ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-brand-accent/20 dark:bg-zust-blue/5 border border-zust-blue/10 dark:border-zust-blue/20 rounded-xl p-4 space-y-3"
              >
                <p className="text-[10px] font-black text-zust-blue dark:text-sky-400 uppercase tracking-widest text-left">Select factors of interest:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {['Good quality', 'Affordable fees', 'Available programs', 'Good environment'].map(reason => (
                    <label key={reason} className="flex items-center gap-2.5 font-bold text-gray-700 dark:text-slate-300 cursor-pointer hover:text-gray-950 dark:hover:text-white text-left">
                      <input
                        type="checkbox"
                        checked={formData.reasonsYes?.includes(reason) || false}
                        onChange={() => handleCheckboxChange('reasonsYes', reason)}
                        className="w-4.5 h-4.5 rounded border-slate-300 dark:border-slate-700 text-zust-blue focus:ring-zust-blue dark:bg-slate-900"
                      />
                      {reason}
                    </label>
                  ))}
                </div>
                <div className="pt-2.5 border-t border-slate-200/50 dark:border-slate-800 text-left">
                  <label htmlFor="reasonsYesOther" className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Other Factors of Interest:</label>
                  <input
                    id="reasonsYesOther"
                    type="text"
                    className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-1 focus:ring-zust-blue"
                    placeholder="Describe any other factors..."
                    value={formData.reasonsYesOther || ''}
                    onChange={e => setFormData({ ...formData, reasonsYesOther: e.target.value })}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-amber-500/5 dark:bg-amber-500/5 border border-amber-500/10 dark:border-amber-500/20 rounded-xl p-4 space-y-3"
              >
                <p className="text-[10px] font-black text-amber-700 dark:text-amber-400 uppercase tracking-widest text-left">Select reasons of disinterest:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {['Prefer another university', 'Financial reasons', 'No preferred program', 'Not interested'].map(reason => (
                    <label key={reason} className="flex items-center gap-2.5 font-bold text-gray-700 dark:text-slate-300 cursor-pointer hover:text-gray-950 dark:hover:text-white text-left">
                      <input
                        type="checkbox"
                        checked={formData.reasonsNo?.includes(reason) || false}
                        onChange={() => handleCheckboxChange('reasonsNo', reason)}
                        className="w-4.5 h-4.5 rounded border-slate-300 dark:border-slate-700 text-amber-600 focus:ring-amber-500 dark:bg-slate-900"
                      />
                      {reason}
                    </label>
                  ))}
                </div>
                <div className="pt-2.5 border-t border-slate-200/50 dark:border-slate-800 text-left">
                  <label htmlFor="reasonsNoOther" className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Other Reasons of Disinterest:</label>
                  <input
                    id="reasonsNoOther"
                    type="text"
                    className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-1 focus:ring-amber-500"
                    placeholder="Describe any other factors..."
                    value={formData.reasonsNoOther || ''}
                    onChange={e => setFormData({ ...formData, reasonsNoOther: e.target.value })}
                  />
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* SECTION C: FACULTY AND DEPARTMENT CHOICE */}
        <div className="space-y-3.5 text-left">
          <h3 className="text-xs font-extrabold text-zust-dark dark:text-sky-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-3 uppercase tracking-wider text-left">
            <span className="bg-zust-blue text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black font-mono">C</span>
            Section C: Faculty and Department Choice
          </h3>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-2 font-bold uppercase tracking-wide text-left">
            Select the specific faculty and department you are interested in:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="text-left">
              <label htmlFor="interestedFaculty" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5">
                Target Faculty
              </label>
              <select
                id="interestedFaculty"
                className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-zust-blue dark:bg-slate-900"
                value={formData.interestedFaculty}
                onChange={e => handleFacultyChange(e.target.value)}
              >
                {Object.keys(FACULTY_DEPARTMENTS).map(fac => (
                  <option key={fac} value={fac} className="dark:bg-slate-950">{fac}</option>
                ))}
              </select>
            </div>

            <div className="text-left">
              <label htmlFor="interestedDepartment" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5">
                Target Department
              </label>
              {formData.interestedFaculty === 'Other Faculty' ? (
                <input
                  id="interestedDepartment"
                  type="text"
                  required
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs focus:ring-zust-blue"
                  placeholder="Specify department/course"
                  value={formData.interestedDepartment}
                  onChange={e => setFormData({ ...formData, interestedDepartment: e.target.value })}
                />
              ) : (
                <select
                  id="interestedDepartment"
                  className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-zust-blue dark:bg-slate-900"
                  value={formData.interestedDepartment}
                  onChange={e => setFormData({ ...formData, interestedDepartment: e.target.value })}
                >
                  {(FACULTY_DEPARTMENTS[formData.interestedFaculty || ''] || []).map(dept => (
                    <option key={dept} value={dept} className="dark:bg-slate-950">{dept}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* SECTION D & E: SIDE BY SIDE GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* SECTION D: STUDY SHIFT PREFERENCE */}
          <div className="space-y-3 text-left">
            <h3 className="text-xs font-extrabold text-zust-dark dark:text-sky-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-3 uppercase tracking-wider text-left">
              <span className="bg-zust-blue text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black font-mono">D</span>
              Section D: Shift Preference
            </h3>
            
            <p className="text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">Which study shift are you interested in?</p>
            <div className="flex gap-3">
              {['Full Time', 'Part Time'].map(shift => (
                <button
                  key={shift}
                  type="button"
                  onClick={() => setFormData({ ...formData, studyShift: shift as StudyShift })}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    formData.studyShift === shift
                      ? 'bg-brand-accent/70 border-zust-blue text-zust-blue dark:bg-zust-blue/20 dark:border-sky-400 dark:text-sky-300'
                      : 'bg-white border-slate-200 text-gray-500 hover:bg-slate-50 dark:bg-slate-900/40 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/40'
                  }`}
                >
                  {shift}
                </button>
              ))}
            </div>
          </div>

          {/* SECTION E: HOW DID YOU HEAR ABOUT US */}
          <div className="space-y-3 text-left">
            <h3 className="text-xs font-extrabold text-zust-dark dark:text-sky-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-3 uppercase tracking-wider text-left">
              <span className="bg-zust-blue text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black font-mono">E</span>
              Section E: Referral Channel
            </h3>
            
            <p className="text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">How did you hear about Zamzam University?</p>
            <div className="grid grid-cols-2 gap-2 mb-2 text-xs text-left">
              {['Social media', 'Friends/relatives', 'School visit program', 'Advertisement'].map(src => (
                <label key={src} className="flex items-center gap-2 font-bold text-gray-700 dark:text-slate-300 cursor-pointer hover:text-gray-950 dark:hover:text-white">
                  <input
                    type="checkbox"
                    checked={formData.hearAboutZUST?.includes(src) || false}
                    onChange={() => handleCheckboxChange('hearAboutZUST', src)}
                    className="w-4.5 h-4.5 rounded border-slate-300 dark:border-slate-700 text-zust-blue focus:ring-zust-blue dark:bg-slate-900"
                  />
                  {src}
                </label>
              ))}
            </div>
            <div>
              <input
                type="text"
                className="w-full glass-input rounded-xl px-3 py-2.5 text-xs focus:ring-zust-blue placeholder-gray-400 dark:placeholder-slate-600"
                placeholder="Other awareness source (specify)..."
                value={formData.hearAboutZUSTOther || ''}
                onChange={e => setFormData({ ...formData, hearAboutZUSTOther: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* SECTION F: COMMENTS / SUGGESTIONS */}
        <div className="space-y-3.5 text-left">
          <h3 className="text-xs font-extrabold text-zust-dark dark:text-sky-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-3 uppercase tracking-wider text-left">
            <span className="bg-zust-blue text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black font-mono">F</span>
            Section F: Comments & Suggestions
          </h3>
          <div>
            <label htmlFor="comments" className="block text-xs font-bold text-gray-700 dark:text-slate-350 mb-1.5 flex items-center gap-1.5 text-left">
              <MessageSquare className="w-4 h-4 text-gray-400 dark:text-slate-500" /> Additional Notes or Questions
            </label>
            <textarea
              id="comments"
              rows={2}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-xs focus:ring-zust-blue resize-y placeholder-gray-400 dark:placeholder-slate-600"
              placeholder="Provide any feedback, special requests, or queries regarding programs and scholarship policies in Baidoa..."
              value={formData.comments}
              onChange={e => setFormData({ ...formData, comments: e.target.value })}
            />
          </div>
        </div>

        {/* SUBMIT BUTTON */}
        <div className="pt-4 border-t border-slate-200/60 dark:border-slate-800 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`bg-zust-blue hover:bg-zust-dark text-white rounded-xl px-5 py-3 font-display font-black text-xs flex items-center gap-1.5 shadow-md hover:shadow-sky-500/10 transition-all duration-200 cursor-pointer ${
              isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                Submit Evaluation Form
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
