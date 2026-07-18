import 'dotenv/config';
import { Pool } from 'pg';
import { StudentEvaluation, User, ActivityLog, SchoolStats, SystemSettings } from '../types.js';

// --- DATABASE CONNECTION ---
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Required for Supabase pooler
});

// Test connection on startup
pool.connect()
  .then(client => {
    console.log('✅ Connected to Supabase PostgreSQL database');
    client.release();
  })
  .catch(err => {
    console.error('❌ Failed to connect to Supabase database:', err.message);
  });

// --- HELPER: row mapper functions ---
function rowToUser(row: any): User {
  const rawRole = row.role === 'Super Admin' ? 'Admin' : row.role;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: rawRole,
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    password: row.password,
    isDeleted: row.is_deleted === true || row.is_deleted === 't' || row.is_deleted === 1,
    deletedAt: row.deleted_at ? (row.deleted_at instanceof Date ? row.deleted_at.toISOString() : row.deleted_at) : undefined,
  };
}

function rowToEvaluation(row: any): StudentEvaluation {
  return {
    id: row.id,
    studentName: row.student_name,
    phoneNumber: row.phone_number,
    schoolName: row.school_name,
    graduationYear: row.graduation_year,
    dateOfVisit: typeof row.date_of_visit === 'string'
      ? row.date_of_visit.substring(0, 10)
      : new Date(row.date_of_visit).toISOString().substring(0, 10),
    wantToStudy: row.want_to_study,
    reasonsYes: row.reasons_yes || [],
    reasonsYesOther: row.reasons_yes_other || '',
    reasonsNo: row.reasons_no || [],
    reasonsNoOther: row.reasons_no_other || '',
    interestedFaculty: row.interested_faculty || '',
    interestedDepartment: row.interested_department || '',
    studyShift: row.study_shift,
    hearAboutZUST: row.hear_about_zust || [],
    hearAboutZUSTOther: row.hear_about_zust_other || '',
    comments: row.comments || '',
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    createdBy: row.created_by,
    isDeleted: row.is_deleted,
    deletedAt: row.deleted_at ? (row.deleted_at instanceof Date ? row.deleted_at.toISOString() : row.deleted_at) : undefined,
  };
}

function rowToLog(row: any): ActivityLog {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    userRole: row.user_role,
    action: row.action,
    details: row.details,
    timestamp: row.timestamp instanceof Date ? row.timestamp.toISOString() : row.timestamp,
  };
}

// --- DATABASE CLASS (now async) ---
export class LocalDatabase {

  // --- INIT / MIGRATE TABLES ---
  async init(): Promise<void> {
    const client = await pool.connect();
    try {
      // Create tables if they don't exist
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'Data Entry',
          status TEXT NOT NULL DEFAULT 'Active',
          password TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS evaluations (
          id TEXT PRIMARY KEY,
          student_name TEXT NOT NULL,
          phone_number TEXT NOT NULL,
          school_name TEXT NOT NULL,
          graduation_year INTEGER,
          date_of_visit DATE NOT NULL,
          want_to_study BOOLEAN NOT NULL DEFAULT false,
          reasons_yes TEXT[],
          reasons_yes_other TEXT,
          reasons_no TEXT[],
          reasons_no_other TEXT,
          interested_faculty TEXT,
          interested_department TEXT,
          study_shift TEXT,
          hear_about_zust TEXT[],
          hear_about_zust_other TEXT,
          comments TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          created_by TEXT NOT NULL DEFAULT 'system',
          is_deleted BOOLEAN NOT NULL DEFAULT false,
          deleted_at TIMESTAMPTZ
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS activity_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          user_name TEXT NOT NULL,
          user_role TEXT NOT NULL,
          action TEXT NOT NULL,
          details TEXT,
          timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      // Create settings table with original columns only (existing DBs already have this shape)
      await client.query(`
        CREATE TABLE IF NOT EXISTS system_settings (
          id INTEGER PRIMARY KEY DEFAULT 1,
          logo_url TEXT DEFAULT '',
          yearly_targets JSONB DEFAULT '{}'
        );
      `);

      // Soft-delete + branding columns for existing / new databases (MUST run before any INSERT using them)
      await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT false`);
      await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
      await client.query(`ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS portal_display_name TEXT DEFAULT 'adminHMD'`);

      // Seed default settings row only after columns exist
      await client.query(`
        INSERT INTO system_settings (id, logo_url, portal_display_name, yearly_targets)
        VALUES (1, '', 'adminHMD', '{}')
        ON CONFLICT (id) DO NOTHING;
      `);

      await client.query(`
        UPDATE system_settings
        SET portal_display_name = 'adminHMD'
        WHERE id = 1 AND (portal_display_name IS NULL OR portal_display_name = '');
      `);

      // Migrate legacy Super Admin → Admin
      await client.query(`UPDATE users SET role = 'Admin' WHERE role = 'Super Admin'`);

      // Seed default users if the users table is empty
      const { rows: userRows } = await client.query('SELECT COUNT(*) FROM users');
      if (parseInt(userRows[0].count, 10) === 0) {
        await client.query(`
          INSERT INTO users (id, email, name, role, status, password, created_at) VALUES
            ('usr_1', 'admin@zust.edu.so', 'Dr. Ayoub Adam', 'Admin', 'Active', 'admin123', '2025-01-10T08:00:00Z'),
            ('usr_2', 'fatima.mohamed@zust.edu.so', 'Fatima Mohamed', 'Admin', 'Active', 'fatima123', '2025-02-15T09:30:00Z'),
            ('usr_3', 'abdi.ali@zust.edu.so', 'Abdi Ali Yusuf', 'Data Entry', 'Active', 'abdi123', '2025-05-20T11:15:00Z')
          ON CONFLICT (id) DO NOTHING;
        `);
        console.log('✅ Default users seeded into Supabase');
      }

      console.log('✅ Database tables ready');
    } catch (err: any) {
      console.error('❌ Error initializing database tables:', err.message);
    } finally {
      client.release();
    }
  }

  // --- USERS MANAGEMENT ---
  async ensureUserSoftDeleteColumns(): Promise<void> {
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT false`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
  }

  async getUsers(includeDeleted = false): Promise<User[]> {
    await this.ensureUserSoftDeleteColumns();
    const { rows } = await pool.query(
      `SELECT * FROM users
       WHERE COALESCE(is_deleted, false) = $1
       ORDER BY COALESCE(deleted_at, created_at) DESC`,
      [includeDeleted]
    );
    return rows.map(rowToUser);
  }

  /** Lookup any user (active or trashed) — used by activity logger */
  async getUserById(id: string): Promise<User | null> {
    await this.ensureUserSoftDeleteColumns();
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async addUser(user: Omit<User, 'id' | 'createdAt' | 'isDeleted' | 'deletedAt'>, actorId: string): Promise<User> {
    await this.ensureUserSoftDeleteColumns();
    const newUser: User = {
      ...user,
      id: `usr_${Date.now()}`,
      createdAt: new Date().toISOString(),
      isDeleted: false,
    };
    await pool.query(
      `INSERT INTO users (id, email, name, role, status, password, created_at, is_deleted, deleted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, false, NULL)`,
      [newUser.id, newUser.email, newUser.name, newUser.role, newUser.status, newUser.password || null, newUser.createdAt]
    );
    await this.log(actorId, 'User Created', `Created user ${user.name} (${user.email}) as role ${user.role}.`);
    return newUser;
  }

  async updateUser(id: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>, actorId: string): Promise<User> {
    const original = await this.getUserById(id);
    if (!original || original.isDeleted) throw new Error('User not found');

    const updated = { ...original, ...updates };
    await pool.query(
      `UPDATE users SET email=$1, name=$2, role=$3, status=$4, password=$5
       WHERE id=$6 AND COALESCE(is_deleted, false)=false`,
      [updated.email, updated.name, updated.role, updated.status, updated.password || null, id]
    );
    await this.log(actorId, 'User Updated', `Updated user ${original.name} characteristics: ${Object.keys(updates).join(', ')}.`);
    return updated;
  }

  /** Soft-delete: move user into Recycle Bin */
  async deleteUser(id: string, actorId: string): Promise<void> {
    await this.ensureUserSoftDeleteColumns();
    const user = await this.getUserById(id);
    if (!user || user.isDeleted) throw new Error('User not found');
    const deletedAt = new Date().toISOString();
    const result = await pool.query(
      `UPDATE users SET is_deleted=true, deleted_at=$1
       WHERE id=$2 AND COALESCE(is_deleted, false)=false
       RETURNING id, name, email`,
      [deletedAt, id]
    );
    if (result.rowCount === 0) throw new Error('User not found or already in Recycle Bin');
    await this.log(actorId, 'User Trashed', `Moved user ${user.name} (${user.email}) to Recycle Bin.`);
  }

  async restoreUser(id: string, actorId: string): Promise<void> {
    await this.ensureUserSoftDeleteColumns();
    const result = await pool.query(
      `UPDATE users SET is_deleted=false, deleted_at=NULL
       WHERE id=$1 AND COALESCE(is_deleted, false)=true
       RETURNING name, email`,
      [id]
    );
    if (result.rowCount === 0) throw new Error('User not found in Recycle Bin');
    const { name, email } = result.rows[0];
    await this.log(actorId, 'User Restored', `Restored user ${name} (${email}) from Recycle Bin.`);
  }

  async permanentlyDeleteUser(id: string, actorId: string): Promise<void> {
    await this.ensureUserSoftDeleteColumns();
    const result = await pool.query(
      `DELETE FROM users
       WHERE id=$1 AND COALESCE(is_deleted, false)=true
       RETURNING name, email`,
      [id]
    );
    if (result.rowCount === 0) throw new Error('User not found in Recycle Bin');
    const { name, email } = result.rows[0];
    await this.log(actorId, 'User Permanently Deleted', `Permanently deleted user ${name} (${email}) from disk.`);
  }

  // --- ACTIVITY LOGGER ---
  async log(userId: string, action: string, details: string): Promise<void> {
    const user = (await this.getUserById(userId)) || { name: 'System', role: 'Admin' as const };
    const newLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      userId,
      userName: user.name,
      userRole: user.role,
      action,
      details,
      timestamp: new Date().toISOString(),
    };

    await pool.query(
      `INSERT INTO activity_logs (id, user_id, user_name, user_role, action, details, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [newLog.id, newLog.userId, newLog.userName, newLog.userRole, newLog.action, newLog.details, newLog.timestamp]
    );

    // Keep only 200 most recent logs
    await pool.query(`
      DELETE FROM activity_logs WHERE id NOT IN (
        SELECT id FROM activity_logs ORDER BY timestamp DESC LIMIT 200
      )
    `);
  }

  async getLogs(): Promise<ActivityLog[]> {
    const { rows } = await pool.query('SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 200');
    return rows.map(rowToLog);
  }

  // --- EVALUATIONS CRUD & TRASH ---
  async getEvaluations(includeDeleted = false): Promise<StudentEvaluation[]> {
    const { rows } = await pool.query(
      'SELECT * FROM evaluations WHERE is_deleted = $1 ORDER BY created_at DESC',
      [includeDeleted]
    );
    return rows.map(rowToEvaluation);
  }

  async addEvaluation(
    evaluation: Omit<StudentEvaluation, 'id' | 'createdAt' | 'isDeleted'>,
    actorId: string
  ): Promise<StudentEvaluation> {
    const newEval: StudentEvaluation = {
      ...evaluation,
      id: `eval_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
      isDeleted: false,
    };

    await pool.query(
      `INSERT INTO evaluations (
        id, student_name, phone_number, school_name, graduation_year, date_of_visit,
        want_to_study, reasons_yes, reasons_yes_other, reasons_no, reasons_no_other,
        interested_faculty, interested_department, study_shift,
        hear_about_zust, hear_about_zust_other, comments,
        created_at, created_by, is_deleted, deleted_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
      [
        newEval.id, newEval.studentName, newEval.phoneNumber, newEval.schoolName,
        newEval.graduationYear, newEval.dateOfVisit, newEval.wantToStudy,
        newEval.reasonsYes || [], newEval.reasonsYesOther || null,
        newEval.reasonsNo || [], newEval.reasonsNoOther || null,
        newEval.interestedFaculty, newEval.interestedDepartment, newEval.studyShift,
        newEval.hearAboutZUST || [], newEval.hearAboutZUSTOther || null,
        newEval.comments, newEval.createdAt, newEval.createdBy, false, null
      ]
    );

    await this.log(actorId, 'Evaluation Created', `Entered student interest form for: ${newEval.studentName} from school ${newEval.schoolName}.`);
    return newEval;
  }

  async updateEvaluation(id: string, updates: Partial<StudentEvaluation>, actorId: string): Promise<StudentEvaluation> {
    const evals = await this.getEvaluations(false);
    const original = evals.find(e => e.id === id);
    if (!original) throw new Error('Record not found');

    const updated = { ...original, ...updates } as StudentEvaluation;
    await pool.query(
      `UPDATE evaluations SET
        student_name=$1, phone_number=$2, school_name=$3, graduation_year=$4, date_of_visit=$5,
        want_to_study=$6, reasons_yes=$7, reasons_yes_other=$8, reasons_no=$9, reasons_no_other=$10,
        interested_faculty=$11, interested_department=$12, study_shift=$13,
        hear_about_zust=$14, hear_about_zust_other=$15, comments=$16
       WHERE id=$17`,
      [
        updated.studentName, updated.phoneNumber, updated.schoolName, updated.graduationYear,
        updated.dateOfVisit, updated.wantToStudy,
        updated.reasonsYes || [], updated.reasonsYesOther || null,
        updated.reasonsNo || [], updated.reasonsNoOther || null,
        updated.interestedFaculty, updated.interestedDepartment, updated.studyShift,
        updated.hearAboutZUST || [], updated.hearAboutZUSTOther || null,
        updated.comments, id
      ]
    );

    await this.log(actorId, 'Evaluation Updated', `Updated evaluation details for student: ${original.studentName}.`);
    return updated;
  }

  async deleteEvaluation(id: string, actorId: string): Promise<void> {
    const deletedAt = new Date().toISOString();
    const result = await pool.query(
      'UPDATE evaluations SET is_deleted=true, deleted_at=$1 WHERE id=$2 RETURNING student_name',
      [deletedAt, id]
    );
    if (result.rowCount === 0) throw new Error('Record not found');
    const studentName = result.rows[0].student_name;
    await this.log(actorId, 'Evaluation Trashed', `Moved evaluation record for student ${studentName} to Recycle Bin.`);
  }

  async restoreEvaluation(id: string, actorId: string): Promise<void> {
    const result = await pool.query(
      'UPDATE evaluations SET is_deleted=false, deleted_at=NULL WHERE id=$1 RETURNING student_name',
      [id]
    );
    if (result.rowCount === 0) throw new Error('Record not found');
    const studentName = result.rows[0].student_name;
    await this.log(actorId, 'Evaluation Restored', `Restored evaluation record for student ${studentName} from Recycle Bin.`);
  }

  async permanentlyDeleteEvaluation(id: string, actorId: string): Promise<void> {
    const result = await pool.query(
      'DELETE FROM evaluations WHERE id=$1 AND is_deleted=true RETURNING student_name',
      [id]
    );
    if (result.rowCount === 0) throw new Error('Record not found in Recycle Bin');
    const studentName = result.rows[0].student_name;
    await this.log(actorId, 'Evaluation Permanently Deleted', `Permanently deleted record for student ${studentName} from disk.`);
  }

  async emptyRecycleBin(actorId: string): Promise<void> {
    const evals = await pool.query('DELETE FROM evaluations WHERE is_deleted=true');
    const users = await pool.query('DELETE FROM users WHERE is_deleted=true');
    const total = (evals.rowCount ?? 0) + (users.rowCount ?? 0);
    await this.log(
      actorId,
      'Recycle Bin Emptied',
      `Permanently purged ${evals.rowCount ?? 0} evaluations and ${users.rowCount ?? 0} users (${total} total) from the Recycle Bin.`
    );
  }

  // --- STATS & SCHOOLS ANALYTICS ---
  async getTopSchools(limit = 3): Promise<SchoolStats[]> {
    const stats = await this.getAllSchoolsStats();
    return stats.slice(0, limit);
  }

  async getAllSchoolsStats(): Promise<SchoolStats[]> {
    const { rows } = await pool.query(`
      SELECT
        TRIM(school_name) AS school_name,
        COUNT(*) AS total,
        SUM(CASE WHEN want_to_study THEN 1 ELSE 0 END) AS interested
      FROM evaluations
      WHERE is_deleted = false
      GROUP BY TRIM(school_name)
      ORDER BY total DESC
    `);

    return rows.map(row => ({
      schoolName: row.school_name,
      studentCount: parseInt(row.total, 10),
      wantToStudyCount: parseInt(row.interested, 10),
      percentInterested: parseInt(row.total, 10) > 0
        ? Math.round((parseInt(row.interested, 10) / parseInt(row.total, 10)) * 100)
        : 0,
    }));
  }

  // --- BULK IMPORT ---
  async importCSV(records: Array<Omit<StudentEvaluation, 'id' | 'createdAt' | 'isDeleted'>>, actorId: string): Promise<number> {
    let imported = 0;
    for (const rec of records) {
      const newId = `eval_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      await pool.query(
        `INSERT INTO evaluations (
          id, student_name, phone_number, school_name, graduation_year, date_of_visit,
          want_to_study, reasons_yes, reasons_yes_other, reasons_no, reasons_no_other,
          interested_faculty, interested_department, study_shift,
          hear_about_zust, hear_about_zust_other, comments,
          created_at, created_by, is_deleted, deleted_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
        [
          newId, rec.studentName, rec.phoneNumber, rec.schoolName, rec.graduationYear,
          rec.dateOfVisit, rec.wantToStudy,
          rec.reasonsYes || [], rec.reasonsYesOther || null,
          rec.reasonsNo || [], rec.reasonsNoOther || null,
          rec.interestedFaculty, rec.interestedDepartment, rec.studyShift,
          rec.hearAboutZUST || [], rec.hearAboutZUSTOther || null,
          rec.comments, new Date().toISOString(), actorId, false, null
        ]
      );
      imported++;
    }
    await this.log(actorId, 'Bulk Data Imported', `Imported ${imported} student evaluation records via bulk load file.`);
    return imported;
  }

  // --- SYSTEM SETTINGS ---
  async getSettings(): Promise<SystemSettings> {
    // Ensure branding column exists (safe if already present)
    try {
      await pool.query(`
        ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS portal_display_name TEXT DEFAULT 'adminHMD'
      `);
    } catch {
      /* ignore */
    }

    const { rows } = await pool.query('SELECT * FROM system_settings WHERE id=1');
    if (rows.length === 0) return { logoUrl: '', portalDisplayName: 'adminHMD' };
    const raw = rows[0];
    const name = (raw.portal_display_name ?? raw.portalDisplayName ?? 'adminHMD').toString().trim();
    return {
      logoUrl: raw.logo_url || '',
      portalDisplayName: name || 'adminHMD',
      yearlyTargets: raw.yearly_targets || {},
    };
  }

  async updateSettings(settings: SystemSettings, actorId: string): Promise<SystemSettings> {
    try {
      await pool.query(`
        ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS portal_display_name TEXT DEFAULT 'adminHMD'
      `);
    } catch {
      /* ignore */
    }

    const current = await this.getSettings();
    const nextName =
      settings.portalDisplayName !== undefined
        ? (String(settings.portalDisplayName).trim() || 'adminHMD')
        : (current.portalDisplayName || 'adminHMD');

    const next: SystemSettings = {
      logoUrl: settings.logoUrl !== undefined ? settings.logoUrl : current.logoUrl,
      portalDisplayName: nextName,
      yearlyTargets: settings.yearlyTargets !== undefined ? settings.yearlyTargets : current.yearlyTargets,
    };

    await pool.query(
      `INSERT INTO system_settings (id, logo_url, portal_display_name, yearly_targets)
       VALUES (1, $1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET
         logo_url = EXCLUDED.logo_url,
         portal_display_name = EXCLUDED.portal_display_name,
         yearly_targets = EXCLUDED.yearly_targets`,
      [next.logoUrl || '', next.portalDisplayName || 'adminHMD', JSON.stringify(next.yearlyTargets || {})]
    );

    await this.log(
      actorId,
      'Branding Settings Updated',
      `Updated portal branding (name: ${next.portalDisplayName}, logo: ${next.logoUrl ? 'custom' : 'default'}).`
    );

    // Re-read so client always gets what was actually stored
    return this.getSettings();
  }
}

export const db = new LocalDatabase();

// Initialize tables on startup
db.init().catch(err => console.error('DB init error:', err));
