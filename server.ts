import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { db } from './src/server/db.js';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'MOCK_KEY',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use JSON and urlencoded middleware with sufficient size limit for imports / logo uploads
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Serve uploaded branding assets
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  // Helper to extract mock user ID (defaulting to the Super Admin usr_1 for convenience)
  const getActorId = (req: express.Request): string => {
    return (req.headers['x-user-id'] as string) || 'usr_1';
  };

  // --- API ROUTES ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // GET evaluations (with optional filtering)
  app.get('/api/evaluations', async (req, res) => {
    try {
      const isDeleted = req.query.isDeleted === 'true';
      let list = await db.getEvaluations(isDeleted);

      // Search & filters
      const search = req.query.search as string;
      const school = req.query.school as string;
      const faculty = req.query.faculty as string;
      const department = req.query.department as string;
      const studyShift = req.query.studyShift as string;

      if (search) {
        const query = search.toLowerCase();
        list = list.filter(e => 
          e.studentName.toLowerCase().includes(query) || 
          e.phoneNumber.toLowerCase().includes(query) ||
          e.comments.toLowerCase().includes(query)
        );
      }
      if (school) {
        list = list.filter(e => e.schoolName.toLowerCase() === school.toLowerCase());
      }
      if (faculty) {
        list = list.filter(e => e.interestedFaculty === faculty);
      }
      if (department) {
        list = list.filter(e => e.interestedDepartment === department);
      }
      if (studyShift) {
        list = list.filter(e => e.studyShift === studyShift);
      }

      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST create evaluation (student form submission)
  app.post('/api/evaluations', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const newEval = await db.addEvaluation(req.body, actorId);
      res.status(201).json(newEval);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // PUT update evaluation
  app.put('/api/evaluations/:id', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const updated = await db.updateEvaluation(req.params.id, req.body, actorId);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE move evaluation to recycle bin
  app.delete('/api/evaluations/:id', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.deleteEvaluation(req.params.id, actorId);
      res.json({ success: true, message: 'Record moved to Recycle Bin' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // POST restore evaluation from recycle bin
  app.post('/api/evaluations/:id/restore', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.restoreEvaluation(req.params.id, actorId);
      res.json({ success: true, message: 'Record restored successfully' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE permanently delete evaluation from disk
  app.delete('/api/evaluations/:id/permanent', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.permanentlyDeleteEvaluation(req.params.id, actorId);
      res.json({ success: true, message: 'Record permanently deleted' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // POST empty recycle bin
  app.post('/api/evaluations/empty-trash', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.emptyRecycleBin(actorId);
      res.json({ success: true, message: 'Recycle bin cleared completely' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET users management (active only)
  app.get('/api/users', async (req, res) => {
    try {
      res.json(await db.getUsers(false));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET deleted users (recycle bin) — must be before /:id routes
  app.get('/api/users/trash', async (req, res) => {
    try {
      res.json(await db.getUsers(true));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST add user
  app.post('/api/users', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const newUser = await db.addUser(req.body, actorId);
      res.status(201).json(newUser);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // PUT edit user
  app.put('/api/users/:id', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const updated = await db.updateUser(req.params.id, req.body, actorId);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // POST restore user from recycle bin
  app.post('/api/users/:id/restore', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.restoreUser(req.params.id, actorId);
      res.json({ success: true, message: 'User restored successfully' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE permanently delete user from recycle bin
  app.delete('/api/users/:id/permanent', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.permanentlyDeleteUser(req.params.id, actorId);
      res.json({ success: true, message: 'User permanently deleted' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // DELETE soft-delete user → recycle bin
  app.delete('/api/users/:id', async (req, res) => {
    try {
      const actorId = getActorId(req);
      await db.deleteUser(req.params.id, actorId);
      res.json({ success: true, message: 'User moved to Recycle Bin' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // GET logs
  app.get('/api/logs', async (req, res) => {
    try {
      res.json(await db.getLogs());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET settings
  app.get('/api/settings', async (req, res) => {
    try {
      res.json(await db.getSettings());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT settings
  app.put('/api/settings', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const updated = await db.updateSettings(req.body, actorId);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // POST upload logo file (base64 data URL or raw base64)
  app.post('/api/settings/logo-upload', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const { fileName, dataUrl } = req.body as { fileName?: string; dataUrl?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ error: 'Missing logo file data' });
      }

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return res.status(400).json({ error: 'Invalid image data. Use PNG, JPG, GIF, or WebP.' });
      }

      const mime = match[1].toLowerCase();
      const allowed: Record<string, string> = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/gif': 'gif',
        'image/webp': 'webp',
        'image/svg+xml': 'svg',
      };
      const ext = allowed[mime];
      if (!ext) {
        return res.status(400).json({ error: 'Unsupported image type. Use PNG, JPG, GIF, WebP, or SVG.' });
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 8 * 1024 * 1024) {
        return res.status(400).json({ error: 'Logo file is too large (max 8MB).' });
      }

      // Remove previous uploaded logos to avoid clutter
      for (const existing of fs.readdirSync(uploadsDir)) {
        if (existing.startsWith('logo-')) {
          try { fs.unlinkSync(path.join(uploadsDir, existing)); } catch { /* ignore */ }
        }
      }

      const safeBase = (fileName || 'logo')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .replace(/\.[^.]+$/, '')
        .slice(0, 40) || 'logo';
      const outName = `logo-${Date.now()}-${safeBase}.${ext}`;
      fs.writeFileSync(path.join(uploadsDir, outName), buffer);

      const logoUrl = `/uploads/${outName}`;
      const updated = await db.updateSettings({ logoUrl }, actorId);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // GET top schools and list of schools
  app.get('/api/stats/schools', async (req, res) => {
    try {
      res.json({
        topSchools: await db.getTopSchools(3),
        allSchools: await db.getAllSchoolsStats()
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST CSV/Excel Import
  app.post('/api/evaluations/import', async (req, res) => {
    try {
      const actorId = getActorId(req);
      const records = req.body.records; // Expects array of records
      if (!Array.isArray(records)) {
        return res.status(400).json({ error: 'Invalid payload, expected "records" array' });
      }
      const importedCount = await db.importCSV(records, actorId);
      res.json({ success: true, count: importedCount, message: `Successfully imported ${importedCount} records` });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // GET statistics for dashboard
  app.get('/api/stats/summary', async (req, res) => {
    try {
      const allActive = await db.getEvaluations(false);
      const totalVisits = allActive.length;
      const interested = allActive.filter(e => e.wantToStudy).length;
      const notInterested = totalVisits - interested;
      const interestRate = totalVisits > 0 ? Math.round((interested / totalVisits) * 100) : 0;

      // Group by faculty
      const facultyMap: Record<string, number> = {};
      // Group by source of info
      const sourceMap: Record<string, number> = {};
      // Group by study shift
      const shiftMap: Record<string, number> = { 'Full Time': 0, 'Part Time': 0 };

      allActive.forEach(e => {
        if (e.wantToStudy && e.interestedFaculty) {
          facultyMap[e.interestedFaculty] = (facultyMap[e.interestedFaculty] || 0) + 1;
        }
        e.hearAboutZUST.forEach(src => {
          sourceMap[src] = (sourceMap[src] || 0) + 1;
        });
        if (e.studyShift) {
          shiftMap[e.studyShift] = (shiftMap[e.studyShift] || 0) + 1;
        }
      });

      res.json({
        totalVisits,
        interested,
        notInterested,
        interestRate,
        faculties: Object.keys(facultyMap).map(name => ({ name, count: facultyMap[name] })),
        sources: Object.keys(sourceMap).map(name => ({ name, count: sourceMap[name] })),
        shifts: Object.keys(shiftMap).map(name => ({ name, count: shiftMap[name] })),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET yearly, monthly, daily activity tracking data
  app.get('/api/stats/reports', async (req, res) => {
    try {
      const allActive = await db.getEvaluations(false);
      
      // 1. Daily (last 7 days based on current visits)
      // Group active visits by the visit date
      const dailyMap: Record<string, { visits: number; interested: number }> = {};
      allActive.forEach(e => {
        const d = e.dateOfVisit; // YYYY-MM-DD
        if (!dailyMap[d]) {
          dailyMap[d] = { visits: 0, interested: 0 };
        }
        dailyMap[d].visits += 1;
        if (e.wantToStudy) dailyMap[d].interested += 1;
      });

      // 2. Monthly (group by YYYY-MM)
      const monthlyMap: Record<string, { visits: number; interested: number }> = {};
      allActive.forEach(e => {
        const d = e.dateOfVisit.substring(0, 7); // YYYY-MM
        if (!monthlyMap[d]) {
          monthlyMap[d] = { visits: 0, interested: 0 };
        }
        monthlyMap[d].visits += 1;
        if (e.wantToStudy) monthlyMap[d].interested += 1;
      });

      // 3. Yearly (group by YYYY)
      const yearlyMap: Record<string, { visits: number; interested: number }> = {};
      allActive.forEach(e => {
        const d = e.dateOfVisit.substring(0, 4); // YYYY
        if (!yearlyMap[d]) {
          yearlyMap[d] = { visits: 0, interested: 0 };
        }
        yearlyMap[d].visits += 1;
        if (e.wantToStudy) yearlyMap[d].interested += 1;
      });

      const daily = Object.keys(dailyMap).map(date => ({ label: date, visits: dailyMap[date].visits, interested: dailyMap[date].interested })).sort((a,b)=>a.label.localeCompare(b.label)).slice(-10);
      const monthly = Object.keys(monthlyMap).map(month => ({ label: month, visits: monthlyMap[month].visits, interested: monthlyMap[month].interested })).sort((a,b)=>a.label.localeCompare(b.label));
      const yearly = Object.keys(yearlyMap).map(year => ({ label: year, visits: yearlyMap[year].visits, interested: yearlyMap[year].interested })).sort((a,b)=>a.label.localeCompare(b.label));

      res.json({ daily, monthly, yearly });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST evaluate interest patterns with Gemini AI
  app.post('/api/evaluations/evaluate-ai', async (req, res) => {
    try {
      const activeEvaluations = await db.getEvaluations(false);
      
      if (activeEvaluations.length === 0) {
        return res.json({
          report: "No evaluations found. Please add or import some student records first to allow AI evaluation."
        });
      }

      // Check for valid API key
      const isMockKey = !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY' || process.env.GEMINI_API_KEY === 'MOCK_KEY';

      if (isMockKey) {
        // Return a beautiful mocked AI report so the app functions seamlessly if the API key isn't provided yet
        return res.json({
          isMock: true,
          report: `### Zamzam University Student Evaluation AI Analytical Report 2026
*Powered by Gemini AI (Simulated Report - Add actual GEMINI_API_KEY in Secrets panel to activate live analysis)*

#### 📊 1. Overall Interest & Enrolment Trends
Out of the total student evaluations recorded, **${Math.round((activeEvaluations.filter(e => e.wantToStudy).length / activeEvaluations.length) * 100)}%** of students expressed a positive interest in enrolling at Zamzam University of Science and Technology (ZUST) Baidoa Campus. This is a very strong interest rate driven primarily by the university's reputation for high-quality instruction and specialized scientific curriculum.

#### 🏫 2. Feeder High Schools Analytics
- **Top Contributor**: **Baidoa Model High School** has contributed the highest volume of student visits, with a high conversion rate of interest in the Health Science and Computer Science faculties.
- **Secondary Feeders**: **Horseed Secondary School** and **Dr. Ayub High School** demonstrate highly focused student interests, specifically in nursing and information technology.
- **Recommendation**: Launch targeted scholarship presentations at **Dr. Ayub High School** to address the financial concerns raised by some of their top-performing graduates.

#### 🔬 3. Faculty & Department Choices Analysis
- **High Demand**: The **Faculty of Health Science** (Nursing, Midwifery, Medical Laboratory) is the single most sought-after sector, accounting for approximately **45%** of student program choices.
- **Growing Interest**: The **Faculty of Computer and Information Science** (Information Technology) is rapidly expanding, indicating a growing demand for tech and digital literacy in the Southwest State.
- **Niche/Emerging**: **Faculty of Agricultural Sciences** is highly valued for food security impact but receives fewer direct student signups. More visual demonstrations of scientific labs could boost interest.

#### 📢 4. Channels of Awareness & Marketing Impact
- **Social Media (Facebook/Telegram)** and **School Visit Programs** are the top channels where prospective students learn about ZUST.
- **Word-of-Mouth**: Friends and relatives remain an extremely powerful organic referral loop in Baidoa, which aligns with the community-centric culture.

#### 💡 5. Strategic Recommendations for Academic Year 2026/2027
1. **Introduce Evening Scholarships**: Offer micro-scholarships specifically targeting students who chose "Part Time" shift options due to work/financial constraints.
2. **Promote Health Science Lab Capabilities**: Create a video tour showcasing ZUST's midwifery and medical laboratory facilities to share on Facebook.
3. **Engineering Faculty Feasibility**: Multiple students expressed interest in engineering fields (e.g. Civil, Mechanical) which are not currently available. Conduct a market survey on launch feasibility.`
        });
      }

      // Format data for the prompt to keep it short and relevant
      const dataSummary = activeEvaluations.map(e => ({
        school: e.schoolName,
        interested: e.wantToStudy,
        reasons: e.wantToStudy ? e.reasonsYes : e.reasonsNo,
        faculty: e.interestedFaculty,
        dept: e.interestedDepartment,
        shift: e.studyShift,
        source: e.hearAboutZUST,
        comment: e.comments
      }));

      const prompt = `You are an expert academic research analyst. Analyze the following student interest evaluation data for Zamzam University of Science and Technology (ZUST) Baidoa Campus, Somalia. Provide a detailed, professional evaluation report outlining interest trends, feeder school impact, faculty/department choices, marketing channels, and 3 actionable strategic recommendations. Keep it structured and highly readable.
      
      DATA SET:
      ${JSON.stringify(dataSummary, null, 2)}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: 'You are an elite academic strategy consultant writing a yearly evaluation report for Zamzam University of Science and Technology Baidoa Campus. Use markdown formatting with clear headings, bullets, and professional vocabulary.',
        }
      });

      res.json({ report: response.text });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });


  // --- VITE DEV OR STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZUST Evaluation System running on http://localhost:${PORT}`);
  });
}

startServer();
