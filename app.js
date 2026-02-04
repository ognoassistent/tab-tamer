/**
 * Tab Tamer - Tab Management (gruppieren, suspendieren)
 * Productivity Tool #9
 */

// Data Storage
let tabs = JSON.parse(localStorage.getItem('tabTamer_tabs')) || [];
let groups = JSON.parse(localStorage.getItem('tabTamer_groups')) || [];

// DOM Elements
const groupsContainer = document.getElementById('groups-container');
const ungroupedTabsList = document.getElementById('ungrouped-tabs');
const emptyState = document.getElementById('empty-state');

// Initialize
function init() {
    renderAll();
    updateStats();
    setupEventListeners();
    
    // Add sample data if empty
    if (tabs.length === 0 && groups.length === 0) {
        addSampleData();
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Add tab
    document.getElementById('add-tab-btn').addEventListener('click', openAddTabModal);
    document.getElementById('save-tab').addEventListener('click', addTab);
    
    // Create group
    document.getElementById('create-group-btn').addEventListener('click', openCreateGroupModal);
    document.getElementById('save-group').addEventListener('click', createGroup);
    
    // Export/Import
    document.getElementById('export-btn').addEventListener('click', exportData);
    document.getElementById('import-btn').addEventListener('click', importData);
    
    // Quick actions
    document.getElementById('suspend-all-btn').addEventListener('click', suspendAll);
    document.getElementById('wake-all-btn').addEventListener('click', wakeAll);
    document.getElementById('clean-duplicates-btn').addEventListener('click', cleanDuplicates);
    
    // Filter and search
    document.getElementById('search-input').addEventListener('input', renderAll);
    document.getElementById('filter-select').addEventListener('change', renderAll);
    
    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });
    
    // Color picker
    document.querySelectorAll('.color-option').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
    
    // Toggle groups
    document.querySelectorAll('.toggle-group').forEach(btn => {
        btn.addEventListener('click', toggleGroup);
    });
}

// Add Sample Data
function addSampleData() {
    groups = [
        { id: '1', name: 'Arbeit', color: '#3b82f6' },
        { id: '2', name: 'Recherche', color: '#22c55e' },
        { id: '3', name: 'Unterhaltung', color: '#f59e0b' }
    ];
    
    tabs = [
        { id: '1', title: 'GitHub', url: 'https://github.com', groupId: '1', suspended: false, favicon: '💻' },
        { id: '2', title: 'Stack Overflow', url: 'https://stackoverflow.com', groupId: '1', suspended: false, favicon: '💬' },
        { id: '3', title: 'Wikipedia', url: 'https://wikipedia.org', groupId: '2', suspended: false, favicon: '📚' },
        { id: '4', title: 'YouTube', url: 'https://youtube.com', groupId: '3', suspended: true, favicon: '🎬' },
        { id: '5', title: 'Google', url: 'https://google.com', groupId: null, suspended: false, favicon: '🔍' }
    ];
    
    saveData();
    renderAll();
    updateStats();
}

// Render All
function renderAll() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const filter = document.getElementById('filter-select').value;
    
    // Filter tabs
    let filteredTabs = tabs.filter(tab => {
        const matchesSearch = tab.title.toLowerCase().includes(searchTerm) ||
                              tab.url.toLowerCase().includes(searchTerm);
        
        if (filter === 'active') return matchesSearch && !tab.suspended;
        if (filter === 'suspended') return matchesSearch && tab.suspended;
        return matchesSearch;
    });
    
    // Render ungrouped
    const ungrouped = filteredTabs.filter(t => !t.groupId);
    renderTabList(ungroupedTabsList, ungrouped);
    document.querySelector('#ungrouped .group-count').textContent = `${ungrouped.length} Tabs`;
    
    // Render groups
    groupsContainer.innerHTML = groups.map(group => {
        const groupTabs = filteredTabs.filter(t => t.groupId === group.id);
        
        return `
            <div class="group" data-group-id="${group.id}">
                <div class="group-header" style="background: ${group.color}30; border-left: 4px solid ${group.color};">
                    <div class="group-info">
                        <span class="group-icon">📁</span>
                        <span class="group-name">${escapeHtml(group.name)}</span>
                        <span class="group-count">${groupTabs.length} Tabs</span>
                    </div>
                    <div class="group-actions">
                        <button class="btn-icon" onclick="suspendGroup('${group.id}')" title="Gruppe schlafen legen">
                            <i class="fas fa-moon"></i>
                        </button>
                        <button class="btn-icon" onclick="wakeGroup('${group.id}')" title="Gruppe wecken">
                            <i class="fas fa-sun"></i>
                        </button>
                        <button class="btn-icon" onclick="deleteGroup('${group.id}')" title="Gruppe löschen">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="tabs-list">${renderTabItems(groupTabs)}</div>
            </div>
        `;
    }).join('');
    
    // Show/hide empty state
    if (filteredTabs.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

// Render Tab List
function renderTabList(container, tabList) {
    container.innerHTML = renderTabItems(tabList);
}

// Render Tab Items HTML
function renderTabItems(tabList) {
    if (tabList.length === 0) {
        return '<p style="padding: 1rem; color: var(--text-secondary); text-align: center;">Keine Tabs</p>';
    }
    
    return tabList.map(tab => `
        <div class="tab-item ${tab.suspended ? 'suspended' : ''}" data-tab-id="${tab.id}">
            <div class="tab-favicon">${tab.favicon || '📄'}</div>
            <div class="tab-info">
                <div class="tab-title">${escapeHtml(tab.title)}</div>
                <div class="tab-url">${escapeHtml(tab.url)}</div>
            </div>
            ${tab.suspended ? '<span class="tab-badge suspended">Schlafend</span>' : ''}
            <div class="tab-actions">
                <button class="btn-icon" onclick="toggleSuspend('${tab.id}')" title="${tab.suspended ? 'Wecken' : 'Schlafen legen'}">
                    <i class="fas fa-${tab.suspended ? 'sun' : 'moon'}"></i>
                </button>
                <button class="btn-icon" onclick="moveTab('${tab.id}')" title="Verschieben">
                    <i class="fas fa-folder-open"></i>
                </button>
                <button class="btn-icon" onclick="deleteTab('${tab.id}')" title="Löschen">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Add Tab
function addTab() {
    const title = document.getElementById('tab-title').value.trim();
    const url = document.getElementById('tab-url').value.trim();
    const groupId = document.getElementById('tab-group').value || null;
    
    if (!title || !url) {
        alert('Bitte gib Titel und URL ein.');
        return;
    }
    
    const tab = {
        id: Date.now().toString(),
        title,
        url: url.startsWith('http') ? url : 'https://' + url,
        groupId,
        suspended: false,
        favicon: getFavicon(url)
    };
    
    tabs.push(tab);
    saveData();
    
    closeModals();
    document.getElementById('tab-title').value = '';
    document.getElementById('tab-url').value = '';
    
    renderAll();
    updateStats();
}

// Create Group
function createGroup() {
    const name = document.getElementById('group-name-input').value.trim();
    const selectedColor = document.querySelector('.color-option.selected');
    const color = selectedColor ? selectedColor.dataset.color : '#3b82f6';
    
    if (!name) {
        alert('Bitte gib einen Gruppennamen ein.');
        return;
    }
    
    const group = {
        id: Date.now().toString(),
        name,
        color
    };
    
    groups.push(group);
    saveData();
    
    closeModals();
    document.getElementById('group-name-input').value = '';
    document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
    
    renderAll();
    updateStats();
    updateGroupSelect();
}

// Toggle Suspend
function toggleSuspend(id) {
    const tab = tabs.find(t => t.id === id);
    if (tab) {
        tab.suspended = !tab.suspended;
        saveData();
        renderAll();
        updateStats();
    }
}

// Suspend All
function suspendAll() {
    tabs.forEach(t => t.suspended = true);
    saveData();
    renderAll();
    updateStats();
}

// Wake All
function wakeAll() {
    tabs.forEach(t => t.suspended = false);
    saveData();
    renderAll();
    updateStats();
}

// Suspend Group
function suspendGroup(groupId) {
    tabs.filter(t => t.groupId === groupId).forEach(t => t.suspended = true);
    saveData();
    renderAll();
    updateStats();
}

// Wake Group
function wakeGroup(groupId) {
    tabs.filter(t => t.groupId === groupId).forEach(t => t.suspended = false);
    saveData();
    renderAll();
    updateStats();
}

// Delete Group
function deleteGroup(groupId) {
    if (!confirm('Gruppe wirklich löschen? Die Tabs werden in "Nicht gruppiert" verschoben.')) return;
    
    // Move tabs to ungrouped
    tabs.filter(t => t.groupId === groupId).forEach(t => t.groupId = null);
    
    // Remove group
    groups = groups.filter(g => g.id !== groupId);
    
    saveData();
    renderAll();
    updateStats();
    updateGroupSelect();
}

// Move Tab
function moveTab(id) {
    const groupNames = groups.map((g, i) => `${i + 1}. ${g.name}`).join('\n');
    const input = prompt(`In welche Gruppe verschieben?\n0. Nicht gruppiert\n${groupNames}\n\nNummer eingeben:`);
    
    if (input === null) return;
    
    const num = parseInt(input);
    const tab = tabs.find(t => t.id === id);
    
    if (num === 0) {
        tab.groupId = null;
    } else if (num >= 1 && num <= groups.length) {
        tab.groupId = groups[num - 1].id;
    } else {
        alert('Ungültige Auswahl');
        return;
    }
    
    saveData();
    renderAll();
}

// Delete Tab
function deleteTab(id) {
    if (!confirm('Tab wirklich löschen?')) return;
    
    tabs = tabs.filter(t => t.id !== id);
    saveData();
    renderAll();
    updateStats();
}

// Clean Duplicates
function cleanDuplicates() {
    const seen = new Set();
    const duplicates = [];
    
    tabs.forEach(tab => {
        const key = tab.url.toLowerCase();
        if (seen.has(key)) {
            duplicates.push(tab.id);
        } else {
            seen.add(key);
        }
    });
    
    if (duplicates.length === 0) {
        alert('Keine Duplikate gefunden!');
        return;
    }
    
    if (confirm(`${duplicates.length} Duplikate gefunden. Löschen?`)) {
        tabs = tabs.filter(t => !duplicates.includes(t.id));
        saveData();
        renderAll();
        updateStats();
    }
}

// Update Group Select
function updateGroupSelect() {
    const select = document.getElementById('tab-group');
    select.innerHTML = '<option value="">Keine Gruppe</option>' +
        groups.map(g => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('');
}

// Update Stats
function updateStats() {
    document.getElementById('total-tabs').textContent = tabs.length;
    document.getElementById('active-tabs').textContent = tabs.filter(t => !t.suspended).length;
    document.getElementById('suspended-tabs').textContent = tabs.filter(t => t.suspended).length;
    document.getElementById('group-count').textContent = groups.length;
}

// Modal Functions
function openAddTabModal() {
    updateGroupSelect();
    document.getElementById('add-tab-modal').classList.remove('hidden');
}

function openCreateGroupModal() {
    document.getElementById('create-group-modal').classList.remove('hidden');
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
}

// Export/Import
function exportData() {
    const data = { tabs, groups, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tab-tamer-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                if (data.tabs) tabs = data.tabs;
                if (data.groups) groups = data.groups;
                saveData();
                renderAll();
                updateStats();
                updateGroupSelect();
                alert('Import erfolgreich!');
            } catch {
                alert('Fehler beim Import');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// Helper Functions
function getFavicon(url) {
    try {
        const domain = new URL(url).hostname;
        const faviconMap = {
            'github.com': '💻',
            'stackoverflow.com': '💬',
            'wikipedia.org': '📚',
            'youtube.com': '🎬',
            'google.com': '🔍',
            'twitter.com': '🐦',
            'facebook.com': '👥',
            'reddit.com': '🤖',
            'amazon.com': '📦',
            'netflix.com': '🎭'
        };
        
        for (const [key, icon] of Object.entries(faviconMap)) {
            if (domain.includes(key)) return icon;
        }
        
        return '📄';
    } catch {
        return '📄';
    }
}

function toggleGroup(e) {
    const btn = e.currentTarget;
    const group = btn.closest('.group');
    const tabsList = group.querySelector('.tabs-list');
    
    tabsList.classList.toggle('hidden');
    btn.querySelector('i').classList.toggle('fa-chevron-up');
    btn.querySelector('i').classList.toggle('fa-chevron-down');
}

function saveData() {
    localStorage.setItem('tabTamer_tabs', JSON.stringify(tabs));
    localStorage.setItem('tabTamer_groups', JSON.stringify(groups));
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Expose functions to global scope
window.toggleSuspend = toggleSuspend;
window.moveTab = moveTab;
window.deleteTab = deleteTab;
window.suspendGroup = suspendGroup;
window.wakeGroup = wakeGroup;
window.deleteGroup = deleteGroup;

// Start
init();
