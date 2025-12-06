# APLIKASI PENJADWALAN DOKTER

Sebuah sistem penjadwalan dokter di klinik dirancang untuk mempermudah pasien dalam melakukan registrasi, pemesanan jadwal konsultasi, dan melihat riwayat kunjungan. Pasien dapat melakukan pendaftaran akun dengan data pribadi yang valid, kemudian memilih dokter beserta spesialisasi serta slot waktu konsultasi yang tersedia. Setelah pasien melakukan booking, sistem akan menyimpan pemesanan tersebut ke dalam basis data. Jika slot waktu sudah dipesan, maka pasien lain tidak dapat memesan pada waktu yang sama dengan dokter yang sama. Dokter memiliki kewajiban untuk memperbarui jadwal ketersediaan praktiknya, dan klinik dapat mengelola data riwayat konsultasi setiap pasien. Selain itu, sistem memungkinkan integrasi antar modul pasien, dokter, dan jadwal sehingga setiap layanan dapat berjalan secara independen namun tetap saling terhubung.

---

## Requirement Untuk Aplikasi Penjadwalan Dokter

**(R01):** Pasien dapat melakukan registrasi akun baru di sistem dengan email dan password.

**(R02):** Sistem menampilkan daftar dokter beserta spesialisasi dan jadwal ketersediaan.

**(R03):** Pasien dapat melakukan booking jadwal konsultasi dengan dokter yang dipilih.

**(R04):** Sistem menyimpan data booking konsultasi ke dalam basis data.

**(R05):** Sistem menolak booking ganda pada slot waktu yang sama dengan dokter yang sama.

**(R06):** Pasien dapat melihat riwayat konsultasi yang pernah dilakukan (baik yang sudah selesai maupun yang masih booked).

**(R07):** Dokter dapat melihat jadwal dan appointment mereka di sistem.

**(R08):** Admin dapat mengelola semua data (pasien, dokter, jadwal, appointment, riwayat) melalui dashboard admin.

**(R09):** Sistem harus memastikan integrasi antar modul pasien, dokter, dan jadwal berjalan dengan baik.

**(R10):** Sistem menampilkan notifikasi popup saat pasien atau dokter login untuk mensimulasikan Observer Pattern.

**(R11):** Pasien dan dokter dapat memilih metode notifikasi (Email, SMS, WhatsApp) menggunakan Strategy Pattern.

---

## Facts Untuk Aplikasi Penjadwalan Dokter

**(F01):** Seorang dokter tidak dapat melayani dua pasien pada waktu yang sama.

**(F02):** Seorang pasien hanya dapat melakukan konsultasi dengan dokter yang terdaftar di klinik.

**(F03):** Setiap jadwal konsultasi memiliki tanggal dan jam yang pasti.

**(F04):** Data pasien, dokter, dan jadwal harus tersimpan dalam basis data SQLite.

**(F05):** Seorang pasien dapat memiliki lebih dari satu riwayat konsultasi.

**(F06):** Setiap pasien memiliki email dan password untuk login.

**(F07):** Admin memiliki akses penuh untuk CRUD semua entitas dalam sistem.

**(F08):** Notifikasi hanya muncul untuk user yang bersangkutan (pasien hanya melihat notifikasi appointment mereka sendiri).

---

## Assumption Untuk Aplikasi Penjadwalan Dokter

**(A01):** Semua pasien memiliki akses internet untuk menggunakan aplikasi.

**(A02):** Dokter selalu memperbarui jadwal ketersediaan mereka secara berkala (melalui admin).

**(A03):** Data yang dimasukkan pasien saat registrasi dianggap valid dan benar.

**(A04):** Pasien hanya bisa melakukan booking untuk satu dokter pada satu slot waktu.

**(A05):** Sistem dapat berjalan dengan stabil tanpa gangguan server saat digunakan pasien maupun dokter.

**(A06):** Admin memiliki kredensial yang valid untuk mengakses dashboard admin.

**(A07):** Password pasien disimpan dalam bentuk plain text (untuk keperluan pembelajaran).

---

## Penerapan 4 Design Pattern

### 1. Singleton Pattern

**Lokasi Implementasi:** `server.js` - SQLite Database Connection

**Penjelasan:**
Singleton Pattern memastikan hanya ada satu instance koneksi database yang dibuat dan digunakan di seluruh aplikasi. Ini mencegah multiple connections yang bisa menyebabkan database lock dan memastikan konsistensi data.

**Implementasi:**
```javascript
// Line ~16-23 di server.js
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('✓ Connected to SQLite database');
        initializeDatabase();
    }
});
```

**Keuntungan:**
- Mencegah multiple database connections
- Memastikan konsistensi data
- Menghemat resource sistem
- Semua API endpoints menggunakan instance `db` yang sama

---

### 2. Factory Method Pattern

**Lokasi Implementasi:** `server.js` - API Endpoints untuk Create Patient & Doctor

**Penjelasan:**
Factory Method Pattern digunakan untuk membuat objek Patient dan Doctor dengan ID yang di-generate secara otomatis oleh backend. Client tidak perlu tahu cara membuat ID, backend bertanggung jawab untuk generate ID unik.

**Implementasi:**
```javascript
// Line ~335-360 di server.js
app.post('/api/patients', (req, res) => {
    const { name, email, phone, address, password } = req.body;
    
    getNextCounter('patient_counter', (err, counter) => {
        const id = generateId('P', counter); // Factory generates ID
        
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
```

**Keuntungan:**
- Backend mengontrol format dan generasi ID
- Client tidak perlu tahu detail implementasi
- Memudahkan perubahan format ID di masa depan
- Memastikan ID selalu unik

---

### 3. Strategy Pattern

**Lokasi Implementasi:** `app.js` - Notification Strategy Classes

**Penjelasan:**
Strategy Pattern memungkinkan user (pasien dan dokter) untuk memilih metode notifikasi yang diinginkan (Email, SMS, atau WhatsApp) dan dapat mengubah strategi tersebut saat runtime. Setiap strategi memiliki implementasi `sendNotification()` yang berbeda.

**Implementasi:**
```javascript
// Line ~32-74 di app.js
class NotificationStrategy {
    sendNotification(recipient, message) {
        throw new Error("Method 'sendNotification()' must be implemented");
    }
}

class EmailNotification extends NotificationStrategy {
    sendNotification(recipient, message) {
        console.log(`[EMAIL] Mengirim ke ${recipient}: ${message}`);
        showNotificationPopup('email', recipient, message);
    }
}

class SMSNotification extends NotificationStrategy {
    sendNotification(recipient, message) {
        console.log(`[SMS] Mengirim ke ${recipient}: ${message}`);
        showNotificationPopup('sms', recipient, message);
    }
}

class WhatsAppNotification extends NotificationStrategy {
    sendNotification(recipient, message) {
        console.log(`[WHATSAPP] Mengirim ke ${recipient}: ${message}`);
        showNotificationPopup('whatsapp', recipient, message);
    }
}

class NotificationContext {
    constructor() {
        this.strategy = null;
    }
    
    setStrategy(strategy) {
        this.strategy = strategy;
    }
    
    sendNotification(recipient, message) {
        if (this.strategy) {
            this.strategy.sendNotification(recipient, message);
        }
    }
}
```

**Penggunaan:**
```javascript
// Line ~77-96 di app.js
class Patient extends Observer {
    constructor(id, name, email, phone, address) {
        super();
        this.notificationContext = new NotificationContext();
        this.notificationContext.setStrategy(new EmailNotification()); // Default strategy
    }
    
    setNotificationStrategy(strategy) {
        this.notificationContext.setStrategy(strategy);
    }
    
    update(message) {
        this.notificationContext.sendNotification(this.email, message);
    }
}
```

**Keuntungan:**
- User dapat memilih metode notifikasi sesuai preferensi
- Strategi dapat diganti saat runtime
- Implementasi notifikasi terpisah dari class Patient/Doctor
- Mudah menambahkan strategi notifikasi baru di masa depan

---

### 4. Observer Pattern

**Lokasi Implementasi:** `app.js` - Observer & Subject Classes + Appointment

**Penjelasan:**
Observer Pattern digunakan untuk mengirim notifikasi otomatis kepada pasien dan dokter ketika ada perubahan status appointment. Appointment bertindak sebagai Subject yang mengamati perubahan, sedangkan Patient dan Doctor bertindak sebagai Observer yang menerima notifikasi.

**Implementasi:**
```javascript
// Line ~4-30 di app.js
class Observer {
    update(message) {
        throw new Error("Method 'update()' must be implemented");
    }
}

class Subject {
    constructor() {
        this.observers = [];
    }
    
    attach(observer) {
        this.observers.push(observer);
    }
    
    detach(observer) {
        const index = this.observers.indexOf(observer);
        if (index > -1) {
            this.observers.splice(index, 1);
        }
    }
    
    notifyObservers(message) {
        this.observers.forEach(observer => observer.update(message));
    }
}

// Line ~117-131 di app.js
class Appointment extends Subject {
    constructor(id, patient_id, schedule_id) {
        super();
        this.id = id;
        this.patient_id = patient_id;
        this.schedule_id = schedule_id;
        this.booking_date = new Date().toISOString().split('T')[0];
        this.status = "Booked";
    }
    
    setStatus(status) {
        this.status = status;
        this.notifyObservers(`Status appointment berubah menjadi: ${status}`);
    }
}
```

**Penggunaan saat Booking:**
```javascript
// Line ~539-588 di app.js
async function bookAppointment(event) {
    // ... kode lainnya ...
    
    // Observer Pattern - Create appointment object and notify ONLY the patient
    const appointment = new Appointment(result.id, currentPatient.id, scheduleId);
    appointment.attach(currentPatient); // Patient menjadi observer
    
    // Only notify the patient who made the booking
    appointment.notifyObservers(
        `Booking berhasil! Appointment ID: ${result.id} dengan Dr. ${doctor.name} pada ${formatDate(schedule.date)}`
    );
}
```

**Penggunaan saat Login:**
```javascript
// Line ~256-306 di app.js
async function showLoginNotifications(userType) {
    if (userType === 'patient' && currentPatient) {
        // Get patient appointments
        const appointments = await apiGet(`/patients/${currentPatient.id}/appointments`);
        
        if (appointments && appointments.length > 0) {
            // Show notifications for recent appointments
            const recentAppointments = appointments.slice(0, 3);
            
            setTimeout(() => {
                recentAppointments.forEach((appointment, index) => {
                    setTimeout(() => {
                        const strategyType = getStrategyType(currentPatient.notificationContext.strategy);
                        const message = `Anda memiliki appointment dengan Dr. ${appointment.doctor_name} pada ${formatDate(appointment.date)} pukul ${appointment.start_time}. Status: ${appointment.status}`;
                        showNotificationPopup(strategyType, currentPatient.email, message);
                    }, index * 1000);
                });
            }, 500);
        }
    }
}
```

**Keuntungan:**
- Notifikasi otomatis saat ada perubahan status appointment
- Loose coupling antara Subject (Appointment) dan Observer (Patient/Doctor)
- Mudah menambahkan observer baru tanpa mengubah kode Subject
- Notifikasi hanya muncul untuk user yang bersangkutan

---

## Fitur Aplikasi

### Menu Pasien
- ✅ Registrasi akun baru dengan email dan password (Factory Method Pattern)
- ✅ Login dengan email dan password
- ✅ Lihat daftar dokter dan jadwal tersedia
- ✅ Booking konsultasi (Observer Pattern - notifikasi otomatis)
- ✅ Lihat riwayat booking & konsultasi (menampilkan booked dan selesai)
- ✅ Ubah metode notifikasi (Strategy Pattern: Email/SMS/WhatsApp)
- ✅ Notifikasi popup saat login menampilkan appointment terbaru

### Menu Dokter
- ✅ Login dengan ID dokter
- ✅ Lihat jadwal praktek mereka
- ✅ Lihat daftar appointment
- ✅ Selesaikan konsultasi dengan diagnosis dan catatan
- ✅ Dashboard statistik (total jadwal, jadwal tersedia, total appointment)
- ✅ Notifikasi popup saat login menampilkan appointment terbaru

### Menu Admin
- ✅ Login admin (default: username=admin, password=admin123)
- ✅ CRUD Pasien (Create, Read, Update, Delete)
- ✅ CRUD Dokter (Create, Read, Update, Delete)
- ✅ Kelola Jadwal (Tambah & Hapus jadwal untuk dokter manapun)
- ✅ Kelola Appointment (Lihat & Hapus appointment)
- ✅ Kelola Riwayat Konsultasi (Edit & Hapus riwayat)

---

## Teknologi yang Digunakan

- **Backend:** Node.js + Express.js
- **Database:** SQLite (file-based database)
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla JS)
- **Design Patterns:** Singleton, Factory Method, Strategy, Observer

---

## Cara Instalasi & Menjalankan

### Prerequisites
- Node.js (versi LTS atau lebih baru)
- npm (Node Package Manager)

### Langkah Instalasi

1. **Install Dependencies**
```bash
npm install
```

2. **Jalankan Server**
```bash
npm start
```

3. **Akses Aplikasi**
Buka browser dan akses: `http://localhost:3000`

### Default Credentials

**Admin:**
- Username: `admin`
- Password: `admin123`

**Dokter (Sample Data):**
- D001 - Dr. Ahmad Yani (Kardiologi)
- D002 - Dr. Siti Rahma (Pediatri)
- D003 - Dr. Budi Santoso (Orthopedi)

---

## Struktur Database

### Tabel yang Tersedia:
- `patients` - Data pasien (id, name, email, phone, address, password)
- `doctors` - Data dokter (id, name, specialization)
- `schedules` - Jadwal praktek dokter (id, doctor_id, date, start_time, end_time, is_available)
- `appointments` - Data booking (id, patient_id, schedule_id, booking_date, status)
- `consultation_histories` - Riwayat konsultasi (id, appointment_id, consultation_date, diagnosis, notes)
- `admins` - Data admin (id, username, password, name)
- `counters` - Counter untuk ID generation

---

## API Endpoints

### Patients
- `GET /api/patients` - Get all patients
- `GET /api/patients/:id` - Get patient by ID
- `POST /api/patients` - Create new patient
- `POST /api/patients/login` - Login patient with email/password
- `PUT /api/admin/patients/:id` - Update patient (Admin only)
- `DELETE /api/admin/patients/:id` - Delete patient (Admin only)

### Doctors
- `GET /api/doctors` - Get all doctors
- `GET /api/doctors/:id` - Get doctor by ID
- `POST /api/admin/doctors` - Create doctor (Admin only)
- `PUT /api/admin/doctors/:id` - Update doctor (Admin only)
- `DELETE /api/admin/doctors/:id` - Delete doctor (Admin only)

### Schedules
- `GET /api/schedules` - Get all schedules
- `GET /api/schedules/:id` - Get schedule by ID
- `GET /api/schedules/doctor/:doctorId` - Get schedules by doctor
- `POST /api/schedules` - Create new schedule
- `PUT /api/schedules/:id` - Update schedule availability
- `DELETE /api/admin/schedules/:id` - Delete schedule (Admin only)

### Appointments
- `GET /api/appointments` - Get all appointments
- `GET /api/appointments/:id` - Get appointment by ID
- `GET /api/appointments/patient/:patientId` - Get appointments by patient
- `GET /api/patients/:id/appointments` - Get patient appointments with doctor info
- `GET /api/doctors/:id/appointments` - Get doctor appointments with patient info
- `POST /api/appointments` - Create new appointment
- `PUT /api/appointments/:id` - Update appointment status
- `DELETE /api/admin/appointments/:id` - Delete appointment (Admin only)

### Consultation Histories
- `GET /api/histories` - Get all histories
- `GET /api/histories/patient/:patientId` - Get histories by patient
- `POST /api/histories` - Create consultation history
- `PUT /api/admin/histories/:id` - Update history (Admin only)
- `DELETE /api/admin/histories/:id` - Delete history (Admin only)

### Admin
- `POST /api/admins/login` - Login admin

---

## Troubleshooting

### Server tidak jalan
```bash
npm install
npm start
```

### Database locked
- Tutup DB Browser SQLite jika sedang membuka `database.db`
- Restart server

### Port 3000 sudah digunakan
Edit `server.js` baris `const PORT = 3000;` ganti ke port lain

---

## Catatan Penting

- Password disimpan dalam bentuk plain text (untuk keperluan pembelajaran)
- Notifikasi menggunakan popup simulasi (tidak mengirim email/SMS/WhatsApp sebenarnya)
- Database SQLite file-based, mudah untuk backup dan restore
- Semua design patterns diimplementasikan di frontend (JavaScript) dan backend (Node.js)

---

## License

MIT License - Free to use for educational purposes

---

**Selamat Menggunakan! 🎉**
