const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// ==================== SQLITE DATABASE SETUP ====================
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('✓ Connected to SQLite database');
        initializeDatabase();
    }
});

// ==================== DATABASE INITIALIZATION ====================
function initializeDatabase() {
    // Create tables
    db.serialize(() => {
        // Patients table
        db.run(`
            CREATE TABLE IF NOT EXISTS patients (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL,
                address TEXT NOT NULL,
                password TEXT NOT NULL
            )
        `);
        
        // Add password column if it doesn't exist (for existing databases)
        db.run(`ALTER TABLE patients ADD COLUMN password TEXT`, (err) => {
            // Ignore error if column already exists
        });

        // Doctors table
        db.run(`
            CREATE TABLE IF NOT EXISTS doctors (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                specialization TEXT NOT NULL
            )
        `);

        // Schedules table
        db.run(`
            CREATE TABLE IF NOT EXISTS schedules (
                id TEXT PRIMARY KEY,
                doctor_id TEXT NOT NULL,
                date TEXT NOT NULL,
                start_time TEXT NOT NULL,
                end_time TEXT NOT NULL,
                is_available INTEGER DEFAULT 1,
                FOREIGN KEY (doctor_id) REFERENCES doctors(id)
            )
        `);

        // Appointments table
        db.run(`
            CREATE TABLE IF NOT EXISTS appointments (
                id TEXT PRIMARY KEY,
                patient_id TEXT NOT NULL,
                schedule_id TEXT NOT NULL,
                booking_date TEXT NOT NULL,
                status TEXT DEFAULT 'Booked',
                FOREIGN KEY (patient_id) REFERENCES patients(id),
                FOREIGN KEY (schedule_id) REFERENCES schedules(id)
            )
        `);

        // Consultation Histories table
        db.run(`
            CREATE TABLE IF NOT EXISTS consultation_histories (
                id TEXT PRIMARY KEY,
                appointment_id TEXT NOT NULL,
                consultation_date TEXT NOT NULL,
                diagnosis TEXT NOT NULL,
                notes TEXT NOT NULL,
                FOREIGN KEY (appointment_id) REFERENCES appointments(id)
            )
        `);

        // Admins table
        db.run(`
            CREATE TABLE IF NOT EXISTS admins (
                id TEXT PRIMARY KEY,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                name TEXT NOT NULL
            )
        `);

        // Counters table for ID generation
        db.run(`
            CREATE TABLE IF NOT EXISTS counters (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                patient_counter INTEGER DEFAULT 1,
                doctor_counter INTEGER DEFAULT 1,
                schedule_counter INTEGER DEFAULT 1,
                appointment_counter INTEGER DEFAULT 1,
                history_counter INTEGER DEFAULT 1,
                admin_counter INTEGER DEFAULT 1
            )
        `);

        // Create indexes for better performance
        db.run(`CREATE INDEX IF NOT EXISTS idx_schedules_doctor_id ON schedules(doctor_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_appointments_schedule_id ON appointments(schedule_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_histories_appointment_id ON consultation_histories(appointment_id)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_patients_email ON patients(email)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_admins_username ON admins(username)`);

        // Initialize counters if not exists
        db.get("SELECT * FROM counters WHERE id = 1", (err, row) => {
            if (!row) {
                db.run(`
                    INSERT INTO counters (id, patient_counter, doctor_counter, schedule_counter, appointment_counter, history_counter, admin_counter)
                    VALUES (1, 1, 1, 1, 1, 1, 1)
                `);
            } else {
                // Add admin_counter if it doesn't exist
                db.run(`ALTER TABLE counters ADD COLUMN admin_counter INTEGER DEFAULT 1`, (err) => {
                    // Ignore error if column already exists
                });
            }
        });

        // Create default admin account
        db.get("SELECT COUNT(*) as count FROM admins", (err, row) => {
            if (row && row.count === 0) {
                db.run("INSERT INTO admins (id, username, password, name) VALUES ('ADM001', 'admin', 'admin123', 'Administrator')");
                console.log('✓ Default admin account created: username=admin, password=admin123');
            }
        });

        // Check if sample data exists
        db.get("SELECT COUNT(*) as count FROM doctors", (err, row) => {
            if (row.count === 0) {
                initializeSampleData();
            }
        });
    });

    console.log('✓ Database tables initialized');
}

// ==================== SAMPLE DATA ====================
function initializeSampleData() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const day2 = new Date();
    day2.setDate(day2.getDate() + 2);
    const day2Str = day2.toISOString().split('T')[0];

    const day3 = new Date();
    day3.setDate(day3.getDate() + 3);
    const day3Str = day3.toISOString().split('T')[0];

    db.serialize(() => {
        // Insert sample doctors
        db.run("INSERT INTO doctors (id, name, specialization) VALUES ('D001', 'Ahmad Yani', 'Kardiologi')");
        db.run("INSERT INTO doctors (id, name, specialization) VALUES ('D002', 'Siti Rahma', 'Pediatri')");
        db.run("INSERT INTO doctors (id, name, specialization) VALUES ('D003', 'Budi Santoso', 'Orthopedi')");

        // Insert sample schedules
        db.run(`INSERT INTO schedules (id, doctor_id, date, start_time, end_time, is_available) 
                VALUES ('S001', 'D001', '${tomorrowStr}', '09:00', '10:00', 1)`);
        db.run(`INSERT INTO schedules (id, doctor_id, date, start_time, end_time, is_available) 
                VALUES ('S002', 'D001', '${tomorrowStr}', '10:00', '11:00', 1)`);
        db.run(`INSERT INTO schedules (id, doctor_id, date, start_time, end_time, is_available) 
                VALUES ('S003', 'D002', '${day2Str}', '14:00', '15:00', 1)`);
        db.run(`INSERT INTO schedules (id, doctor_id, date, start_time, end_time, is_available) 
                VALUES ('S004', 'D003', '${day3Str}', '11:00', '12:00', 1)`);

        // Update counters
        db.run("UPDATE counters SET doctor_counter = 4, schedule_counter = 5 WHERE id = 1");
    });

    console.log('✓ Sample data initialized');
}

// ==================== HELPER FUNCTIONS ====================
function generateId(prefix, counter) {
    return `${prefix}${String(counter).padStart(3, '0')}`;
}

function getNextCounter(counterName, callback) {
    db.get(`SELECT ${counterName} FROM counters WHERE id = 1`, (err, row) => {
        if (err) {
            callback(err, null);
        } else {
            const currentValue = row[counterName];
            db.run(`UPDATE counters SET ${counterName} = ${counterName} + 1 WHERE id = 1`, (err) => {
                if (err) {
                    callback(err, null);
                } else {
                    callback(null, currentValue);
                }
            });
        }
    });
}

// ==================== API ENDPOINTS ====================

// Get all patients
app.get('/api/patients', (req, res) => {
    console.log('GET /api/patients - Request received');
    const startTime = Date.now();
    
    db.all("SELECT id, name, email, phone, address FROM patients ORDER BY id", [], (err, rows) => {
        const duration = Date.now() - startTime;
        console.log(`GET /api/patients - Query completed in ${duration}ms, rows: ${rows ? rows.length : 0}`);
        
        if (err) {
            console.error('GET /api/patients - Error:', err);
            res.status(500).json({ error: err.message });
        } else {
            // Always return an array, even if empty
            res.json(rows || []);
        }
    });
});

// Get patient by ID
app.get('/api/patients/:id', (req, res) => {
    db.get("SELECT * FROM patients WHERE id = ?", [req.params.id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!row) {
            res.status(404).json({ error: 'Patient not found' });
        } else {
            // Don't send password back
            const { password: _, ...patientData } = row;
            res.json(patientData);
        }
    });
});

// Get appointments by patient ID for notifications (Optimized with JOIN)
app.get('/api/patients/:id/appointments', (req, res) => {
    const sql = `
        SELECT a.*, s.date, s.start_time, s.end_time, d.name as doctor_name, d.specialization
        FROM appointments a
        INNER JOIN schedules s ON a.schedule_id = s.id
        INNER JOIN doctors d ON s.doctor_id = d.id
        WHERE a.patient_id = ?
        ORDER BY a.booking_date DESC, s.date DESC
    `;
    
    db.all(sql, [req.params.id], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get appointments by doctor ID for notifications (Optimized with JOIN)
app.get('/api/doctors/:id/appointments', (req, res) => {
    const sql = `
        SELECT a.*, s.date, s.start_time, s.end_time, p.name as patient_name, p.email as patient_email
        FROM appointments a
        INNER JOIN schedules s ON a.schedule_id = s.id
        INNER JOIN patients p ON a.patient_id = p.id
        WHERE s.doctor_id = ?
        ORDER BY a.booking_date DESC, s.date DESC
    `;
    
    db.all(sql, [req.params.id], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get all appointments with related data (Optimized for admin)
app.get('/api/admin/appointments', (req, res) => {
    const sql = `
        SELECT 
            a.*,
            s.date, s.start_time, s.end_time,
            d.id as doctor_id, d.name as doctor_name, d.specialization,
            p.id as patient_id, p.name as patient_name, p.email as patient_email
        FROM appointments a
        INNER JOIN schedules s ON a.schedule_id = s.id
        INNER JOIN doctors d ON s.doctor_id = d.id
        INNER JOIN patients p ON a.patient_id = p.id
        ORDER BY a.booking_date DESC, s.date DESC
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('Error fetching admin appointments:', err);
            res.status(500).json({ error: err.message });
        } else {
            // Always return an array, even if empty
            res.json(rows || []);
        }
    });
});

// Get all histories with related data (Optimized for admin)
app.get('/api/admin/histories', (req, res) => {
    const sql = `
        SELECT 
            ch.*,
            a.patient_id, a.schedule_id,
            s.date, s.start_time, s.end_time,
            d.id as doctor_id, d.name as doctor_name, d.specialization,
            p.name as patient_name, p.email as patient_email
        FROM consultation_histories ch
        INNER JOIN appointments a ON ch.appointment_id = a.id
        INNER JOIN schedules s ON a.schedule_id = s.id
        INNER JOIN doctors d ON s.doctor_id = d.id
        INNER JOIN patients p ON a.patient_id = p.id
        ORDER BY ch.consultation_date DESC
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('Error fetching admin histories:', err);
            res.status(500).json({ error: err.message });
        } else {
            // Always return an array, even if empty
            res.json(rows || []);
        }
    });
});

// Create new patient (Factory Pattern)
app.post('/api/patients', (req, res) => {
    const { name, email, phone, address, password } = req.body;
    
    if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password harus minimal 6 karakter' });
        return;
    }
    
    // Check if email already exists
    db.get("SELECT * FROM patients WHERE email = ?", [email], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (row) {
            res.status(400).json({ error: 'Email sudah terdaftar' });
            return;
        }
        
        getNextCounter('patient_counter', (err, counter) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            const id = generateId('P', counter);
            
            db.run(
                "INSERT INTO patients (id, name, email, phone, address, password) VALUES (?, ?, ?, ?, ?, ?)",
                [id, name, email, phone, address, password],
                function(err) {
                    if (err) {
                        res.status(500).json({ error: err.message });
                    } else {
                        res.json({ id, name, email, phone, address });
                    }
                }
            );
        });
    });
});

// Login patient with email and password
app.post('/api/patients/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get("SELECT * FROM patients WHERE email = ? AND password = ?", [email, password], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!row) {
            res.status(401).json({ error: 'Email atau password salah' });
        } else {
            // Don't send password back
            const { password: _, ...patientData } = row;
            res.json(patientData);
        }
    });
});

// Get all doctors
app.get('/api/doctors', (req, res) => {
    db.all("SELECT * FROM doctors", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get doctor by ID
app.get('/api/doctors/:id', (req, res) => {
    db.get("SELECT * FROM doctors WHERE id = ?", [req.params.id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!row) {
            res.status(404).json({ error: 'Doctor not found' });
        } else {
            res.json(row);
        }
    });
});

// Get all schedules
app.get('/api/schedules', (req, res) => {
    db.all("SELECT * FROM schedules", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get schedules by doctor ID
app.get('/api/schedules/doctor/:doctorId', (req, res) => {
    db.all("SELECT * FROM schedules WHERE doctor_id = ?", [req.params.doctorId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get schedule by ID
app.get('/api/schedules/:id', (req, res) => {
    db.get("SELECT * FROM schedules WHERE id = ?", [req.params.id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!row) {
            res.status(404).json({ error: 'Schedule not found' });
        } else {
            res.json(row);
        }
    });
});

// Create new schedule
app.post('/api/schedules', (req, res) => {
    const { doctor_id, date, start_time, end_time } = req.body;
    
    getNextCounter('schedule_counter', (err, counter) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const id = generateId('S', counter);
        
        db.run(
            "INSERT INTO schedules (id, doctor_id, date, start_time, end_time, is_available) VALUES (?, ?, ?, ?, ?, 1)",
            [id, doctor_id, date, start_time, end_time],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                } else {
                    res.json({ id, doctor_id, date, start_time, end_time, is_available: 1 });
                }
            }
        );
    });
});

// Update schedule availability
app.put('/api/schedules/:id', (req, res) => {
    const { is_available } = req.body;
    
    db.run(
        "UPDATE schedules SET is_available = ? WHERE id = ?",
        [is_available, req.params.id],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        }
    );
});

// Get all appointments
app.get('/api/appointments', (req, res) => {
    db.all("SELECT * FROM appointments", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get appointment by ID
app.get('/api/appointments/:id', (req, res) => {
    db.get("SELECT * FROM appointments WHERE id = ?", [req.params.id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!row) {
            res.status(404).json({ error: 'Appointment not found' });
        } else {
            res.json(row);
        }
    });
});

// Get appointments by patient ID
app.get('/api/appointments/patient/:patientId', (req, res) => {
    db.all("SELECT * FROM appointments WHERE patient_id = ?", [req.params.patientId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Create new appointment (Observer Pattern will be handled in frontend)
app.post('/api/appointments', (req, res) => {
    const { patient_id, schedule_id } = req.body;
    const booking_date = new Date().toISOString().split('T')[0];
    
    getNextCounter('appointment_counter', (err, counter) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const id = generateId('A', counter);
        
        db.run(
            "INSERT INTO appointments (id, patient_id, schedule_id, booking_date, status) VALUES (?, ?, ?, ?, 'Booked')",
            [id, patient_id, schedule_id, booking_date],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                } else {
                    res.json({ id, patient_id, schedule_id, booking_date, status: 'Booked' });
                }
            }
        );
    });
});

// Update appointment status
app.put('/api/appointments/:id', (req, res) => {
    const { status } = req.body;
    
    db.run(
        "UPDATE appointments SET status = ? WHERE id = ?",
        [status, req.params.id],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true });
            }
        }
    );
});

// Get all consultation histories
app.get('/api/histories', (req, res) => {
    db.all("SELECT * FROM consultation_histories", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Get consultation histories by patient ID
app.get('/api/histories/patient/:patientId', (req, res) => {
    const sql = `
        SELECT ch.* 
        FROM consultation_histories ch
        JOIN appointments a ON ch.appointment_id = a.id
        WHERE a.patient_id = ?
    `;
    
    db.all(sql, [req.params.patientId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Create consultation history
app.post('/api/histories', (req, res) => {
    const { appointment_id, diagnosis, notes } = req.body;
    const consultation_date = new Date().toISOString().split('T')[0];
    
    getNextCounter('history_counter', (err, counter) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const id = generateId('H', counter);
        
        db.run(
            "INSERT INTO consultation_histories (id, appointment_id, consultation_date, diagnosis, notes) VALUES (?, ?, ?, ?, ?)",
            [id, appointment_id, consultation_date, diagnosis, notes],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                } else {
                    res.json({ id, appointment_id, consultation_date, diagnosis, notes });
                }
            }
        );
    });
});

// ==================== ADMIN ENDPOINTS ====================

// Admin login
app.post('/api/admins/login', (req, res) => {
    const { username, password } = req.body;
    
    db.get("SELECT * FROM admins WHERE username = ? AND password = ?", [username, password], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!row) {
            res.status(401).json({ error: 'Username atau password salah' });
        } else {
            const { password: _, ...adminData } = row;
            res.json(adminData);
        }
    });
});

// ==================== ADMIN CRUD - PATIENTS ====================

// Update patient (Admin only)
app.put('/api/admin/patients/:id', (req, res) => {
    const { name, email, phone, address, password } = req.body;
    const updates = [];
    const values = [];
    
    if (name) { updates.push('name = ?'); values.push(name); }
    if (email) { updates.push('email = ?'); values.push(email); }
    if (phone) { updates.push('phone = ?'); values.push(phone); }
    if (address) { updates.push('address = ?'); values.push(address); }
    if (password) { updates.push('password = ?'); values.push(password); }
    
    if (updates.length === 0) {
        res.status(400).json({ error: 'No fields to update' });
        return;
    }
    
    values.push(req.params.id);
    
    db.run(
        `UPDATE patients SET ${updates.join(', ')} WHERE id = ?`,
        values,
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true, changes: this.changes });
            }
        }
    );
});

// Delete patient (Admin only)
app.delete('/api/admin/patients/:id', (req, res) => {
    db.run("DELETE FROM patients WHERE id = ?", [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ success: true, changes: this.changes });
        }
    });
});

// ==================== ADMIN CRUD - DOCTORS ====================

// Create doctor (Admin only)
app.post('/api/admin/doctors', (req, res) => {
    const { name, specialization } = req.body;
    
    getNextCounter('doctor_counter', (err, counter) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const id = generateId('D', counter);
        
        db.run(
            "INSERT INTO doctors (id, name, specialization) VALUES (?, ?, ?)",
            [id, name, specialization],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                } else {
                    res.json({ id, name, specialization });
                }
            }
        );
    });
});

// Update doctor (Admin only)
app.put('/api/admin/doctors/:id', (req, res) => {
    const { name, specialization } = req.body;
    
    db.run(
        "UPDATE doctors SET name = ?, specialization = ? WHERE id = ?",
        [name, specialization, req.params.id],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true, changes: this.changes });
            }
        }
    );
});

// Delete doctor (Admin only)
app.delete('/api/admin/doctors/:id', (req, res) => {
    db.run("DELETE FROM doctors WHERE id = ?", [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ success: true, changes: this.changes });
        }
    });
});

// ==================== ADMIN CRUD - SCHEDULES ====================

// Delete schedule (Admin only)
app.delete('/api/admin/schedules/:id', (req, res) => {
    db.run("DELETE FROM schedules WHERE id = ?", [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ success: true, changes: this.changes });
        }
    });
});

// ==================== ADMIN CRUD - APPOINTMENTS ====================

// Delete appointment (Admin only)
app.delete('/api/admin/appointments/:id', (req, res) => {
    // First, get the schedule_id to make it available again
    db.get("SELECT schedule_id FROM appointments WHERE id = ?", [req.params.id], (err, appointment) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (!appointment) {
            res.status(404).json({ error: 'Appointment not found' });
            return;
        }
        
        // Delete the appointment
        db.run("DELETE FROM appointments WHERE id = ?", [req.params.id], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                // Make the schedule available again
                db.run("UPDATE schedules SET is_available = 1 WHERE id = ?", [appointment.schedule_id]);
                res.json({ success: true, changes: this.changes });
            }
        });
    });
});

// ==================== ADMIN CRUD - HISTORIES ====================

// Update history (Admin only)
app.put('/api/admin/histories/:id', (req, res) => {
    const { diagnosis, notes } = req.body;
    
    db.run(
        "UPDATE consultation_histories SET diagnosis = ?, notes = ? WHERE id = ?",
        [diagnosis, notes, req.params.id],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
            } else {
                res.json({ success: true, changes: this.changes });
            }
        }
    );
});

// Delete history (Admin only)
app.delete('/api/admin/histories/:id', (req, res) => {
    db.run("DELETE FROM consultation_histories WHERE id = ?", [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ success: true, changes: this.changes });
        }
    });
});

// Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ==================== START SERVER ====================
app.listen(PORT, () => {
    console.log('╔════════════════════════════════════════════════╗');
    console.log('║   SISTEM PENJADWALAN DOKTER - SERVER          ║');
    console.log('║   Design Patterns: Singleton, Factory,        ║');
    console.log('║   Strategy, Observer + SQLite Database        ║');
    console.log('╚════════════════════════════════════════════════╝');
    console.log(`\n✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ Database: SQLite (database.db)`);
    console.log(`\n📝 Buka DB Browser SQLite dan load file: database.db`);
    console.log(`\nTekan Ctrl+C untuk stop server\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('\n✓ Database connection closed');
        console.log('✓ Server stopped');
        process.exit(0);
    });
});