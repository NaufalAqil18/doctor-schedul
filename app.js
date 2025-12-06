// ==================== API BASE URL ====================
const API_URL = 'http://localhost:3000/api';

// ==================== OBSERVER PATTERN ====================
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

// ==================== STRATEGY PATTERN ====================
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

// ==================== MODEL CLASSES ====================
class Patient extends Observer {
    constructor(id, name, email, phone, address) {
        super();
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.address = address;
        this.notificationContext = new NotificationContext();
        this.notificationContext.setStrategy(new EmailNotification());
    }

    setNotificationStrategy(strategy) {
        this.notificationContext.setStrategy(strategy);
    }

    update(message) {
        this.notificationContext.sendNotification(this.email, message);
    }
}

class Doctor extends Observer {
    constructor(id, name, specialization) {
        super();
        this.id = id;
        this.name = name;
        this.specialization = specialization;
        this.notificationContext = new NotificationContext();
        this.notificationContext.setStrategy(new SMSNotification());
    }

    setNotificationStrategy(strategy) {
        this.notificationContext.setStrategy(strategy);
    }

    update(message) {
        this.notificationContext.sendNotification(this.name, message);
    }
}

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

// ==================== GLOBAL VARIABLES ====================
let currentPatient = null;
let currentDoctor = null;
let currentAdmin = null;
let notificationStack = []; // Track active notifications for stacking

// ==================== UI FUNCTIONS ====================
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}

function showAlert(message, type) {
    const alertBox = document.getElementById('alertBox');
    alertBox.className = `alert alert-${type} show`;
    alertBox.textContent = message;
    setTimeout(() => {
        alertBox.classList.remove('show');
    }, 5000);
}

function showNotification(message, type) {
    showAlert(message, type);
}

// Show notification popup with strategy pattern simulation
function showNotificationPopup(strategyType, recipient, message) {
    const popup = document.createElement('div');
    popup.className = 'notification-popup';
    popup.setAttribute('data-type', strategyType.toLowerCase());
    
    // Calculate position based on existing notifications
    const existingNotifications = document.querySelectorAll('.notification-popup');
    const notificationHeight = 150; // Approximate height of each notification
    const notificationGap = 20; // Gap between notifications
    const topOffset = 20; // Initial top offset
    const topPosition = topOffset + (existingNotifications.length * (notificationHeight + notificationGap));
    
    popup.style.top = `${topPosition}px`;
    popup.style.zIndex = 10000 + existingNotifications.length;
    
    popup.innerHTML = `
        <div class="notification-content">
            <div class="notification-header">
                <span class="notification-icon">${getNotificationIcon(strategyType)}</span>
                <span class="notification-type">${strategyType.toUpperCase()}</span>
                <button class="notification-close" onclick="removeNotification(this)">×</button>
            </div>
            <div class="notification-body">
                <p class="notification-recipient">Kepada: ${recipient}</p>
                <p class="notification-message">${message}</p>
            </div>
        </div>
    `;
    
    document.body.appendChild(popup);
    notificationStack.push(popup);
    
    // Update positions of all notifications when one is removed
    const updatePositions = () => {
        const notifications = document.querySelectorAll('.notification-popup');
        notifications.forEach((notif, index) => {
            const newTop = topOffset + (index * (notificationHeight + notificationGap));
            notif.style.top = `${newTop}px`;
            notif.style.zIndex = 10000 + index;
        });
    };
    
    // Auto remove after 8 seconds
    setTimeout(() => {
        if (popup.parentElement) {
            popup.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => {
                if (popup.parentElement) {
                    popup.remove();
                    notificationStack = notificationStack.filter(n => n !== popup);
                    updatePositions();
                }
            }, 300);
        }
    }, 8000);
}

// Remove notification and update positions
function removeNotification(closeButton) {
    const popup = closeButton.closest('.notification-popup');
    if (popup) {
        popup.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => {
            if (popup.parentElement) {
                popup.remove();
                notificationStack = notificationStack.filter(n => n !== popup);
                
                // Update positions of remaining notifications
                const notifications = document.querySelectorAll('.notification-popup');
                const notificationHeight = 150;
                const notificationGap = 20;
                const topOffset = 20;
                
                notifications.forEach((notif, index) => {
                    const newTop = topOffset + (index * (notificationHeight + notificationGap));
                    notif.style.top = `${newTop}px`;
                    notif.style.zIndex = 10000 + index;
                });
            }
        }, 300);
    }
}

function getNotificationIcon(strategyType) {
    switch(strategyType.toLowerCase()) {
        case 'email':
            return '📧';
        case 'sms':
            return '💬';
        case 'whatsapp':
            return '💚';
        default:
            return '🔔';
    }
}

// Show login notifications - Observer Pattern simulation
async function showLoginNotifications(userType) {
    if (userType === 'patient' && currentPatient) {
        // Get patient appointments
        const appointments = await apiGet(`/patients/${currentPatient.id}/appointments`);
        
        if (appointments && appointments.length > 0) {
            // Show notifications for recent appointments
            const recentAppointments = appointments.slice(0, 3); // Show max 3 notifications
            
            setTimeout(() => {
                recentAppointments.forEach((appointment, index) => {
                    setTimeout(() => {
                        const strategyType = getStrategyType(currentPatient.notificationContext.strategy);
                        const message = `Anda memiliki appointment dengan Dr. ${appointment.doctor_name} pada ${formatDate(appointment.date)} pukul ${appointment.start_time}. Status: ${appointment.status}`;
                        showNotificationPopup(strategyType, currentPatient.email, message);
                    }, index * 1000); // Stagger notifications
                });
            }, 500);
        } else {
            // Show welcome notification
            setTimeout(() => {
                const strategyType = getStrategyType(currentPatient.notificationContext.strategy);
                showNotificationPopup(strategyType, currentPatient.email, 'Selamat datang! Anda belum memiliki appointment. Silakan booking jadwal konsultasi.');
            }, 500);
        }
    } else if (userType === 'doctor' && currentDoctor) {
        // Get doctor appointments
        const appointments = await apiGet(`/doctors/${currentDoctor.id}/appointments`);
        
        if (appointments && appointments.length > 0) {
            // Show notifications for recent appointments
            const recentAppointments = appointments.slice(0, 3); // Show max 3 notifications
            
            setTimeout(() => {
                recentAppointments.forEach((appointment, index) => {
                    setTimeout(() => {
                        const strategyType = getStrategyType(currentDoctor.notificationContext.strategy);
                        const message = `Anda memiliki appointment dengan pasien ${appointment.patient_name} pada ${formatDate(appointment.date)} pukul ${appointment.start_time}. Status: ${appointment.status}`;
                        showNotificationPopup(strategyType, currentDoctor.name, message);
                    }, index * 1000); // Stagger notifications
                });
            }, 500);
        } else {
            // Show welcome notification
            setTimeout(() => {
                const strategyType = getStrategyType(currentDoctor.notificationContext.strategy);
                showNotificationPopup(strategyType, currentDoctor.name, 'Selamat datang! Anda belum memiliki appointment yang terjadwal.');
            }, 500);
        }
    }
}

function getStrategyType(strategy) {
    if (strategy instanceof EmailNotification) {
        return 'email';
    } else if (strategy instanceof SMSNotification) {
        return 'sms';
    } else if (strategy instanceof WhatsAppNotification) {
        return 'whatsapp';
    }
    return 'email';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

// ==================== API FUNCTIONS ====================
async function apiGet(endpoint) {
    try {
        console.log('Fetching:', `${API_URL}${endpoint}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        const response = await fetch(`${API_URL}${endpoint}`, {
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error('API Error:', response.status, errorData);
            throw new Error(`HTTP ${response.status}: ${errorData.error || 'Network response was not ok'}`);
        }
        const data = await response.json();
        console.log('Response received:', endpoint, data);
        return data;
    } catch (error) {
        if (error.name === 'AbortError') {
            console.error('API Timeout:', endpoint);
            showAlert('Error: Request timeout. Server mungkin lambat atau tidak merespons.', 'error');
        } else {
            console.error('API Error:', endpoint, error);
            showAlert(`Error: ${error.message}`, 'error');
        }
        return null;
    }
}

async function apiPost(endpoint, data) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showAlert('Error connecting to server', 'error');
        return null;
    }
}

async function apiPut(endpoint, data) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showAlert('Error connecting to server', 'error');
        return null;
    }
}

// ==================== PATIENT FUNCTIONS ====================
async function registerPatient(event) {
    event.preventDefault();
    
    const data = {
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        phone: document.getElementById('regPhone').value,
        address: document.getElementById('regAddress').value
    };

    const result = await apiPost('/patients', data);
    
    if (result) {
        showAlert(`✓ Registrasi berhasil! ID Pasien Anda: ${result.id}`, 'success');
        event.target.reset();
        
        setTimeout(() => {
            showSection('loginPatient');
        }, 2000);
    }
}

async function loginPatient(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const patientData = await apiPost('/patients/login', { email, password });
    
    if (patientData && !patientData.error) {
        currentPatient = new Patient(
            patientData.id,
            patientData.name,
            patientData.email,
            patientData.phone,
            patientData.address
        );
        
        document.getElementById('patientName').textContent = currentPatient.name;
        showAlert(`✓ Login berhasil! Selamat datang, ${currentPatient.name}`, 'success');
        
        // Choose notification strategy
        chooseNotificationStrategyPatient();
        
        // Simulate notifications from Observer Pattern
        await showLoginNotifications('patient');
        
        setTimeout(() => {
            showSection('patientDashboard');
        }, 2000);
    } else {
        showAlert('✗ Email atau password salah!', 'error');
    }
}

function chooseNotificationStrategyPatient() {
    const choice = prompt("Pilih metode notifikasi:\n1. Email\n2. SMS\n3. WhatsApp", "1");
    switch(choice) {
        case "2":
            currentPatient.setNotificationStrategy(new SMSNotification());
            break;
        case "3":
            currentPatient.setNotificationStrategy(new WhatsAppNotification());
            break;
        default:
            currentPatient.setNotificationStrategy(new EmailNotification());
    }
    showAlert('✓ Metode notifikasi berhasil diatur!', 'success');
}

function changeNotificationStrategy() {
    chooseNotificationStrategyPatient();
}

function logoutPatient() {
    currentPatient = null;
    showAlert('✓ Logout berhasil!', 'success');
    showSection('patientMenu');
}

async function loadDoctorsList() {
    document.getElementById('doctorList').innerHTML = '<div class="loading">Loading...</div>';
    
    const doctors = await apiGet('/doctors');
    const schedules = await apiGet('/schedules');
    
    if (!doctors || !schedules) return;
    
    let html = '';
    
    for (const doctor of doctors) {
        const doctorSchedules = schedules.filter(s => s.doctor_id === doctor.id && s.is_available === 1);
        
        html += `
            <div class="card">
                <h4>Dr. ${doctor.name}</h4>
                <p><strong>Spesialisasi:</strong> ${doctor.specialization}</p>
                <p><strong>ID:</strong> ${doctor.id}</p>
                <h5 style="margin-top: 15px;">Jadwal Tersedia:</h5>
        `;
        
        if (doctorSchedules.length > 0) {
            doctorSchedules.forEach(schedule => {
                html += `
                    <div class="schedule-item">
                        <strong>[${schedule.id}]</strong> 
                        ${formatDate(schedule.date)} | 
                        ${schedule.start_time} - ${schedule.end_time}
                        <span class="badge badge-success">Tersedia</span>
                    </div>
                `;
            });
        } else {
            html += '<p>Tidak ada jadwal tersedia</p>';
        }
        
        html += '</div>';
    }
    
    document.getElementById('doctorList').innerHTML = html;
    showSection('viewDoctors');
}

async function showBookingSection() {
    document.getElementById('bookingScheduleList').innerHTML = '<div class="loading">Loading...</div>';
    
    const doctors = await apiGet('/doctors');
    const schedules = await apiGet('/schedules');
    
    if (!doctors || !schedules) return;
    
    let html = '';
    
    for (const doctor of doctors) {
        const doctorSchedules = schedules.filter(s => s.doctor_id === doctor.id && s.is_available === 1);
        
        html += `
            <div class="card">
                <h4>Dr. ${doctor.name}</h4>
                <p><strong>Spesialisasi:</strong> ${doctor.specialization}</p>
                <p><strong>ID:</strong> ${doctor.id}</p>
                <h5 style="margin-top: 15px;">Jadwal Tersedia:</h5>
        `;
        
        if (doctorSchedules.length > 0) {
            doctorSchedules.forEach(schedule => {
                html += `
                    <div class="schedule-item">
                        <strong>[${schedule.id}]</strong> 
                        ${formatDate(schedule.date)} | 
                        ${schedule.start_time} - ${schedule.end_time}
                        <span class="badge badge-success">Tersedia</span>
                    </div>
                `;
            });
        } else {
            html += '<p>Tidak ada jadwal tersedia</p>';
        }
        
        html += '</div>';
    }
    
    document.getElementById('bookingScheduleList').innerHTML = html;
    showSection('bookingAppointment');
}

async function bookAppointment(event) {
    event.preventDefault();
    
    const scheduleId = document.getElementById('scheduleId').value;
    const schedule = await apiGet(`/schedules/${scheduleId}`);
    
    if (!schedule) {
        showAlert('✗ Jadwal tidak ditemukan!', 'error');
        return;
    }
    
    if (schedule.is_available === 0) {
        showAlert('✗ Jadwal sudah dipesan oleh pasien lain!', 'error');
        return;
    }
    
    // Create appointment
    const appointmentData = {
        patient_id: currentPatient.id,
        schedule_id: scheduleId
    };
    
    const result = await apiPost('/appointments', appointmentData);
    
    if (!result) return;
    
    // Update schedule availability
    await apiPut(`/schedules/${scheduleId}`, { is_available: 0 });
    
    // Observer Pattern - Create appointment object and notify ONLY the patient
    // Doctor will see notifications when they login, not during booking
    const appointment = new Appointment(result.id, currentPatient.id, scheduleId);
    appointment.attach(currentPatient);
    
    // Get doctor info for the message
    const doctor = await apiGet(`/doctors/${schedule.doctor_id}`);
    
    // Only notify the patient who made the booking
    appointment.notifyObservers(
        `Booking berhasil! Appointment ID: ${result.id} dengan Dr. ${doctor ? doctor.name : 'N/A'} pada ${formatDate(schedule.date)}`
    );
    
    showAlert(`✓ Booking berhasil! ID Appointment: ${result.id}`, 'success');
    event.target.reset();
    
    // Reload schedule list
    showBookingSection();
}

async function viewPatientHistory() {
    document.getElementById('historyList').innerHTML = '<div class="loading">Loading...</div>';
    
    // Use optimized endpoint with JOIN - get appointments with all related data
    const appointments = await apiGet(`/patients/${currentPatient.id}/appointments`);
    const histories = await apiGet(`/histories/patient/${currentPatient.id}`);
    
    if (!appointments) return;
    
    let html = '';
    
    if (appointments.length === 0) {
        html = '<p>Belum ada riwayat booking.</p>';
    } else {
        // Sort appointments by date (newest first) - data already sorted from server
        for (const appointment of appointments) {
            const history = histories ? histories.find(h => h.appointment_id === appointment.id) : null;
            
            const isCompleted = appointment.status === 'Selesai' && history;
            const statusBadge = isCompleted ? 
                '<span class="badge badge-success">Selesai</span>' : 
                '<span class="badge badge-warning">Booked</span>';
            
            html += `
                <div class="card ${isCompleted ? 'completed-appointment' : 'booked-appointment'}">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                        <h4 style="margin: 0;">Appointment ${appointment.id}</h4>
                        ${statusBadge}
                    </div>
                    <p><strong>Tanggal Booking:</strong> ${formatDate(appointment.booking_date)}</p>
                    ${appointment.date ? `<p><strong>Tanggal Konsultasi:</strong> ${formatDate(appointment.date)}</p>` : ''}
                    ${appointment.start_time ? `<p><strong>Waktu:</strong> ${appointment.start_time} - ${appointment.end_time}</p>` : ''}
                    <p><strong>Dokter:</strong> Dr. ${appointment.doctor_name || 'N/A'}</p>
                    ${appointment.specialization ? `<p><strong>Spesialisasi:</strong> ${appointment.specialization}</p>` : ''}
                    <p><strong>Status:</strong> ${appointment.status}</p>
                    
                    ${isCompleted ? `
                        <hr style="margin: 15px 0; border: none; border-top: 2px solid #e0e0e0;">
                        <h5 style="color: #667eea; margin-bottom: 10px;">Hasil Konsultasi:</h5>
                        <p><strong>Tanggal Konsultasi:</strong> ${formatDate(history.consultation_date)}</p>
                        <p><strong>Diagnosis:</strong> ${history.diagnosis}</p>
                        <p><strong>Catatan:</strong> ${history.notes}</p>
                    ` : `
                        <hr style="margin: 15px 0; border: none; border-top: 1px solid #e0e0e0;">
                        <p style="color: #666; font-style: italic;">Konsultasi belum dilaksanakan. Diagnosis dan catatan akan tersedia setelah konsultasi selesai.</p>
                    `}
                </div>
            `;
        }
    }
    
    document.getElementById('historyList').innerHTML = html;
    showSection('patientHistory');
}

// ==================== DOCTOR FUNCTIONS ====================
async function loginDoctor(event) {
    event.preventDefault();
    const id = document.getElementById('doctorLoginId').value;
    
    const doctorData = await apiGet(`/doctors/${id}`);
    
    if (doctorData) {
        currentDoctor = new Doctor(
            doctorData.id,
            doctorData.name,
            doctorData.specialization
        );
        
        document.getElementById('doctorName').textContent = currentDoctor.name;
        showAlert(`✓ Login berhasil! Selamat datang, Dr. ${currentDoctor.name}`, 'success');
        
        // Choose notification strategy
        chooseNotificationStrategyDoctor();
        
        // Simulate notifications from Observer Pattern
        await showLoginNotifications('doctor');
        
        setTimeout(async () => {
            showSection('doctorDashboard');
            await updateDoctorStats();
        }, 2000);
    } else {
        showAlert('✗ ID Dokter tidak ditemukan!', 'error');
    }
}

function chooseNotificationStrategyDoctor() {
    const choice = prompt("Pilih metode notifikasi:\n1. SMS\n2. Email\n3. WhatsApp", "1");
    switch(choice) {
        case "2":
            currentDoctor.setNotificationStrategy(new EmailNotification());
            break;
        case "3":
            currentDoctor.setNotificationStrategy(new WhatsAppNotification());
            break;
        default:
            currentDoctor.setNotificationStrategy(new SMSNotification());
    }
    showAlert('✓ Metode notifikasi berhasil diatur!', 'success');
}

function logoutDoctor() {
    currentDoctor = null;
    showAlert('✓ Logout berhasil!', 'success');
    showSection('doctorMenu');
}

async function updateDoctorStats() {
    const schedules = await apiGet(`/schedules/doctor/${currentDoctor.id}`);
    const appointments = await apiGet('/appointments');
    
    if (!schedules || !appointments) return;
    
    const total = schedules.length;
    const available = schedules.filter(s => s.is_available === 1).length;
    
    const scheduleIds = schedules.map(s => s.id);
    const appointmentCount = appointments.filter(a => scheduleIds.includes(a.schedule_id)).length;
    
    document.getElementById('totalSchedules').textContent = total;
    document.getElementById('availableSchedules').textContent = available;
    document.getElementById('totalAppointments').textContent = appointmentCount;
}

async function addSchedule(event) {
    event.preventDefault();
    
    const data = {
        doctor_id: currentDoctor.id,
        date: document.getElementById('scheduleDate').value,
        start_time: document.getElementById('scheduleStart').value,
        end_time: document.getElementById('scheduleEnd').value
    };
    
    const result = await apiPost('/schedules', data);
    
    if (result) {
        showAlert(`✓ Jadwal berhasil ditambahkan! ID: ${result.id}`, 'success');
        event.target.reset();
        await updateDoctorStats();
    }
}

async function viewDoctorSchedule() {
    document.getElementById('doctorScheduleList').innerHTML = '<div class="loading">Loading...</div>';
    
    const schedules = await apiGet(`/schedules/doctor/${currentDoctor.id}`);
    
    if (!schedules) return;
    
    let html = '';
    
    if (schedules.length === 0) {
        html = '<p>Belum ada jadwal.</p>';
    } else {
        schedules.forEach(schedule => {
            const status = schedule.is_available === 1 ? 'Tersedia' : 'Terpesan';
            const badgeClass = schedule.is_available === 1 ? 'badge-success' : 'badge-danger';
            const itemClass = schedule.is_available === 1 ? '' : 'booked';
            
            html += `
                <div class="schedule-item ${itemClass}">
                    <strong>[${schedule.id}]</strong> 
                    ${formatDate(schedule.date)} | 
                    ${schedule.start_time} - ${schedule.end_time}
                    <span class="badge ${badgeClass}">${status}</span>
                </div>
            `;
        });
    }
    
    document.getElementById('doctorScheduleList').innerHTML = html;
    showSection('doctorScheduleView');
}

async function viewDoctorAppointments() {
    document.getElementById('doctorAppointmentsList').innerHTML = '<div class="loading">Loading...</div>';
    
    const appointments = await apiGet('/appointments');
    const schedules = await apiGet(`/schedules/doctor/${currentDoctor.id}`);
    const patients = await apiGet('/patients');
    
    if (!appointments || !schedules || !patients) return;
    
    const scheduleIds = schedules.map(s => s.id);
    const doctorAppointments = appointments.filter(a => scheduleIds.includes(a.schedule_id));
    
    let html = '';
    
    if (doctorAppointments.length === 0) {
        html = '<p>Belum ada appointment.</p>';
    } else {
        for (const app of doctorAppointments) {
            const schedule = schedules.find(s => s.id === app.schedule_id);
            const patient = patients.find(p => p.id === app.patient_id);
            const badgeClass = app.status === 'Booked' ? 'badge-warning' : 'badge-success';
            
            html += `
                <div class="card">
                    <p><strong>ID Appointment:</strong> ${app.id}</p>
                    <p><strong>Pasien:</strong> ${patient ? patient.name : 'N/A'}</p>
                    <p><strong>Tanggal:</strong> ${formatDate(schedule.date)}</p>
                    <p><strong>Waktu:</strong> ${schedule.start_time} - ${schedule.end_time}</p>
                    <p><strong>Status:</strong> <span class="badge ${badgeClass}">${app.status}</span></p>
                </div>
            `;
        }
    }
    
    document.getElementById('doctorAppointmentsList').innerHTML = html;
    showSection('doctorAppointmentsView');
}

async function completeConsultation(event) {
    event.preventDefault();
    
    const appointmentId = document.getElementById('appointmentId').value;
    const diagnosis = document.getElementById('diagnosis').value;
    const notes = document.getElementById('notes').value;
    
    const appointment = await apiGet(`/appointments/${appointmentId}`);
    
    if (!appointment) {
        showAlert('✗ Appointment tidak ditemukan!', 'error');
        return;
    }
    
    const schedule = await apiGet(`/schedules/${appointment.schedule_id}`);
    
    if (!schedule || schedule.doctor_id !== currentDoctor.id) {
        showAlert('✗ Appointment ini bukan milik Anda!', 'error');
        return;
    }
    
    // Create consultation history
    const historyData = {
        appointment_id: appointmentId,
        diagnosis: diagnosis,
        notes: notes
    };
    
    const result = await apiPost('/histories', historyData);
    
    if (!result) return;
    
    // Update appointment status
    await apiPut(`/appointments/${appointmentId}`, { status: 'Selesai' });
    
    // Observer Pattern - Notify ONLY the patient
    // Doctor doesn't need notification since they are the one completing the consultation
    const appointmentObj = new Appointment(appointment.id, appointment.patient_id, appointment.schedule_id);
    
    const patient = await apiGet(`/patients/${appointment.patient_id}`);
    if (patient) {
        const patientObj = new Patient(patient.id, patient.name, patient.email, patient.phone, patient.address);
        appointmentObj.attach(patientObj);
        // Only notify the patient about the completed consultation
        appointmentObj.setStatus("Selesai");
    }
    
    showAlert(`✓ Konsultasi berhasil diselesaikan! ID Riwayat: ${result.id}`, 'success');
    event.target.reset();
    await updateDoctorStats();
}


// ==================== ADMIN FUNCTIONS ====================
async function loginAdmin(event) {
    event.preventDefault();
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    
    const adminData = await apiPost('/admins/login', { username, password });
    
    if (adminData && !adminData.error) {
        currentAdmin = adminData;
        document.getElementById('adminName').textContent = currentAdmin.name;
        showAlert(`✓ Login berhasil! Selamat datang, ${currentAdmin.name}`, 'success');
        
        setTimeout(() => {
            showSection('adminDashboard');
        }, 1500);
    } else {
        showAlert('✗ Username atau password salah!', 'error');
    }
}

function logoutAdmin() {
    currentAdmin = null;
    showAlert('✓ Logout berhasil!', 'success');
    showSection('mainMenu');
}

// ==================== ADMIN CRUD - PATIENTS ====================
async function loadAdminPatients() {
    document.getElementById('adminPatientsList').innerHTML = '<div class="loading">Loading...</div>';
    showSection('adminPatients');
    
    try {
        console.log('Loading patients...');
        const patients = await apiGet('/patients');
        console.log('Patients loaded:', patients);
        
        if (patients === null || patients === undefined) {
            document.getElementById('adminPatientsList').innerHTML = '<p style="color: red;">Error: Tidak dapat memuat data pasien. Pastikan server berjalan.</p>';
            return;
        }
        
        let html = '';
        
        if (!Array.isArray(patients)) {
            document.getElementById('adminPatientsList').innerHTML = '<p style="color: red;">Error: Format data tidak valid.</p>';
            return;
        }
        
        if (patients.length === 0) {
            html = '<p>Belum ada pasien terdaftar.</p>';
        } else {
            patients.forEach(patient => {
                // Escape quotes untuk onclick
                const safeName = (patient.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                const safeId = (patient.id || '').replace(/'/g, "\\'");
                
                html += `
                    <div class="card" style="margin-bottom: 15px;">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <h4>${patient.name || 'N/A'}</h4>
                                <p><strong>ID:</strong> ${patient.id || 'N/A'}</p>
                                <p><strong>Email:</strong> ${patient.email || 'N/A'}</p>
                                <p><strong>Telepon:</strong> ${patient.phone || 'N/A'}</p>
                                <p><strong>Alamat:</strong> ${patient.address || 'N/A'}</p>
                            </div>
                            <div>
                                <button class="btn btn-secondary" onclick="showEditPatient('${safeId}')" style="margin-right: 10px;">✏️ Edit</button>
                                <button class="btn btn-danger" onclick="adminDeletePatient('${safeId}', '${safeName}')">🗑️ Hapus</button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        document.getElementById('adminPatientsList').innerHTML = html;
    } catch (error) {
        console.error('Error loading patients:', error);
        document.getElementById('adminPatientsList').innerHTML = '<p style="color: red;">Error: ' + (error.message || 'Tidak dapat memuat data pasien') + '</p>';
    }
}

async function showEditPatient(patientId) {
    const patient = await apiGet(`/patients/${patientId}`);
    if (!patient) return;
    
    const html = `
        <div class="card">
            <h3>✏️ Edit Pasien</h3>
            <form id="editPatientForm" onsubmit="adminUpdatePatient(event, '${patientId}')">
                <div class="form-group">
                    <label>Nama:</label>
                    <input type="text" id="editPatientName" value="${patient.name}" required>
                </div>
                <div class="form-group">
                    <label>Email:</label>
                    <input type="email" id="editPatientEmail" value="${patient.email}" required>
                </div>
                <div class="form-group">
                    <label>Telepon:</label>
                    <input type="tel" id="editPatientPhone" value="${patient.phone}" required>
                </div>
                <div class="form-group">
                    <label>Alamat:</label>
                    <textarea id="editPatientAddress" rows="3" required>${patient.address}</textarea>
                </div>
                <div class="form-group">
                    <label>Password Baru (kosongkan jika tidak ingin mengubah):</label>
                    <input type="password" id="editPatientPassword" minlength="6">
                </div>
                <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
                <button type="button" class="btn btn-secondary" onclick="loadAdminPatients()">Batal</button>
            </form>
        </div>
    `;
    
    document.getElementById('adminPatientsList').innerHTML = html;
}

async function adminUpdatePatient(event, patientId) {
    event.preventDefault();
    
    const data = {
        name: document.getElementById('editPatientName').value,
        email: document.getElementById('editPatientEmail').value,
        phone: document.getElementById('editPatientPhone').value,
        address: document.getElementById('editPatientAddress').value
    };
    
    const password = document.getElementById('editPatientPassword').value;
    if (password) {
        data.password = password;
    }
    
    const result = await apiPut(`/admin/patients/${patientId}`, data);
    
    if (result && result.success) {
        showAlert('✓ Data pasien berhasil diperbarui!', 'success');
        setTimeout(() => {
            loadAdminPatients();
        }, 1000);
    }
}

async function adminDeletePatient(patientId, patientName) {
    if (!confirm(`Apakah Anda yakin ingin menghapus pasien "${patientName}"?`)) {
        return;
    }
    
    const result = await apiDelete(`/admin/patients/${patientId}`);
    
    if (result && result.success) {
        showAlert('✓ Pasien berhasil dihapus!', 'success');
        loadAdminPatients();
    }
}

// ==================== ADMIN CRUD - DOCTORS ====================
async function loadAdminDoctors() {
    document.getElementById('adminDoctorsList').innerHTML = '<div class="loading">Loading...</div>';
    showSection('adminDoctors');
    
    try {
        console.log('Loading doctors...');
        const doctors = await apiGet('/doctors');
        console.log('Doctors loaded:', doctors);
        
        if (doctors === null || doctors === undefined) {
            document.getElementById('adminDoctorsList').innerHTML = '<p style="color: red;">Error: Tidak dapat memuat data dokter. Pastikan server berjalan.</p>';
            return;
        }
        
        let html = '';
        
        if (!Array.isArray(doctors)) {
            document.getElementById('adminDoctorsList').innerHTML = '<p style="color: red;">Error: Format data tidak valid.</p>';
            return;
        }
        
        if (doctors.length === 0) {
            html = '<p>Belum ada dokter terdaftar.</p>';
        } else {
            doctors.forEach(doctor => {
                const safeName = (doctor.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                const safeId = (doctor.id || '').replace(/'/g, "\\'");
                
                html += `
                    <div class="card" style="margin-bottom: 15px;">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <h4>Dr. ${doctor.name || 'N/A'}</h4>
                                <p><strong>ID:</strong> ${doctor.id || 'N/A'}</p>
                                <p><strong>Spesialisasi:</strong> ${doctor.specialization || 'N/A'}</p>
                            </div>
                            <div>
                                <button class="btn btn-secondary" onclick="showEditDoctor('${safeId}')" style="margin-right: 10px;">✏️ Edit</button>
                                <button class="btn btn-danger" onclick="adminDeleteDoctor('${safeId}', '${safeName}')">🗑️ Hapus</button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        document.getElementById('adminDoctorsList').innerHTML = html;
    } catch (error) {
        console.error('Error loading doctors:', error);
        document.getElementById('adminDoctorsList').innerHTML = '<p style="color: red;">Error: ' + (error.message || 'Tidak dapat memuat data dokter') + '</p>';
    }
}

async function showEditDoctor(doctorId) {
    const doctor = await apiGet(`/doctors/${doctorId}`);
    if (!doctor) return;
    
    const html = `
        <div class="card">
            <h3>✏️ Edit Dokter</h3>
            <form id="editDoctorForm" onsubmit="adminUpdateDoctor(event, '${doctorId}')">
                <div class="form-group">
                    <label>Nama:</label>
                    <input type="text" id="editDoctorName" value="${doctor.name}" required>
                </div>
                <div class="form-group">
                    <label>Spesialisasi:</label>
                    <input type="text" id="editDoctorSpecialization" value="${doctor.specialization}" required>
                </div>
                <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
                <button type="button" class="btn btn-secondary" onclick="loadAdminDoctors()">Batal</button>
            </form>
        </div>
    `;
    
    document.getElementById('adminDoctorsList').innerHTML = html;
}

async function adminAddDoctor(event) {
    event.preventDefault();
    
    const data = {
        name: document.getElementById('adminDoctorName').value,
        specialization: document.getElementById('adminDoctorSpecialization').value
    };
    
    const result = await apiPost('/admin/doctors', data);
    
    if (result) {
        showAlert(`✓ Dokter berhasil ditambahkan! ID: ${result.id}`, 'success');
        event.target.reset();
        setTimeout(() => {
            loadAdminDoctors();
        }, 1000);
    }
}

async function adminUpdateDoctor(event, doctorId) {
    event.preventDefault();
    
    const data = {
        name: document.getElementById('editDoctorName').value,
        specialization: document.getElementById('editDoctorSpecialization').value
    };
    
    const result = await apiPut(`/admin/doctors/${doctorId}`, data);
    
    if (result && result.success) {
        showAlert('✓ Data dokter berhasil diperbarui!', 'success');
        setTimeout(() => {
            loadAdminDoctors();
        }, 1000);
    }
}

async function adminDeleteDoctor(doctorId, doctorName) {
    if (!confirm(`Apakah Anda yakin ingin menghapus dokter "${doctorName}"?`)) {
        return;
    }
    
    const result = await apiDelete(`/admin/doctors/${doctorId}`);
    
    if (result && result.success) {
        showAlert('✓ Dokter berhasil dihapus!', 'success');
        loadAdminDoctors();
    }
}

// ==================== ADMIN CRUD - SCHEDULES ====================
async function loadAdminSchedules() {
    document.getElementById('adminSchedulesList').innerHTML = '<div class="loading">Loading...</div>';
    showSection('adminSchedules');
    
    try {
        console.log('Loading schedules...');
        const schedules = await apiGet('/schedules');
        const doctors = await apiGet('/doctors');
        console.log('Schedules loaded:', schedules, 'Doctors loaded:', doctors);
        
        if (schedules === null || schedules === undefined || doctors === null || doctors === undefined) {
            document.getElementById('adminSchedulesList').innerHTML = '<p style="color: red;">Error: Tidak dapat memuat data jadwal. Pastikan server berjalan.</p>';
            return;
        }
        
        let html = '';
        
        if (!Array.isArray(schedules)) {
            document.getElementById('adminSchedulesList').innerHTML = '<p style="color: red;">Error: Format data tidak valid.</p>';
            return;
        }
        
        if (schedules.length === 0) {
            html = '<p>Belum ada jadwal.</p>';
        } else {
            schedules.forEach(schedule => {
                const doctor = Array.isArray(doctors) ? doctors.find(d => d.id === schedule.doctor_id) : null;
                const status = schedule.is_available === 1 ? 'Tersedia' : 'Terpesan';
                const badgeClass = schedule.is_available === 1 ? 'badge-success' : 'badge-danger';
                const safeId = (schedule.id || '').replace(/'/g, "\\'");
                
                html += `
                    <div class="card" style="margin-bottom: 15px;">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <h4>Jadwal ${schedule.id || 'N/A'}</h4>
                                <p><strong>Dokter:</strong> Dr. ${doctor ? doctor.name : 'N/A'}</p>
                                <p><strong>Tanggal:</strong> ${schedule.date ? formatDate(schedule.date) : 'N/A'}</p>
                                <p><strong>Waktu:</strong> ${schedule.start_time || 'N/A'} - ${schedule.end_time || 'N/A'}</p>
                                <p><strong>Status:</strong> <span class="badge ${badgeClass}">${status}</span></p>
                            </div>
                            <div>
                                <button class="btn btn-danger" onclick="adminDeleteSchedule('${safeId}')">🗑️ Hapus</button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        document.getElementById('adminSchedulesList').innerHTML = html;
    } catch (error) {
        console.error('Error loading schedules:', error);
        document.getElementById('adminSchedulesList').innerHTML = '<p style="color: red;">Error: ' + (error.message || 'Tidak dapat memuat data jadwal') + '</p>';
    }
}

async function adminAddSchedule(event) {
    event.preventDefault();
    
    const data = {
        doctor_id: document.getElementById('adminScheduleDoctorId').value,
        date: document.getElementById('adminScheduleDate').value,
        start_time: document.getElementById('adminScheduleStart').value,
        end_time: document.getElementById('adminScheduleEnd').value
    };
    
    const result = await apiPost('/schedules', data);
    
    if (result) {
        showAlert(`✓ Jadwal berhasil ditambahkan! ID: ${result.id}`, 'success');
        event.target.reset();
        setTimeout(() => {
            loadAdminSchedules();
        }, 1000);
    }
}

// Load doctors when entering add schedule page
function showAdminAddSchedule() {
    showSection('adminAddSchedule');
    // Load doctors into select
    apiGet('/doctors').then(doctors => {
        const select = document.getElementById('adminScheduleDoctorId');
        select.innerHTML = '<option value="">-- Pilih Dokter --</option>';
        doctors.forEach(doctor => {
            select.innerHTML += `<option value="${doctor.id}">Dr. ${doctor.name} - ${doctor.specialization}</option>`;
        });
    });
}

async function adminDeleteSchedule(scheduleId) {
    if (!confirm('Apakah Anda yakin ingin menghapus jadwal ini?')) {
        return;
    }
    
    const result = await apiDelete(`/admin/schedules/${scheduleId}`);
    
    if (result && result.success) {
        showAlert('✓ Jadwal berhasil dihapus!', 'success');
        loadAdminSchedules();
    }
}

// ==================== ADMIN CRUD - APPOINTMENTS ====================
async function loadAdminAppointments() {
    document.getElementById('adminAppointmentsList').innerHTML = '<div class="loading">Loading...</div>';
    
    // Read directly from database like before - separate queries
    const appointments = await apiGet('/appointments');
    const schedules = await apiGet('/schedules');
    const doctors = await apiGet('/doctors');
    const patients = await apiGet('/patients');
    
    if (!appointments || !schedules || !doctors || !patients) {
        document.getElementById('adminAppointmentsList').innerHTML = '<p style="color: red;">Error: Tidak dapat memuat data.</p>';
        return;
    }
    
    let html = '';
    
    if (appointments.length === 0) {
        html = '<p>Belum ada appointment.</p>';
    } else {
        appointments.forEach(appointment => {
            const schedule = schedules.find(s => s.id === appointment.schedule_id);
            const doctor = schedule ? doctors.find(d => d.id === schedule.doctor_id) : null;
            const patient = patients.find(p => p.id === appointment.patient_id);
            const badgeClass = appointment.status === 'Booked' ? 'badge-warning' : 'badge-success';
            
            html += `
                <div class="card" style="margin-bottom: 15px;">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div style="flex: 1;">
                            <h4>Appointment ${appointment.id}</h4>
                            <p><strong>Pasien:</strong> ${patient ? patient.name : 'N/A'}</p>
                            <p><strong>Dokter:</strong> Dr. ${doctor ? doctor.name : 'N/A'}</p>
                            ${schedule ? `<p><strong>Tanggal:</strong> ${formatDate(schedule.date)}</p>` : ''}
                            ${schedule ? `<p><strong>Waktu:</strong> ${schedule.start_time} - ${schedule.end_time}</p>` : ''}
                            <p><strong>Status:</strong> <span class="badge ${badgeClass}">${appointment.status}</span></p>
                            <p><strong>Tanggal Booking:</strong> ${formatDate(appointment.booking_date)}</p>
                        </div>
                        <div>
                            <button class="btn btn-danger" onclick="adminDeleteAppointment('${appointment.id}')">🗑️ Hapus</button>
                        </div>
                    </div>
                </div>
            `;
        });
    }
    
    document.getElementById('adminAppointmentsList').innerHTML = html;
    showSection('adminAppointments');
}

async function adminDeleteAppointment(appointmentId) {
    if (!confirm('Apakah Anda yakin ingin menghapus appointment ini? Jadwal akan kembali tersedia.')) {
        return;
    }
    
    const result = await apiDelete(`/admin/appointments/${appointmentId}`);
    
    if (result && result.success) {
        showAlert('✓ Appointment berhasil dihapus!', 'success');
        loadAdminAppointments();
    }
}

// ==================== ADMIN CRUD - HISTORIES ====================
async function loadAdminHistories() {
    document.getElementById('adminHistoriesList').innerHTML = '<div class="loading">Loading...</div>';
    
    // Read directly from database like before - separate queries
    const histories = await apiGet('/histories');
    const appointments = await apiGet('/appointments');
    const schedules = await apiGet('/schedules');
    const doctors = await apiGet('/doctors');
    const patients = await apiGet('/patients');
    
    if (!histories || !appointments || !schedules || !doctors || !patients) {
        document.getElementById('adminHistoriesList').innerHTML = '<p style="color: red;">Error: Tidak dapat memuat data.</p>';
        return;
    }
    
    let html = '';
    
    if (histories.length === 0) {
        html = '<p>Belum ada riwayat konsultasi.</p>';
    } else {
        histories.forEach(history => {
            const appointment = appointments.find(a => a.id === history.appointment_id);
            const schedule = appointment ? schedules.find(s => s.id === appointment.schedule_id) : null;
            const doctor = schedule ? doctors.find(d => d.id === schedule.doctor_id) : null;
            const patient = appointment ? patients.find(p => p.id === appointment.patient_id) : null;
            
            html += `
                <div class="card" style="margin-bottom: 15px;">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div style="flex: 1;">
                            <h4>Riwayat ${history.id}</h4>
                            <p><strong>Pasien:</strong> ${patient ? patient.name : 'N/A'}</p>
                            <p><strong>Dokter:</strong> Dr. ${doctor ? doctor.name : 'N/A'}</p>
                            <p><strong>Tanggal Konsultasi:</strong> ${formatDate(history.consultation_date)}</p>
                            <p><strong>Diagnosis:</strong> ${history.diagnosis}</p>
                            <p><strong>Catatan:</strong> ${history.notes}</p>
                        </div>
                        <div>
                            <button class="btn btn-secondary" onclick="showEditHistory('${history.id}')" style="margin-right: 10px;">✏️ Edit</button>
                            <button class="btn btn-danger" onclick="adminDeleteHistory('${history.id}')">🗑️ Hapus</button>
                        </div>
                    </div>
                </div>
            `;
        });
    }
    
    document.getElementById('adminHistoriesList').innerHTML = html;
    showSection('adminHistories');
}

async function showEditHistory(historyId) {
    // Read directly from database
    const histories = await apiGet('/histories');
    const history = histories ? histories.find(h => h.id === historyId) : null;
    if (!history) return;
    
    const html = `
        <div class="card">
            <h3>✏️ Edit Riwayat Konsultasi</h3>
            <form id="editHistoryForm" onsubmit="adminUpdateHistory(event, '${historyId}')">
                <div class="form-group">
                    <label>Diagnosis:</label>
                    <input type="text" id="editHistoryDiagnosis" value="${history.diagnosis}" required>
                </div>
                <div class="form-group">
                    <label>Catatan:</label>
                    <textarea id="editHistoryNotes" rows="4" required>${history.notes}</textarea>
                </div>
                <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
                <button type="button" class="btn btn-secondary" onclick="loadAdminHistories()">Batal</button>
            </form>
        </div>
    `;
    
    document.getElementById('adminHistoriesList').innerHTML = html;
}

async function adminUpdateHistory(event, historyId) {
    event.preventDefault();
    
    const data = {
        diagnosis: document.getElementById('editHistoryDiagnosis').value,
        notes: document.getElementById('editHistoryNotes').value
    };
    
    const result = await apiPut(`/admin/histories/${historyId}`, data);
    
    if (result && result.success) {
        showAlert('✓ Riwayat konsultasi berhasil diperbarui!', 'success');
        setTimeout(() => {
            loadAdminHistories();
        }, 1000);
    }
}

async function adminDeleteHistory(historyId) {
    if (!confirm('Apakah Anda yakin ingin menghapus riwayat konsultasi ini?')) {
        return;
    }
    
    const result = await apiDelete(`/admin/histories/${historyId}`);
    
    if (result && result.success) {
        showAlert('✓ Riwayat konsultasi berhasil dihapus!', 'success');
        loadAdminHistories();
    }
}

// ==================== API HELPER FUNCTIONS ====================
async function apiDelete(endpoint) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        });
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showAlert('Error connecting to server', 'error');
        return null;
    }
}

// ==================== INITIALIZATION ====================
window.onload = async function() {
    console.log("=".repeat(50));
    console.log("SISTEM PENJADWALAN DOKTER");
    console.log("Design Patterns: Singleton, Factory, Strategy, Observer");
    console.log("Database: SQLite (database.db)");
    console.log("=".repeat(50));
    
    // Check server connection
    try {
        const response = await fetch(`${API_URL}/doctors`);
        if (response.ok) {
            document.getElementById('dbStatus').textContent = 'Connected ✓';
            document.getElementById('dbStatus').style.color = '#4CAF50';
        } else {
            throw new Error('Server not responding');
        }
    } catch (error) {
        document.getElementById('dbStatus').textContent = 'Disconnected ✗';
        document.getElementById('dbStatus').style.color = '#f44336';
        showAlert('⚠️ Server tidak terhubung! Pastikan Node.js server sudah berjalan.', 'error');
    }
};