// ============================================
// NEXO - DIGITAL MARKETING MEDIA MANAGER
// ULTIMATE VERSION with LOGIN SOUND + FINAL DATE
// ============================================

const SUPABASE_URL = 'https://yimsljgwrmhvqxnqcxox.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlpbXNsamd3cm1odnF4bnFjeG94Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc1MzgyNDEsImV4cCI6MjA4MzExNDI0MX0.v34zVO9nOxZTyTCAgya0ccl2wvvg83oLheQ3U5wUtS0';

const RANGERS = {
    'Aswin': 'aswin',
    'Akbar': 'akbar',
    'Santhosh': 'santhosh'
};

let supabaseClient;
let clients = [];
let contents = [];
let currentView = 'dashboard';
let currentMonth = new Date();
let selectedContent = null;
let lastReminderCheck = -1;
let currentUser = null;

// ============================================
// HELPER FUNCTIONS FOR NOTES DATA
// ============================================

function parseNotesData(notes) {
    if (!notes) return { text: '', reminderDays: 1, finalDate: null };

    try {
        const parsed = JSON.parse(notes);
        return {
            text: parsed.text || '',
            reminderDays: parsed.reminderDays || 1,
            finalDate: parsed.finalDate || null
        };
    } catch {
        return { text: notes, reminderDays: 1, finalDate: null };
    }
}

function createNotesData(text, reminderDays, finalDate) {
    return JSON.stringify({
        text: text || '',
        reminderDays: reminderDays || 1,
        finalDate: finalDate || null
    });
}

// ============================================
// AUTHENTICATION
// ============================================

function checkAuth() {
    const savedUser = localStorage.getItem('nexo_ranger');
    if (savedUser) {
        currentUser = savedUser;
        showApp();
        return true;
    }
    return false;
}

function togglePassword() {
    const input = document.getElementById('passwordInput');
    const icon = document.querySelector('.toggle-password i');
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function showApp() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appContainer').style.display = 'flex';
    document.getElementById('userName').textContent = `Ranger ${currentUser}`;
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('nexo_ranger');
        location.reload();
    }
}

function playNotificationSound() {
    const audio = document.getElementById('notificationSound');
    if (audio) {
        audio.play().catch(e => console.log('Audio playback:', e));
    }
}

function playLoginSound() {
    const audio = document.getElementById('loginSound');
    if (audio) {
        audio.play().catch(e => console.log('Login sound:', e));
    }
}

// ============================================
// THEME TOGGLE
// ============================================

function initTheme() {
    const savedTheme = localStorage.getItem('nexo_theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-mode');
    } else {
        document.body.classList.add('dark-mode');
    }
    updateThemeButton();
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('nexo_theme', isDark ? 'dark' : 'light');
    updateThemeButton();
}

function updateThemeButton() {
    const btn = document.getElementById('themeToggle');
    const isDark = document.body.classList.contains('dark-mode');
    btn.innerHTML = `<i class="fas fa-${isDark ? 'sun' : 'moon'}"></i><span>${isDark ? 'Light' : 'Dark'} Mode</span>`;
}

// ============================================
// INITIALIZATION
// ============================================

function initSupabase() {
    try {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        console.log('✅ Supabase initialized');
        return true;
    } catch (error) {
        console.error('❌ Supabase error:', error);
        return false;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 NEXO Manager Starting...');
    console.log('📅 Current Date:', new Date().toISOString().split('T')[0]);
    initTheme();

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const ranger = document.getElementById('rangerSelect').value;
        const password = document.getElementById('passwordInput').value;
        const errorDiv = document.getElementById('loginError');

        console.log('🔐 Login attempt:', ranger);

        if (RANGERS[ranger] === password) {
            console.log('✅ Login successful!');

            // Play login sound
            playLoginSound();

            localStorage.setItem('nexo_ranger', ranger);
            currentUser = ranger;
            errorDiv.classList.remove('show');
            showApp();

            if (initSupabase()) {
                await loadClients();
                await loadContent();
                initNavigation();
                initEventListeners();
                renderDashboard();
                startReminderCheck();
            }
        } else {
            console.log('❌ Login failed');
            errorDiv.textContent = '❌ Invalid credentials!';
            errorDiv.classList.add('show');
        }
    });

    if (checkAuth()) {
        if (initSupabase()) {
            await loadClients();
            await loadContent();
            initNavigation();
            initEventListeners();
            renderDashboard();
            startReminderCheck();
        }
    }
});

// ============================================
// DATABASE OPERATIONS
// ============================================

async function loadClients() {
    try {
        const { data, error } = await supabaseClient
            .from('clients')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) throw error;
        clients = data || [];
        console.log('✅ Loaded clients:', clients.length);
        updateClientFilters();
    } catch (error) {
        console.error('❌ Error loading clients:', error);
    }
}

async function saveClient(clientData) {
    try {
        if (clientData.id) {
            const { error } = await supabaseClient
                .from('clients')
                .update(clientData)
                .eq('id', clientData.id);
            if (error) throw error;
        } else {
            const { error } = await supabaseClient
                .from('clients')
                .insert([clientData]);
            if (error) throw error;
        }
        await loadClients();
        closeModal('clientModal');
        renderCurrentView();
    } catch (error) {
        console.error('❌ Error saving client:', error);
        alert('Error: ' + error.message);
    }
}

async function deleteClient(id) {
    if (!confirm('Delete this client?')) return;
    try {
        const { error } = await supabaseClient
            .from('clients')
            .delete()
            .eq('id', id);
        if (error) throw error;
        await loadClients();
        renderCurrentView();
    } catch (error) {
        console.error('❌ Error deleting client:', error);
    }
}

async function loadContent() {
    try {
        const { data, error } = await supabaseClient
            .from('content')
            .select('*')
            .order('scheduled_date', { ascending: true });

        if (error) throw error;

        contents = (data || []).map(c => {
            const notesData = parseNotesData(c.notes);
            return {
                ...c,
                reminderDays: notesData.reminderDays,
                reminderFinalDate: notesData.finalDate,
                notesText: notesData.text
            };
        });

        console.log('✅ Loaded content:', contents.length);
        console.log('📋 Content data:', contents.map(c => ({
            id: c.id,
            name: c.video_name,
            date: c.scheduled_date,
            reminderDays: c.reminderDays,
            finalDate: c.reminderFinalDate,
            sent: c.notification_sent
        })));

        updateReminderCount();
    } catch (error) {
        console.error('❌ Error loading content:', error);
    }
}

async function saveContent(contentData) {
    try {
        const notesJSON = createNotesData(
            contentData.notesText, 
            contentData.reminderDays,
            contentData.reminderFinalDate
        );

        const cleanData = {
            client_id: contentData.client_id,
            video_name: contentData.video_name,
            strategy: contentData.strategy,
            scheduled_date: contentData.scheduled_date,
            status: contentData.status,
            notification_sent: contentData.notification_sent || false,
            notes: notesJSON
        };

        if (contentData.id) {
            cleanData.id = contentData.id;
            const { error } = await supabaseClient
                .from('content')
                .update(cleanData)
                .eq('id', contentData.id);
            if (error) throw error;
        } else {
            const { error } = await supabaseClient
                .from('content')
                .insert([cleanData]);
            if (error) throw error;
        }

        console.log('✅ Content saved successfully');
        await loadContent();
        closeModal('contentModal');
        renderCurrentView();
    } catch (error) {
        console.error('❌ Error saving content:', error);
        alert('Error: ' + error.message);
    }
}

async function deleteContent(id) {
    if (!confirm('Delete this content?')) return;
    try {
        const { error } = await supabaseClient
            .from('content')
            .delete()
            .eq('id', id);
        if (error) throw error;
        await loadContent();
        renderCurrentView();
    } catch (error) {
        console.error('❌ Error deleting content:', error);
    }
}

// ============================================
// NAVIGATION
// ============================================

function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(item.dataset.view);
        });
    });
}

function switchView(view) {
    currentView = view;

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === view);
    });

    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(view + 'View').classList.add('active');

    const titles = {
        dashboard: 'Dashboard',
        calendar: 'Content Calendar',
        clients: 'Client Management',
        content: 'All Content',
        reminders: 'Active Reminders'
    };
    document.getElementById('pageTitle').textContent = titles[view];

    renderCurrentView();
}

function renderCurrentView() {
    switch(currentView) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'calendar':
            renderCalendar();
            break;
        case 'clients':
            renderClients();
            break;
        case 'content':
            renderContentList();
            break;
        case 'reminders':
            renderReminders();
            break;
    }
}

// ============================================
// REMINDER CHECKING WITH FINAL DATE
// ============================================

function isReminderDue(content) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const schedDate = new Date(content.scheduled_date);
    schedDate.setHours(0, 0, 0, 0);

    // Calculate reminder start date
    const daysBefore = content.reminderDays || 1;
    const reminderStartDate = new Date(schedDate);
    reminderStartDate.setDate(reminderStartDate.getDate() - daysBefore);
    reminderStartDate.setHours(0, 0, 0, 0);

    // Determine final date (either custom or posting date)
    let finalDate = schedDate;
    if (content.reminderFinalDate) {
        finalDate = new Date(content.reminderFinalDate);
        finalDate.setHours(0, 0, 0, 0);
    }

    const isDue = !content.notification_sent && 
                  today >= reminderStartDate && 
                  today <= finalDate && 
                  content.status !== 'nexo_posted';

    return isDue;
}

function getDaysUntilDue(content) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const schedDate = new Date(content.scheduled_date);
    schedDate.setHours(0, 0, 0, 0);

    const diff = schedDate - today;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
// ============================================
// DASHBOARD
// ============================================

function renderDashboard() {
    const total = contents.length;
    const posted = contents.filter(c => c.status === 'nexo_posted').length;
    const pending = contents.filter(c => c.status !== 'nexo_posted').length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const overdue = contents.filter(c => {
        const date = new Date(c.scheduled_date);
        date.setHours(0, 0, 0, 0);
        return date < today && c.status !== 'nexo_posted';
    }).length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statPosted').textContent = posted;
    document.getElementById('statPending').textContent = pending;
    document.getElementById('statOverdue').textContent = overdue;

    const weekLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcoming = contents
        .filter(c => {
            const date = new Date(c.scheduled_date);
            date.setHours(0, 0, 0, 0);
            return date >= today && date <= weekLater;
        })
        .slice(0, 5);

    const upcomingHTML = upcoming.length > 0 ? upcoming.map(item => {
        const client = clients.find(c => c.id === item.client_id);
        const isUrgent = isReminderDue(item);
        const daysLeft = getDaysUntilDue(item);

        return `
            <div class="upcoming-item ${isUrgent ? 'urgent blink-urgent' : ''}" onclick="showContentDetail(${item.id})">
                <div class="upcoming-info">
                    <h4>${item.video_name}</h4>
                    <p>${client ? client.name : 'Unknown'} • ${formatStatus(item.status)}</p>
                    ${isUrgent ? `<p style="color: var(--danger); font-weight: 600;">⚠️ REMINDER ACTIVE!</p>` : ''}
                </div>
                <div class="upcoming-date">
                    <div class="date">${formatDate(item.scheduled_date)}</div>
                    <div class="date" style="font-size: 12px;">${daysLeft === 0 ? 'TODAY' : daysLeft === 1 ? 'Tomorrow' : daysLeft + ' days'}</div>
                    <span class="status-badge status-${item.status} ${isUrgent ? 'blinking' : ''}">${formatStatus(item.status)}</span>
                </div>
            </div>
        `;
    }).join('') : '<div class="empty-state"><p>No upcoming content</p></div>';

    document.getElementById('upcomingList').innerHTML = upcomingHTML;

    const clientOverviewHTML = clients.map(client => {
        const clientContent = contents.filter(c => c.client_id === client.id);
        const posted = clientContent.filter(c => c.status === 'nexo_posted').length;
        return `
            <div class="upcoming-item">
                <div class="upcoming-info">
                    <h4>${client.name}</h4>
                    <p>${client.code} • ${client.posting_days.join(', ')}</p>
                </div>
                <div class="upcoming-date">
                    <div class="date">${clientContent.length} total</div>
                    <div class="date">${posted} posted</div>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('clientOverview').innerHTML = clientOverviewHTML || 
        '<div class="empty-state"><p>No clients yet</p></div>';
}

// ============================================
// CALENDAR
// ============================================

function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    document.getElementById('calendarMonth').textContent = 
        currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const prevLastDay = new Date(year, month, 0);

    const firstDayIndex = firstDay.getDay();
    const lastDayDate = lastDay.getDate();
    const prevLastDayDate = prevLastDay.getDate();

    const grid = document.getElementById('calendarGrid');
    let html = '';

    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => {
        html += `<div class="calendar-day-header">${day}</div>`;
    });

    for (let i = firstDayIndex; i > 0; i--) {
        html += `<div class="calendar-day other-month"><div class="day-number">${prevLastDayDate - i + 1}</div></div>`;
    }

    const today = new Date();
    const filterClient = document.getElementById('calendarClientFilter')?.value || 'all';

    for (let day = 1; day <= lastDayDate; day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const isToday = date.toDateString() === today.toDateString();

        let dayContent = contents.filter(c => {
            const contentDate = new Date(c.scheduled_date).toISOString().split('T')[0];
            const matchesDate = contentDate === dateStr;
            const matchesClient = filterClient === 'all' || c.client_id == filterClient;
            return matchesDate && matchesClient;
        });

        const eventsHTML = dayContent.map(c => {
            const client = clients.find(cl => cl.id === c.client_id);
            const isUrgent = isReminderDue(c);
            return `<div class="calendar-event ${c.status} ${isUrgent ? 'urgent-reminder' : ''}" onclick="showContentDetail(${c.id})" title="${c.video_name}">
                ${client ? client.code : ''}: ${c.video_name}
            </div>`;
        }).join('');

        html += `
            <div class="calendar-day ${isToday ? 'today' : ''}" data-date="${dateStr}">
                <div class="day-number">${day}</div>
                <div class="calendar-events">
                    ${eventsHTML}
                </div>
            </div>
        `;
    }

    const remainingDays = 42 - (firstDayIndex + lastDayDate);
    for (let i = 1; i <= remainingDays; i++) {
        html += `<div class="calendar-day other-month"><div class="day-number">${i}</div></div>`;
    }

    grid.innerHTML = html;
}

// ============================================
// CLIENTS
// ============================================

function renderClients() {
    const grid = document.getElementById('clientsGrid');

    if (clients.length === 0) {
        grid.innerHTML = '<div class="empty-state"><i class="fas fa-users"></i><p>No clients yet</p></div>';
        return;
    }

    const html = clients.map(client => {
        const clientContent = contents.filter(c => c.client_id === client.id);
        const posted = clientContent.filter(c => c.status === 'nexo_posted').length;

        return `
            <div class="client-card">
                <h3>${client.name}</h3>
                <div class="code">Code: ${client.code}</div>
                <div class="info">
                    <div>📅 ${client.posting_days.join(', ')}</div>
                    <div>📊 ${client.posts_per_week} posts/week</div>
                    <div>📹 ${clientContent.length} total</div>
                    <div>✅ ${posted} posted</div>
                </div>
                <div class="client-actions">
                    <button onclick="editClient(${client.id})"><i class="fas fa-edit"></i> Edit</button>
                    <button onclick="deleteClient(${client.id})"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>
        `;
    }).join('');

    grid.innerHTML = html;
}

// ============================================
// CONTENT LIST
// ============================================

function renderContentList() {
    const clientFilter = document.getElementById('contentClientFilter').value;
    const statusFilter = document.getElementById('contentStatusFilter').value;
    const searchTerm = document.getElementById('contentSearch')?.value.toLowerCase() || '';

    let filtered = contents.filter(c => {
        const matchesClient = clientFilter === 'all' || c.client_id == clientFilter;
        const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
        const matchesSearch = !searchTerm || 
            c.video_name.toLowerCase().includes(searchTerm) ||
            (c.strategy && c.strategy.toLowerCase().includes(searchTerm));
        return matchesClient && matchesStatus && matchesSearch;
    });

    const table = document.getElementById('contentTable');

    if (filtered.length === 0) {
        table.innerHTML = '<tbody><tr><td colspan="8" class="text-center" style="padding: 60px;">No content found</td></tr></tbody>';
        return;
    }

    const html = `
        <thead>
            <tr>
                <th>Date</th>
                <th>Client</th>
                <th>Video Name</th>
                <th>Status</th>
                <th>Remind</th>
                <th>Sent</th>
                <th>Days Left</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            ${filtered.map(c => {
                const client = clients.find(cl => cl.id === c.client_id);
                const isUrgent = isReminderDue(c);
                const daysLeft = getDaysUntilDue(c);

                return `
                    <tr class="${isUrgent ? 'urgent-row' : ''}" onclick="showContentDetail(${c.id})">
                        <td>${formatDate(c.scheduled_date)}</td>
                        <td><strong>${client ? client.name : 'Unknown'}</strong></td>
                        <td>${c.video_name}</td>
                        <td><span class="status-badge status-${c.status} ${isUrgent ? 'blinking' : ''}">${formatStatus(c.status)}</span></td>
                        <td><strong>${c.reminderDays}d${c.reminderFinalDate ? '→' + formatDate(c.reminderFinalDate) : ''}</strong></td>
                        <td style="font-size: 18px;">${isUrgent ? '⚠️' : c.notification_sent ? '✅' : '-'}</td>
                        <td><strong>${daysLeft === 0 ? 'TODAY' : daysLeft === 1 ? 'Tomorrow' : daysLeft + 'd'}</strong></td>
                        <td onclick="event.stopPropagation()">
                            <div class="action-btns">
                                <button class="btn-edit" onclick="updateStatus(${c.id})" title="Update Status"><i class="fas fa-sync-alt"></i></button>
                                <button class="btn-edit" onclick="editContent(${c.id})" title="Edit"><i class="fas fa-edit"></i></button>
                                <button class="btn-delete" onclick="deleteContent(${c.id})" title="Delete"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('')}
        </tbody>
    `;

    table.innerHTML = html;
}
// ============================================
// REMINDERS WITH DETAILED LOGGING
// ============================================

function renderReminders() {
    console.log('='.repeat(80));
    console.log('🔔 RENDERING REMINDERS PAGE');
    console.log('📅 Today:', new Date().toISOString().split('T')[0]);
    console.log('📋 Total content:', contents.length);

    const reminders = contents.filter(c => {
        const isDue = isReminderDue(c);
        console.log(`Content: ${c.video_name} | Due: ${isDue} | Date: ${c.scheduled_date} | Days: ${c.reminderDays} | Sent: ${c.notification_sent}`);
        return isDue;
    });

    console.log('✅ Reminders found:', reminders.length);
    console.log('='.repeat(80));

    const list = document.getElementById('remindersList');

    if (reminders.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-bell-slash"></i>
                <p>No pending reminders! 🎉</p>
                <p style="font-size: 14px; margin-top: 10px;">
                    Reminders will appear based on "Days Before" and "Final Date" settings
                </p>
            </div>
        `;
        return;
    }

    const html = reminders.map(r => {
        const client = clients.find(c => c.id === r.client_id);
        const daysLeft = getDaysUntilDue(r);
        const isUrgent = daysLeft <= 0;
        const daysBefore = r.reminderDays || 1;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const schedDate = new Date(r.scheduled_date);
        schedDate.setHours(0, 0, 0, 0);
        const reminderStart = new Date(schedDate);
        reminderStart.setDate(reminderStart.getDate() - daysBefore);

        let finalDateText = formatDate(r.scheduled_date);
        if (r.reminderFinalDate) {
            finalDateText = formatDate(r.reminderFinalDate);
        }

        return `
            <div class="reminder-card ${isUrgent ? 'urgent' : ''}">
                <div class="reminder-header">
                    <h4>${r.video_name}</h4>
                    <span class="status-badge status-${r.status}">${formatStatus(r.status)}</span>
                </div>
                <p><strong>Client:</strong> ${client ? client.name : 'Unknown'}</p>
                <p><strong>Scheduled Posting:</strong> ${formatDate(r.scheduled_date)} 
                   <span style="color: ${isUrgent ? 'var(--danger)' : 'var(--warning)'}; font-weight: 700;">
                      ${daysLeft === 0 ? '⚠️ TODAY!' : daysLeft === 1 ? '⚠️ TOMORROW!' : daysLeft > 0 ? `(${daysLeft} days left)` : `(${Math.abs(daysLeft)} days overdue!)`}
                   </span>
                </p>
                <p><strong>Status:</strong> ${formatStatus(r.status)}</p>
                <p><strong>Reminder Period:</strong> 
                    ${daysBefore} day${daysBefore > 1 ? 's' : ''} before 
                    (${formatDate(reminderStart.toISOString().split('T')[0])} → ${finalDateText})
                </p>
                ${r.strategy ? `<p><strong>Strategy:</strong> ${r.strategy}</p>` : ''}
                ${r.notesText ? `<p><strong>Notes:</strong> ${r.notesText}</p>` : ''}
                <div class="client-actions" style="margin-top: 18px;">
                    <button onclick="updateStatus(${r.id})"><i class="fas fa-sync-alt"></i> Update Status</button>
                    <button onclick="markReminderSent(${r.id})"><i class="fas fa-check"></i> Mark Sent</button>
                    <button onclick="editContent(${r.id})"><i class="fas fa-edit"></i> Edit</button>
                </div>
            </div>
        `;
    }).join('');

    list.innerHTML = html;
}

function updateReminderCount() {
    const count = contents.filter(c => isReminderDue(c)).length;

    console.log('🔔 Reminder count:', count, '| Last:', lastReminderCheck);

    const badge = document.getElementById('reminderCount');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'block' : 'none';
    }

    if (count > lastReminderCheck && lastReminderCheck >= 0) {
        playNotificationSound();
        console.log('🔊 NEW REMINDER! Playing sound...');
    }
    lastReminderCheck = count;
}

function startReminderCheck() {
    console.log('⏰ Auto-check started (every 5 minutes)');
    setInterval(async () => {
        console.log('🔄 Auto-checking reminders...');
        await loadContent();
    }, 300000);
}

async function markReminderSent(id) {
    const content = contents.find(c => c.id === id);
    if (!content) return;

    content.notification_sent = true;

    await saveContent({
        id: content.id,
        client_id: content.client_id,
        video_name: content.video_name,
        strategy: content.strategy,
        scheduled_date: content.scheduled_date,
        status: content.status,
        notification_sent: true,
        reminderDays: content.reminderDays,
        reminderFinalDate: content.reminderFinalDate,
        notesText: content.notesText
    });
}

// ============================================
// UPDATE STATUS MODAL
// ============================================

function updateStatus(id) {
    const content = contents.find(c => c.id === id);
    if (!content) return;

    document.getElementById('statusContentId').value = content.id;
    document.getElementById('statusContentName').textContent = content.video_name;
    document.getElementById('quickStatus').value = content.status;
    document.getElementById('quickReminderSent').checked = content.notification_sent || false;

    openModal('statusModal');
}

async function saveQuickStatus() {
    const id = parseInt(document.getElementById('statusContentId').value);
    const content = contents.find(c => c.id === id);
    if (!content) return;

    content.status = document.getElementById('quickStatus').value;
    content.notification_sent = document.getElementById('quickReminderSent').checked;

    await saveContent({
        id: content.id,
        client_id: content.client_id,
        video_name: content.video_name,
        strategy: content.strategy,
        scheduled_date: content.scheduled_date,
        status: content.status,
        notification_sent: content.notification_sent,
        reminderDays: content.reminderDays,
        reminderFinalDate: content.reminderFinalDate,
        notesText: content.notesText
    });

    closeModal('statusModal');
}

// ============================================
// MODALS & FORMS
// ============================================

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
}

function editClient(id) {
    const client = clients.find(c => c.id === id);
    if (!client) return;

    document.getElementById('clientId').value = client.id;
    document.getElementById('clientName').value = client.name;
    document.getElementById('clientCode').value = client.code;
    document.getElementById('postsPerWeek').value = client.posts_per_week;
    document.getElementById('clientModalTitle').textContent = 'Edit Client';

    document.querySelectorAll('.day-checkbox input').forEach(cb => {
        cb.checked = client.posting_days.includes(cb.value);
    });

    openModal('clientModal');
}

function editContent(id) {
    const content = contents.find(c => c.id === id);
    if (!content) return;

    document.getElementById('contentId').value = content.id;
    document.getElementById('contentClient').value = content.client_id;
    document.getElementById('videoName').value = content.video_name;
    document.getElementById('strategy').value = content.strategy || '';
    document.getElementById('scheduledDate').value = content.scheduled_date;
    document.getElementById('contentStatus').value = content.status;
    document.getElementById('reminderDaysBefore').value = content.reminderDays || 1;
    document.getElementById('reminderFinalDate').value = content.reminderFinalDate || '';
    document.getElementById('reminderSent').checked = content.notification_sent || false;
    document.getElementById('notes').value = content.notesText || '';
    document.getElementById('contentModalTitle').textContent = 'Edit Content';

    openModal('contentModal');
}

function showContentDetail(id) {
    const content = contents.find(c => c.id === id);
    if (!content) return;

    selectedContent = content;
    const client = clients.find(c => c.id === content.client_id);
    const isUrgent = isReminderDue(content);
    const daysLeft = getDaysUntilDue(content);

    const html = `
        <div class="detail-grid">
            <div class="detail-item">
                <label>Client</label>
                <div class="value">${client ? client.name : 'Unknown'}</div>
            </div>
            <div class="detail-item">
                <label>Scheduled Date</label>
                <div class="value">${formatDate(content.scheduled_date)}</div>
            </div>
            <div class="detail-item">
                <label>Video Name</label>
                <div class="value">${content.video_name}</div>
            </div>
            <div class="detail-item">
                <label>Status</label>
                <div class="value"><span class="status-badge status-${content.status}">${formatStatus(content.status)}</span></div>
            </div>
            <div class="detail-item">
                <label>Days Until Posting</label>
                <div class="value" style="color: ${daysLeft <= 1 ? 'var(--danger)' : 'var(--text-primary)'};">
                    ${daysLeft === 0 ? 'TODAY!' : daysLeft === 1 ? 'TOMORROW!' : daysLeft + ' days'}
                </div>
            </div>
            <div class="detail-item">
                <label>Reminder Status</label>
                <div class="value">${isUrgent ? '<span style="color: var(--danger);">⚠️ ACTIVE NOW!</span>' : content.notification_sent ? '✅ Sent' : '⏳ Pending'}</div>
            </div>
            <div class="detail-item">
                <label>Reminder Settings</label>
                <div class="value">${content.reminderDays} days before ${content.reminderFinalDate ? '→ ' + formatDate(content.reminderFinalDate) : '(until posting)'}</div>
            </div>
            <div class="detail-item">
                <label>Created</label>
                <div class="value">${content.created_at ? formatDate(content.created_at.split('T')[0]) : 'N/A'}</div>
            </div>
        </div>
        <div class="detail-item mt-20">
            <label>Strategy/Description</label>
            <div class="value">${content.strategy || 'No strategy'}</div>
        </div>
        <div class="detail-item mt-20">
            <label>Notes</label>
            <div class="value">${content.notesText || 'No notes'}</div>
        </div>
    `;

    document.getElementById('detailContent').innerHTML = html;
    openModal('detailModal');
}

// ============================================
// EVENT LISTENERS
// ============================================

function initEventListeners() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('logoutBtn').addEventListener('click', logout);

    document.getElementById('clientForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const selectedDays = Array.from(document.querySelectorAll('.day-checkbox input:checked'))
            .map(cb => cb.value);

        if (selectedDays.length === 0) {
            alert('⚠️ Please select at least one posting day');
            return;
        }

        const clientData = {
            name: document.getElementById('clientName').value.trim(),
            code: document.getElementById('clientCode').value.trim().toUpperCase(),
            posting_days: selectedDays,
            posts_per_week: parseInt(document.getElementById('postsPerWeek').value)
        };

        const clientId = document.getElementById('clientId').value;
        if (clientId) clientData.id = parseInt(clientId);

        await saveClient(clientData);
    });

    document.getElementById('contentForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const contentData = {
            client_id: parseInt(document.getElementById('contentClient').value),
            video_name: document.getElementById('videoName').value.trim(),
            strategy: document.getElementById('strategy').value.trim(),
            scheduled_date: document.getElementById('scheduledDate').value,
            status: document.getElementById('contentStatus').value,
            reminderDays: parseInt(document.getElementById('reminderDaysBefore').value) || 1,
            reminderFinalDate: document.getElementById('reminderFinalDate').value || null,
            notification_sent: document.getElementById('reminderSent').checked,
            notesText: document.getElementById('notes').value.trim()
        };

        const contentId = document.getElementById('contentId').value;
        if (contentId) contentData.id = parseInt(contentId);

        console.log('💾 Saving content:', contentData);

        await saveContent(contentData);
    });

    document.getElementById('addClientBtn').addEventListener('click', () => {
        document.getElementById('clientForm').reset();
        document.getElementById('clientId').value = '';
        document.getElementById('clientModalTitle').textContent = 'Add Client';
        openModal('clientModal');
    });

    document.getElementById('quickAddBtn').addEventListener('click', () => {
        if (clients.length === 0) {
            alert('⚠️ Please add clients first!');
            switchView('clients');
            return;
        }
        openContentModal();
    });

    document.getElementById('prevMonth')?.addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        renderCalendar();
    });

    document.getElementById('nextMonth')?.addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        renderCalendar();
    });

    document.getElementById('todayBtn')?.addEventListener('click', () => {
        currentMonth = new Date();
        renderCalendar();
    });

    document.getElementById('calendarClientFilter')?.addEventListener('change', renderCalendar);
    document.getElementById('contentClientFilter')?.addEventListener('change', renderContentList);
    document.getElementById('contentStatusFilter')?.addEventListener('change', renderContentList);
    document.getElementById('contentSearch')?.addEventListener('input', renderContentList);

    document.getElementById('globalSearch')?.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        if (term.length < 2) return;

        const results = contents.filter(c => 
            c.video_name.toLowerCase().includes(term) ||
            (c.strategy && c.strategy.toLowerCase().includes(term))
        );

        if (results.length > 0 && currentView !== 'content') {
            switchView('content');
        }
    });

    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').classList.remove('active');
        });
    });

    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });

    document.getElementById('editFromDetail')?.addEventListener('click', () => {
        if (selectedContent) {
            closeModal('detailModal');
            editContent(selectedContent.id);
        }
    });

    document.querySelector('.mobile-menu-btn')?.addEventListener('click', () => {
        document.querySelector('.sidebar').classList.toggle('active');
    });
}

function openContentModal() {
    document.getElementById('contentForm').reset();
    document.getElementById('contentId').value = '';
    document.getElementById('contentModalTitle').textContent = 'Add Content';
    document.getElementById('reminderDaysBefore').value = 1;
    document.getElementById('reminderFinalDate').value = '';

    const today = new Date().toISOString().split('T')[0];
    document.getElementById('scheduledDate').value = today;

    openModal('contentModal');
}

// ============================================
// UTILITIES
// ============================================

function updateClientFilters() {
    const filters = [
        document.getElementById('calendarClientFilter'),
        document.getElementById('contentClientFilter')
    ];

    const clientSelect = document.getElementById('contentClient');

    filters.forEach(filter => {
        if (!filter) return;
        const current = filter.value;
        filter.innerHTML = '<option value="all">All Clients</option>' + 
            clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        filter.value = current;
    });

    if (clientSelect) {
        clientSelect.innerHTML = clients.map(c => 
            `<option value="${c.id}">${c.name}</option>`
        ).join('');
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric' 
    });
}

function formatStatus(status) {
    const statusMap = {
        'preparation': 'Preparation',
        'video_editing': 'Video Editing',
        'initiated': 'Initiated',
        'doing': 'In Progress',
        'done': 'Done',
        'video_not_received': 'Video Not Received',
        'nexo_posted': 'Posted by Nexo'
    };
    return statusMap[status] || status;
}

console.log('✅ NEXO ULTIMATE - Ready with LOGIN SOUND + FINAL DATE + FULL DEBUGGING!');