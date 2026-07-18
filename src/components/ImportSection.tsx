import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UploadCloud, CheckCircle2, AlertTriangle, FileSpreadsheet, Plus, HelpCircle, FileDown, Check, X } from 'lucide-react';
import { StudentEvaluation, StudyShift } from '../types';

interface ImportSectionProps {
  currentActorId: string;
  onImportSuccess: () => void;
}

export default function ImportSection({ currentActorId, onImportSuccess }: ImportSectionProps) {
  const [parsedRecords, setParsedRecords] = useState<Array<Omit<StudentEvaluation, 'id' | 'createdAt' | 'isDeleted'>>>([]);
  const [dragActive, setDragActive] = useState(false);
  const [pasteData, setPasteData] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  // Safe parsing helper for CSV contents supporting custom Excel headers
  const parseCSVString = (csvText: string) => {
    try {
      const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      if (lines.length < 2) {
        throw new Error('CSV must contain at least a header row and one data row.');
      }

      // Auto-detect delimiter: comma, semicolon, or tab
      let delimiter = ',';
      const firstLine = lines[0];
      const commaCount = (firstLine.match(/,/g) || []).length;
      const semiCount = (firstLine.match(/;/g) || []).length;
      const tabCount = (firstLine.match(/\t/g) || []).length;
      if (semiCount > commaCount && semiCount > tabCount) {
        delimiter = ';';
      } else if (tabCount > commaCount && tabCount > semiCount) {
        delimiter = '\t';
      }

      // Custom splitting function that respects quotes
      const splitLine = (text: string, delim: string) => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let j = 0; j < text.length; j++) {
          const char = text[j];
          if (char === '"' || char === "'") {
            inQuotes = !inQuotes;
          } else if (char === delim && !inQuotes) {
            result.push(current.trim().replace(/^["']|["']$/g, ''));
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim().replace(/^["']|["']$/g, ''));
        return result;
      };

      const headers = splitLine(lines[0], delimiter).map(h => h.replace(/^["']|["']$/g, '').trim().toLowerCase());
      
      // Map indexes based on the Excel headers provided by the user:
      // Student name	Phone number	School name	Graduation Year	Visit Date	Want Study	Positive Reasons	Negative Reasons	Interested Faculty	faculty of Cumputer and Information science	Interested Shift	Info_Source	Comments
      const nameIdx = headers.findIndex(h => h.includes('student name') || h === 'student name' || h.includes('student_name') || h === 'student' || h === 'name');
      const phoneIdx = headers.findIndex(h => h.includes('phone number') || h === 'phone number' || h.includes('phone_number') || h.includes('phone') || h.includes('tel') || h.includes('mobile'));
      const schoolIdx = headers.findIndex(h => h.includes('school name') || h === 'school name' || h.includes('school_name') || h.includes('school') || h.includes('highschool') || h.includes('feed'));
      const gradIdx = headers.findIndex(h => h.includes('graduation year') || h === 'graduation year' || h.includes('graduation y') || h.includes('year') || h.includes('grad'));
      const dateIdx = headers.findIndex(h => h.includes('visit date') || h === 'visit date' || h.includes('visit_date') || h.includes('date') || h.includes('visit'));
      const wantIdx = headers.findIndex(h => h.includes('want study') || h === 'want study' || h.includes('want_study') || h.includes('want to study') || h.includes('wants to study'));
      const posIdx = headers.findIndex(h => h.includes('positive reasons') || h === 'positive reasons' || h.includes('positive rea') || h.includes('reasons_yes') || h.includes('reasons yes'));
      const negIdx = headers.findIndex(h => h.includes('negative reasons') || h === 'negative reasons' || h.includes('negative re') || h.includes('reasons_no') || h.includes('reasons no'));
      const facultyIdx = headers.findIndex(h => h.includes('interested faculty') || h === 'interested faculty' || h.includes('interested f') || (h.includes('faculty') && !h.includes('faculty of')));
      const deptIdx = headers.findIndex(h => h.includes('faculty of cumputer') || h.includes('faculty of computer') || h.includes('interested department') || h.includes('department') || h.includes('dept') || h.includes('course'));
      const shiftIdx = headers.findIndex(h => h.includes('interested shift') || h === 'interested shift' || h.includes('interested sh') || h.includes('shift'));
      const infoIdx = headers.findIndex(h => h.includes('info_source') || h === 'info_source' || h.includes('info source') || h.includes('hear') || h.includes('referral') || h.includes('source'));
      const commentsIdx = headers.findIndex(h => h.includes('comments') || h.includes('comment') || h.includes('notes'));

      if (nameIdx === -1 && phoneIdx === -1) {
        throw new Error('CSV headers must at least contain "Student name" or "Phone number" columns.');
      }

      const records: Array<Omit<StudentEvaluation, 'id' | 'createdAt' | 'isDeleted'>> = [];

      // Academic normalizer helpers to map Excel names to database constants cleanly
      const normalizeFaculty = (fac: string, dept: string): string => {
        const f = fac.trim().toLowerCase();
        const d = dept.trim().toLowerCase();
        
        if (f.includes('comput') || d.includes('information') || d.includes('tech') || f.includes('computer')) {
          return 'Faculty of Computer and Information Science';
        }
        if (f.includes('health') || d.includes('nursing') || d.includes('midwifery') || d.includes('nutrition') || d.includes('public health') || d.includes('lab') || d.includes('medical')) {
          return 'Faculty of Health Science';
        }
        if (f.includes('business') || f.includes('management') || d.includes('business') || d.includes('public admin') || d.includes('admin')) {
          return 'Faculty of Business and Management Sciences';
        }
        if (f.includes('agricult') || d.includes('agricult') || d.includes('farm')) {
          return 'Faculty of Agricultural Sciences';
        }
        return fac.trim() || 'Other Faculty';
      };

      const normalizeDepartment = (dept: string, normalizedFaculty: string): string => {
        const d = dept.trim().toLowerCase();
        
        if (normalizedFaculty === 'Faculty of Computer and Information Science') {
          return 'Department of Information Technology';
        }
        if (normalizedFaculty === 'Faculty of Health Science') {
          if (d.includes('nursing')) return 'Department of Nursing';
          if (d.includes('midwifery')) return 'Department of Midwifery';
          if (d.includes('nutrition')) return 'Department of Nutrition';
          if (d.includes('public health')) return 'Department of Public Health';
          if (d.includes('lab') || d.includes('medical')) return 'Department of Medical Laboratory';
          return 'Department of Nursing';
        }
        if (normalizedFaculty === 'Faculty of Business and Management Sciences') {
          if (d.includes('public admin') || d.includes('public_admin')) return 'Department of Public Administration';
          if (d.includes('business admin') || d.includes('business_admin') || d.includes('management')) return 'Department of Business Administration';
          return 'Department of Business Administration';
        }
        if (normalizedFaculty === 'Faculty of Agricultural Sciences') {
          return 'Department of Agriculture';
        }
        return dept.trim() || 'General Studies';
      };

      const parseGraduationYear = (val: string): number => {
        if (!val) return 2026;
        const match = val.match(/\b\d{4}\b/);
        if (match) {
          return parseInt(match[0]) || 2026;
        }
        const parsed = parseInt(val);
        return isNaN(parsed) ? 2026 : parsed;
      };

      const parseVisitDate = (val: string): string => {
        if (!val) return new Date().toISOString().split('T')[0];
        const cleanDate = val.split(' ')[0].trim();
        const parts = cleanDate.split('/');
        if (parts.length === 3) {
          const p0 = parseInt(parts[0]);
          const p1 = parseInt(parts[1]);
          const p2 = parseInt(parts[2]);
          if (!isNaN(p0) && !isNaN(p1) && !isNaN(p2)) {
            const year = p2 < 100 ? 2000 + p2 : p2;
            const month = p0 < 13 ? p0 : p1;
            const day = p0 < 13 ? p1 : p0;
            const mm = String(month).padStart(2, '0');
            const dd = String(day).padStart(2, '0');
            return `${year}-${mm}-${dd}`;
          }
        }
        return cleanDate;
      };

      for (let i = 1; i < lines.length; i++) {
        const cleanRow = splitLine(lines[i], delimiter);
        if (cleanRow.length === 0 || (cleanRow.length === 1 && cleanRow[0] === '')) continue;

        const name = nameIdx !== -1 && cleanRow[nameIdx] ? cleanRow[nameIdx].trim() : 'Unknown Student';
        const phone = phoneIdx !== -1 && cleanRow[phoneIdx] ? cleanRow[phoneIdx].trim() : '+252 61 0000000';
        const school = schoolIdx !== -1 && cleanRow[schoolIdx] ? cleanRow[schoolIdx].trim() : 'Baidoa High School';
        const year = gradIdx !== -1 && cleanRow[gradIdx] ? parseGraduationYear(cleanRow[gradIdx]) : 2026;
        
        const dateOfVisit = dateIdx !== -1 && cleanRow[dateIdx] ? parseVisitDate(cleanRow[dateIdx]) : new Date().toISOString().split('T')[0];

        const wantRaw = wantIdx !== -1 && cleanRow[wantIdx] ? cleanRow[wantIdx].toLowerCase().trim() : 'yes';
        const wantToStudy = wantRaw === 'yes' || wantRaw === 'true' || wantRaw === '1' || wantRaw === 'confirm' || wantRaw === 'y';

        // Split lists on semicolon, comma, or vertical bars
        const splitMultiValue = (val?: string) => {
          if (!val) return [];
          return val.split(/[;|]+/).map(v => v.trim()).filter(v => v.length > 0);
        };

        const reasonsYes = posIdx !== -1 && cleanRow[posIdx] ? splitMultiValue(cleanRow[posIdx]) : (wantToStudy ? ['Good quality'] : []);
        const reasonsNo = negIdx !== -1 && cleanRow[negIdx] ? splitMultiValue(cleanRow[negIdx]) : (!wantToStudy ? ['Prefer another university'] : []);

        const rawFaculty = facultyIdx !== -1 && cleanRow[facultyIdx] ? cleanRow[facultyIdx] : 'Faculty of Computer and Information Science';
        const rawDepartment = deptIdx !== -1 && cleanRow[deptIdx] ? cleanRow[deptIdx] : 'Department of Information Technology';

        const faculty = normalizeFaculty(rawFaculty, rawDepartment);
        const department = normalizeDepartment(rawDepartment, faculty);

        const shiftRaw = shiftIdx !== -1 && cleanRow[shiftIdx] ? cleanRow[shiftIdx] : 'Full Time';
        const studyShift: StudyShift = (shiftRaw.toLowerCase().includes('part') || shiftRaw.toLowerCase().includes('evening') || shiftRaw.toLowerCase().includes('part time')) 
          ? 'Part Time' 
          : 'Full Time';

        const hearAboutZUST = infoIdx !== -1 && cleanRow[infoIdx] ? splitMultiValue(cleanRow[infoIdx]) : ['Advertisement'];
        const comments = commentsIdx !== -1 && cleanRow[commentsIdx] ? cleanRow[commentsIdx].trim() : 'Imported via custom Excel spreadsheet.';

        records.push({
          studentName: name,
          phoneNumber: phone,
          schoolName: school,
          graduationYear: year,
          dateOfVisit,
          wantToStudy,
          reasonsYes,
          reasonsNo,
          interestedFaculty: faculty,
          interestedDepartment: department,
          studyShift,
          hearAboutZUST,
          comments,
          createdBy: currentActorId
        });
      }

      if (records.length === 0) {
        throw new Error('No valid records could be parsed from the CSV text.');
      }

      setParsedRecords(records);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to parse file. Please check formatting guidelines.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (!file.name.endsWith('.csv')) {
        setErrorMsg('Only CSV file formats (.csv) are currently supported.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        parseCSVString(text);
      };
      reader.readAsText(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        parseCSVString(text);
      };
      reader.readAsText(file);
    }
  };

  const handlePasteSubmit = () => {
    if (!pasteData.trim()) {
      setErrorMsg('Please paste comma-separated CSV text inside the input field.');
      return;
    }
    parseCSVString(pasteData);
  };

  const handleConfirmImport = async () => {
    if (parsedRecords.length === 0) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/evaluations/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentActorId
        },
        body: JSON.stringify({ records: parsedRecords })
      });

      if (!response.ok) {
        throw new Error('Failed to import records on the server.');
      }

      const data = await response.json();
      setSuccessMsg(`Import successful! ${data.count} prospective student evaluation profiles have been injected into the tracking system.`);
      setParsedRecords([]);
      setPasteData('');
      
      setTimeout(() => {
        setSuccessMsg(null);
        onImportSuccess();
      }, 3500);
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during submission.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSample = () => {
    const csvContent = "Student name,Phone number,School name,Graduation Y,Visit Date,Want Study,Positive Rea,Negative Re,Interested F,faculty of Cu,Interested Sh,Info_Source,Comments\n" +
      "Anas Mohamed Nur,+252 61 5123456,Baidoa Model High School,2025,2026-07-15,yes,Good quality;Available programs;Good environment,,Faculty of Computer and Information Science,Department of Information Technology,Full Time,Social media;Friends/relatives,Highly interested in joining the IT faculty.\n" +
      "Sumaya Hassan Adan,+252 61 5778899,Horseed Secondary School,2026,2026-07-16,yes,Good quality;Affordable fees,,Faculty of Health Science,Department of Nursing,Part Time,School visit,ZUST Nursing has high training standards.\n" +
      "Zakaria Abdullahi,+252 61 5883344,Dr. Ayub High School,2025,2026-07-17,no,,Prefer another university,Other Faculty,Engineering,Full Time,Advertisement,Interested if engineering department is added.\n";

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zust_student_evaluations_custom_headers.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Introduction */}
      <div className="border-b border-slate-200/50 pb-4">
        <h2 className="text-xl font-display font-bold text-zust-dark flex items-center gap-2">
          <UploadCloud className="w-6 h-6 text-zust-blue" />
          Bulk Data Importation Panel
        </h2>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Import prospective student rosters from CSV or spreadsheet exports. Follow formatting guidelines below.
        </p>
      </div>

      {successMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-2xl p-4 flex items-start gap-3 shadow-sm"
        >
          <div className="bg-emerald-500 rounded-full p-1 text-white shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-emerald-900">Batch Import Complete</h4>
            <p className="text-sm mt-0.5">{successMsg}</p>
          </div>
        </motion.div>
      )}

      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-rose-50 border border-rose-300 text-rose-800 rounded-2xl p-4 flex items-start gap-3 shadow-sm"
        >
          <div className="bg-rose-500 rounded-full p-1 text-white shrink-0">
            <X className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-rose-900">Import Validation Error</h4>
            <p className="text-sm mt-0.5">{errorMsg}</p>
          </div>
        </motion.div>
      )}

      {parsedRecords.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* File Upload Zone */}
          <div className="lg:col-span-7 space-y-4">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-3xl p-8 text-center transition-all ${
                dragActive
                  ? 'border-zust-blue bg-zust-blue/5'
                  : 'border-slate-200 hover:border-zust-blue/45 bg-white/50 backdrop-blur-sm'
              }`}
            >
              <UploadCloud className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h4 className="font-display font-bold text-gray-800 text-sm">Drag and Drop CSV File</h4>
              <p className="text-xs text-gray-400 mt-1 mb-4">or click below to browse computer files</p>
              
              <label className="bg-zust-blue hover:bg-zust-dark text-white rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer shadow-sm transition-all inline-block">
                Choose CSV File
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileInput}
                />
              </label>
            </div>

            {/* Paste Area Fallback */}
            <div className="glass-panel rounded-2xl p-5 border border-white/50 shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-gray-400" /> Alternative: Paste Raw CSV Text
              </h4>
              <textarea
                rows={5}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                placeholder="Student Name,Phone,School Name,Graduation Year,Wants to Study,Interested Faculty,Interested Department,Shift&#10;Anas Mohamed Nur,+252 61 5123456,Baidoa Model High School,2025,yes,Faculty of Computer and Information Science,Department of Information Technology,Full Time"
                value={pasteData}
                onChange={e => setPasteData(e.target.value)}
              />
              <div className="flex justify-end">
                <button
                  onClick={handlePasteSubmit}
                  className="bg-slate-800 hover:bg-black text-white text-xs font-semibold rounded-xl px-4 py-2 transition-all cursor-pointer"
                >
                  Parse Pasted Raw Text
                </button>
              </div>
            </div>
          </div>

          {/* Guidelines Sidebar */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-5 border border-white/50 shadow-sm space-y-4">
            <h4 className="font-display font-bold text-sm text-zust-dark flex items-center gap-1.5 border-b border-slate-200/50 pb-2">
              <HelpCircle className="w-4.5 h-4.5 text-zust-blue" />
              Excel / CSV Column Headers Mapping
            </h4>
            <p className="text-xs text-gray-500 leading-relaxed font-medium">
              The system is configured to support your custom Excel headers. Below is how your columns are mapped:
            </p>
            <div className="overflow-hidden border border-slate-100 dark:border-slate-800 rounded-lg max-h-[220px] overflow-y-auto">
              <table className="w-full text-[11px] text-left border-collapse bg-white dark:bg-slate-900">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 border-b border-slate-100 dark:border-slate-800 sticky top-0">
                    <th className="px-2 py-1.5 font-bold">Your Column Header</th>
                    <th className="px-2 py-1.5 font-bold">Mapped Data Field</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-slate-300">
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Student name</code></td>
                    <td className="px-2 py-1.5">Full Student Name</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Phone number</code></td>
                    <td className="px-2 py-1.5">Contact Details (+252...)</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">School name</code></td>
                    <td className="px-2 py-1.5">Feeder High School</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Graduation Y</code></td>
                    <td className="px-2 py-1.5">Graduation Year (numeric)</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Visit Date</code></td>
                    <td className="px-2 py-1.5">Date of Campus Visit</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Want Study</code></td>
                    <td className="px-2 py-1.5">Interested? (yes / no)</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Positive Rea</code></td>
                    <td className="px-2 py-1.5">Reasons Yes (split by ;)</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Negative Re</code></td>
                    <td className="px-2 py-1.5">Reasons No (split by ;)</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Interested F</code></td>
                    <td className="px-2 py-1.5">Interested Faculty</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">faculty of Cu</code></td>
                    <td className="px-2 py-1.5">Department Name</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Interested Sh</code></td>
                    <td className="px-2 py-1.5">Shift (Full Time / Part Time)</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Info_Source</code></td>
                    <td className="px-2 py-1.5">Information Source</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5"><code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[9px] font-bold text-zust-blue">Comments</code></td>
                    <td className="px-2 py-1.5">Custom Notes / Comments</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              onClick={handleDownloadSample}
              className="w-full bg-white hover:bg-slate-50 border border-slate-200 text-gray-700 text-xs font-semibold rounded-xl py-2.5 flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-gray-500" />
              Download Excel-Ready Template
            </button>
          </div>

        </div>
      ) : (
        /* Preview of parsed rows */
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-2xl p-5 border border-white/50 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
            <div>
              <h3 className="font-display font-bold text-sm text-zust-dark">
                Preview Parsed Candidates ({parsedRecords.length} records parsed)
              </h3>
              <p className="text-[10px] text-gray-500 font-medium">Verify data properties below before committing import to the active ledger.</p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setParsedRecords([])}
                className="bg-white hover:bg-slate-50 text-gray-500 border border-slate-200 text-xs font-semibold rounded-xl px-3.5 py-2 transition-all cursor-pointer"
              >
                Clear Preview
              </button>
              <button
                onClick={handleConfirmImport}
                disabled={loading}
                className="bg-zust-blue hover:bg-zust-dark text-white text-xs font-semibold rounded-xl px-4 py-2 flex items-center gap-1 shadow-md transition-all cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {loading ? 'Processing Import...' : 'Confirm Bulk Import'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-xl max-h-[350px]">
            <table className="w-full text-left border-collapse text-xs bg-white dark:bg-slate-900">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 text-gray-400 dark:text-gray-500 font-semibold sticky top-0">
                  <th className="p-3">Student Name</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">High School</th>
                  <th className="p-3">Target Department</th>
                  <th className="p-3 text-center">Interest</th>
                  <th className="p-3">Shift</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-slate-350">
                {parsedRecords.map((rec, index) => (
                  <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="p-3 font-semibold text-gray-900 dark:text-white">{rec.studentName}</td>
                    <td className="p-3 font-mono text-gray-500 dark:text-gray-400">{rec.phoneNumber}</td>
                    <td className="p-3 text-gray-700 dark:text-slate-300">{rec.schoolName} ({rec.graduationYear})</td>
                    <td className="p-3 text-gray-700 dark:text-slate-300">{rec.interestedDepartment}</td>
                    <td className="p-3 text-center">
                      {rec.wantToStudy ? (
                        <span className="text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full text-[10px] font-bold">Yes</span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2 py-0.5 rounded-full text-[10px] font-bold">No</span>
                      )}
                    </td>
                    <td className="p-3 text-gray-700 dark:text-slate-300">{rec.studyShift}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

    </div>
  );
}
