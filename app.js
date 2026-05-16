// Global state for complaints
let complaints = JSON.parse(localStorage.getItem('villageComplaints')) || [];

// 1. Complaint ID Generation
function generateComplaintId() {
    const count = complaints.length + 1;
    return `VIL-${count.toString().padStart(3, '0')}`;
}

// 2. Form Submission and Validation
const complaintForm = document.getElementById('complaintForm');
if (complaintForm) {
    complaintForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Validation check
        const declaration = document.getElementById('declaration').checked;
        if (!declaration) {
            alert('Please agree to the declaration before submitting.');
            return;
        }

        const newComplaint = {
            id: generateComplaintId(),
            name: document.getElementById('fullName').value,
            mobile: document.getElementById('mobile').value,
            ward: document.getElementById('ward').value,
            category: document.getElementById('category').value,
            priority: document.getElementById('priority').value,
            location: document.getElementById('location').value,
            description: document.getElementById('description').value,
            status: 'Pending',
            date: new Date().toLocaleDateString()
        };

        complaints.push(newComplaint);
        localStorage.setItem('villageComplaints', JSON.stringify(complaints));

        // Show Success Message
        alert(`Complaint Registered Successfully!\nYour Complaint ID is: ${newComplaint.id}`);
        complaintForm.reset();
        
        // Update stats if we are on a page that shows them
        updateStats();
    });
}

// 3. Dynamic Rendering & 4. Filtering (Track Page)
const complaintsList = document.getElementById('complaintsList');
function renderList(filterStatus = 'All', searchQuery = '') {
    if (!complaintsList) return;
    
    complaintsList.innerHTML = '';
    
    let filtered = complaints;
    
    // Filter by status
    if (filterStatus !== 'All') {
        filtered = filtered.filter(c => c.status === filterStatus);
    }
    
    // Search by ID
    if (searchQuery) {
        filtered = filtered.filter(c => c.id.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    
    if (filtered.length === 0) {
        complaintsList.innerHTML = '<p>No complaints found matching your criteria.</p>';
        return;
    }

    filtered.forEach(c => {
        const priorityClass = c.priority.toLowerCase();
        const statusClass = c.status.toLowerCase();
        
        let escalateBtnHTML = '';
        let notifyBtnHTML = '';
        const realIndex = complaints.findIndex(x => x.id === c.id);

        if (c.status === 'Pending' || c.status === 'Reviewing') {
            escalateBtnHTML = `<button onclick="escalateComplaint(${realIndex})" class="btn" style="padding: 0.25rem 0.5rem; background: var(--status-escalated); color: white; border: none; font-size: 0.8rem; margin-top: 1rem; margin-right: 0.5rem;">Forward to MLA</button>`;
            notifyBtnHTML = `<button onclick="sendWhatsAppNotification(${realIndex}, 'Sarpanch')" class="btn" style="padding: 0.25rem 0.5rem; background: #25D366; color: white; border: none; font-size: 0.8rem; margin-top: 1rem;">Notify Sarpanch</button>`;
        } else if (c.status === 'Escalated') {
            notifyBtnHTML = `<button onclick="sendWhatsAppNotification(${realIndex}, 'MLA')" class="btn" style="padding: 0.25rem 0.5rem; background: #25D366; color: white; border: none; font-size: 0.8rem; margin-top: 1rem;">Notify MLA</button>`;
        }

        const card = document.createElement('div');
        card.className = `complaint-card status-${statusClass}`;
        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 1rem;">
                <h3 style="margin: 0;">${c.id} - ${c.category}</h3>
                <span class="badge badge-${statusClass}">${c.status}</span>
            </div>
            <p><strong>Reported by:</strong> ${c.name} (${c.ward}) on ${c.date}</p>
            <p><strong>Priority:</strong> <span class="badge badge-priority-${priorityClass}">${c.priority}</span></p>
            <p><strong>Location:</strong> ${c.location}</p>
            <p style="margin-top: 0.5rem; color: #4B5563;">${c.description}</p>
            ${escalateBtnHTML}
            ${notifyBtnHTML}
        `;
        complaintsList.appendChild(card);
    });
}

// 5. Update Statistics
function updateStats() {
    const totalEl = document.getElementById('statTotal');
    const resolvedEl = document.getElementById('statResolved');
    const pendingEl = document.getElementById('statPending');
    const escalatedEl = document.getElementById('statEscalated');
    
    if (totalEl) totalEl.textContent = complaints.length;
    if (resolvedEl) resolvedEl.textContent = complaints.filter(c => c.status === 'Resolved').length;
    if (pendingEl) pendingEl.textContent = complaints.filter(c => c.status === 'Pending').length;
    if (escalatedEl) escalatedEl.textContent = complaints.filter(c => c.status === 'Escalated').length;
}

// 6. Setup Event Listeners for Track Page
function initTrackPage() {
    if (!document.getElementById('trackPageIdentifier')) return;

    // Initial render
    renderList();
    updateStats();

    // Filter Buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Remove active class from all
            filterBtns.forEach(b => b.classList.remove('active'));
            // Add to clicked
            e.target.classList.add('active');
            
            const status = e.target.getAttribute('data-status');
            const searchVal = document.getElementById('searchInput').value;
            renderList(status, searchVal);
        });
    });

    // Search Input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const activeFilter = document.querySelector('.filter-btn.active').getAttribute('data-status');
            renderList(activeFilter, e.target.value);
        });
    }
}

// 7. Login Logic
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const user = document.getElementById('username').value;
        const pass = document.getElementById('password').value;
        const err = document.getElementById('loginError');

        const savedAuth = JSON.parse(localStorage.getItem('sarpanchAuth'));
        if (savedAuth && user === savedAuth.username && pass === savedAuth.password) {
            sessionStorage.setItem('isAdminLoggedIn', 'true');
            window.location.href = 'dashboard.html';
        } else {
            err.style.display = 'block';
            err.textContent = savedAuth ? 'Invalid credentials.' : 'No Admin account found. Please register first.';
        }
    });
}

// 8. Admin Dashboard Logic
function initDashboard() {
    const dashboardList = document.getElementById('dashboardList');
    if (!dashboardList) return;

    // Update stats on dashboard
    const dashTotal = document.getElementById('dashTotal');
    const dashResolved = document.getElementById('dashResolved');
    const dashPending = document.getElementById('dashPending');
    const dashEscalated = document.getElementById('dashEscalated');

    if (dashTotal) dashTotal.textContent = complaints.length;
    if (dashResolved) dashResolved.textContent = complaints.filter(c => c.status === 'Resolved').length;
    if (dashPending) dashPending.textContent = complaints.filter(c => c.status === 'Pending').length;
    if (dashEscalated) dashEscalated.textContent = complaints.filter(c => c.status === 'Escalated').length;

    dashboardList.innerHTML = '';
    
    if (complaints.length === 0) {
        dashboardList.innerHTML = '<tr><td colspan="6" style="padding: 1rem; text-align: center;">No complaints found.</td></tr>';
        return;
    }

    complaints.forEach((c, index) => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid var(--border-color)';
        
        tr.innerHTML = `
            <td style="padding: 1rem;">${c.id}</td>
            <td style="padding: 1rem;">${c.date}</td>
            <td style="padding: 1rem;">${c.category}</td>
            <td style="padding: 1rem;">
                <span class="badge badge-priority-${c.priority.toLowerCase()}">${c.priority}</span>
            </td>
            <td style="padding: 1rem;">
                <select class="form-control" style="width: auto; padding: 0.25rem;" onchange="updateComplaintStatus(${index}, this.value)">
                    <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Reviewing" ${c.status === 'Reviewing' ? 'selected' : ''}>Reviewing</option>
                    <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                    <option value="Escalated" ${c.status === 'Escalated' ? 'selected' : ''}>Escalated</option>
                </select>
            </td>
            <td style="padding: 1rem;">
                <button onclick="alert('Description: ${c.description}')" class="btn" style="padding: 0.25rem 0.5rem; background: var(--border-color); color: var(--text-dark);">View</button>
            </td>
        `;
        dashboardList.appendChild(tr);
    });
}

// Global function to update status
window.updateComplaintStatus = function(index, newStatus) {
    complaints[index].status = newStatus;
    localStorage.setItem('villageComplaints', JSON.stringify(complaints));
    initDashboard(); // Re-render to update stats and UI
};

// Global function to escalate complaint to MLA
window.escalateComplaint = function(index) {
    if (confirm('Are you sure you want to escalate this complaint to the local MLA?')) {
        complaints[index].status = 'Escalated';
        localStorage.setItem('villageComplaints', JSON.stringify(complaints));
        
        // Re-render based on current page
        const activeFilter = document.querySelector('.filter-btn.active') ? document.querySelector('.filter-btn.active').getAttribute('data-status') : 'All';
        const searchInput = document.getElementById('searchInput');
        renderList(activeFilter, searchInput ? searchInput.value : '');
        updateStats();
};

// Global function to send WhatsApp Notification
window.sendWhatsAppNotification = function(index, officialType) {
    const c = complaints[index];
    let phone = '919876543210'; // Default mock Sarpanch phone
    if (officialType === 'MLA') {
        phone = '919988776655'; // Default mock MLA phone
    }
    
    const message = `*Gram Shikayat Portal Notification*\n\nUrgent: Complaint *${c.id}* regarding *${c.category}* requires your attention.\n\n*Status:* ${c.status}\n*Priority:* ${c.priority}\n*Location:* ${c.location}\n*Description:* ${c.description}\n\nPlease take necessary action.`;
    
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    // Alerting first to make it obvious to user since window.open might be blocked
    alert(`Simulating SMS to ${officialType}...\n\nOpening WhatsApp to send:\n${message}`);
    window.open(whatsappUrl, '_blank');
};

// 9. Registration Logic
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const newAuth = {
            name: document.getElementById('regName').value,
            village: document.getElementById('regVillage').value,
            username: document.getElementById('regUsername').value,
            password: document.getElementById('regPassword').value
        };
        localStorage.setItem('sarpanchAuth', JSON.stringify(newAuth));
        alert('Sarpanch Registered Successfully! Please login.');
        window.location.href = 'login.html';
    });
}

// 10. Update Contact Page Dynamic Data
function updateContactPage() {
    const contactSarpanchName = document.getElementById('contactSarpanchName');
    const contactVillageName = document.getElementById('contactVillageName');
    if (contactSarpanchName) {
        const savedAuth = JSON.parse(localStorage.getItem('sarpanchAuth'));
        if (savedAuth) {
            contactSarpanchName.textContent = savedAuth.name;
            if (contactVillageName) contactVillageName.textContent = `of ${savedAuth.village}`;
        }
    }
}

// 11. Location Auto-Update Logic
const detectLocationBtn = document.getElementById('detectLocationBtn');
if (detectLocationBtn) {
    detectLocationBtn.addEventListener('click', () => {
        const statusEl = document.getElementById('locationStatus');
        statusEl.style.display = 'block';
        statusEl.textContent = 'Requesting location permission...';

        if (!navigator.geolocation) {
            statusEl.textContent = 'Geolocation is not supported by your browser.';
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            statusEl.textContent = 'Detecting city/village from coordinates...';
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                // Free Reverse Geocoding via OpenStreetMap Nominatim
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
                const data = await res.json();
                
                const cityOrVillage = data.address.village || data.address.town || data.address.city || data.address.county || 'Your Area';
                const state = data.address.state || 'Your State';
                
                statusEl.textContent = `Location Detected: ${cityOrVillage}, ${state}`;
                statusEl.style.color = '#10B981'; // Green

                updateContactBasedOnLocation(cityOrVillage, state);
            } catch (err) {
                statusEl.textContent = 'Failed to detect location name. Using generic fallback.';
                updateContactBasedOnLocation('Unknown Village', 'Unknown State');
            }
        }, (error) => {
            statusEl.textContent = `Error: ${error.message}`;
            statusEl.style.color = '#DC2626'; // Red
        });
    });
}

function updateContactBasedOnLocation(village, state) {
    const sName = document.getElementById('contactSarpanchName');
    const sVillage = document.getElementById('contactVillageName');
    const mName = document.getElementById('contactMlaName');
    const mOffice = document.getElementById('contactMlaOffice');

    // Mock Database for a few cities (if exact match found)
    const mockDb = {
        'Bhopal': { sarpanch: 'Malti Rai (Mayor)', mla: 'Shri Arif Masood (Bhopal Madhya)' },
        'Pune': { sarpanch: 'Shri Tukaram Patil', mla: 'Shri Ajit Pawar' },
        'Mumbai': { sarpanch: 'Smt. Anjali Deshmukh', mla: 'Shri Aaditya Thackeray' },
        'Delhi': { sarpanch: 'Shri Rakesh Kumar', mla: 'Shri Arvind Kejriwal' }
    };

    let sarpanchName = `Sarpanch of ${village}`;
    let mlaName = `MLA for ${village} Region`;

    // Check mock DB
    for (const key in mockDb) {
        if (village.toLowerCase().includes(key.toLowerCase()) || state.toLowerCase().includes(key.toLowerCase())) {
            sarpanchName = mockDb[key].sarpanch;
            mlaName = mockDb[key].mla;
            break;
        }
    }

    if (sName) sName.textContent = sarpanchName;
    if (sVillage) sVillage.textContent = `of ${village}`;
    if (mName) mName.textContent = mlaName;
    if (mOffice) mOffice.textContent = `Vidhan Bhavan, ${state}`;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    updateStats();
    initTrackPage();
    initDashboard();
    updateContactPage();
});
