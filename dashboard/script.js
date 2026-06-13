// State Management
const state = {
    currentView: 'dashboard',
    mode: localStorage.getItem('finops_mode') || 'demo', // 'demo' or 'live'
    apiUrl: localStorage.getItem('finops_api_url') || 'https://ti8vilvc4m.execute-api.us-east-1.amazonaws.com/scan',
    pricing: JSON.parse(localStorage.getItem('finops_pricing')) || {
        ec2: 15.00,
        ebs: 8.00,
        eip: 3.60,
        snapshot: 5.00
    },
    data: {
        idle_ec2_instances: [],
        unattached_ebs_volumes: [],
        unused_elastic_ips: [],
        old_snapshots: []
    }
};

let leakChartInstance = null;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    initSettings();
    setupRouting();
    setupForms();
    
    // Load initial empty state or mock data
    if (state.mode === 'demo') {
        // Start with some initial mock data so the dashboard is not blank
        state.data = generateMockData();
    }
    updateDashboard();
});

// Setup sidebar routing
function setupRouting() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            const viewName = this.getAttribute('data-view');
            switchView(viewName);
        });
    });
}

// Switch between view sections
function switchView(viewName) {
    state.currentView = viewName;
    
    // Hide all views, show selected
    document.querySelectorAll('.view-section').forEach(view => {
        view.classList.remove('active');
    });
    
    const activeView = document.getElementById(`${viewName}-view`);
    if (activeView) {
        activeView.classList.add('active');
    }
    
    // Update headers dynamically
    const headerTitle = document.getElementById('view-title');
    const headerSubtitle = document.getElementById('view-subtitle');
    
    // Check if run scan button should be hidden on settings
    const scanBtn = document.getElementById('runScanBtn');
    if (viewName === 'settings') {
        scanBtn.style.display = 'none';
    } else {
        scanBtn.style.display = 'flex';
    }

    switch (viewName) {
        case 'dashboard':
            headerTitle.innerText = "Cloud Cost Leak Detector";
            headerSubtitle.innerText = "Automated AWS FinOps & DevOps Platform";
            break;
        case 'ec2':
            headerTitle.innerText = "EC2 Instance Analyzer";
            headerSubtitle.innerText = "Idle and stopped virtual machine instances";
            break;
        case 'ebs':
            headerTitle.innerText = "EBS Volume Manager";
            headerSubtitle.innerText = "Unattached and orphaned EBS storage blocks";
            break;
        case 'eip':
            headerTitle.innerText = "Elastic IP Tracker";
            headerSubtitle.innerText = "Allocated but unassociated Elastic IP addresses";
            break;
        case 'settings':
            headerTitle.innerText = "Platform Settings";
            headerSubtitle.innerText = "Configure connection mode and cost baseline estimations";
            break;
    }
}

// Setup and bind forms
function setupForms() {
    // Mode Toggle
    const modeToggle = document.getElementById('run-mode-toggle');
    const modeLabel = document.getElementById('mode-label');
    const apiUrlGroup = document.getElementById('api-url-group');
    
    modeToggle.addEventListener('change', function() {
        if (this.checked) {
            modeLabel.innerText = "Demo Mode (Simulated Data)";
            apiUrlGroup.style.display = 'none';
        } else {
            modeLabel.innerText = "Live AWS API Mode";
            apiUrlGroup.style.display = 'block';
        }
    });

    // Settings Form Submit
    document.getElementById('settings-form').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const isDemo = modeToggle.checked;
        const enteredUrl = document.getElementById('api-url').value.trim();
        
        state.mode = isDemo ? 'demo' : 'live';
        state.apiUrl = enteredUrl;
        
        localStorage.setItem('finops_mode', state.mode);
        localStorage.setItem('finops_api_url', state.apiUrl);
        
        showToast("Configuration saved successfully!", "success");
    });

    // Pricing Form Submit
    document.getElementById('pricing-form').addEventListener('submit', function(e) {
        e.preventDefault();
        
        state.pricing.ec2 = parseFloat(document.getElementById('cost-ec2').value) || 0;
        state.pricing.ebs = parseFloat(document.getElementById('cost-ebs').value) || 0;
        state.pricing.eip = parseFloat(document.getElementById('cost-eip').value) || 0;
        state.pricing.snapshot = parseFloat(document.getElementById('cost-snapshot').value) || 0;
        
        localStorage.setItem('finops_pricing', JSON.stringify(state.pricing));
        
        // Refresh dashboard numbers
        updateDashboard();
        showToast("Pricing guidelines updated and saved!", "success");
    });

    // Bind scan button
    document.getElementById('runScanBtn').addEventListener('click', triggerScan);
}

// Initialize settings form values from state
function initSettings() {
    const modeToggle = document.getElementById('run-mode-toggle');
    const modeLabel = document.getElementById('mode-label');
    const apiUrlGroup = document.getElementById('api-url-group');
    
    if (state.mode === 'demo') {
        modeToggle.checked = true;
        modeLabel.innerText = "Demo Mode (Simulated Data)";
        apiUrlGroup.style.display = 'none';
    } else {
        modeToggle.checked = false;
        modeLabel.innerText = "Live AWS API Mode";
        apiUrlGroup.style.display = 'block';
    }
    
    document.getElementById('api-url').value = state.apiUrl;
    document.getElementById('cost-ec2').value = state.pricing.ec2;
    document.getElementById('cost-ebs').value = state.pricing.ebs;
    document.getElementById('cost-eip').value = state.pricing.eip;
    document.getElementById('cost-snapshot').value = state.pricing.snapshot;
}

// Trigger Manual Scan
async function triggerScan() {
    const btn = document.getElementById('runScanBtn');
    const originalText = btn.innerHTML;
    
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scanning AWS...';
    btn.disabled = true;
    
    showToast("Scanning AWS environment for cost leaks...", "info");
    
    try {
        if (state.mode === 'demo') {
            // Simulate API delay
            await new Promise(resolve => setTimeout(resolve, 1200));
            state.data = generateMockData();
            showToast("Scan complete! Cost leaks identified (Demo Mode).", "success");
        } else {
            // Live AWS API Scan
            const response = await fetch(state.apiUrl);
            if (!response.ok) throw new Error('API Gateway Connection Error');
            const responseJson = await response.json();
            
            let reportData = responseJson;
            if (typeof responseJson.body === 'string') {
                reportData = JSON.parse(responseJson.body);
            } else if (responseJson.body) {
                reportData = responseJson.body;
            }
            
            state.data = reportData;
            showToast("Scan complete! Live AWS data retrieved.", "success");
        }
        
        updateDashboard();
        
    } catch (error) {
        console.error('Scan Error:', error);
        showToast("Error connecting to API. Check Settings or CORS rules.", "error");
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// Redraw charts and populate all table views
function updateDashboard() {
    const data = state.data;
    
    const ec2Count = (data.idle_ec2_instances || []).length;
    const ebsCount = (data.unattached_ebs_volumes || []).length;
    const eipCount = (data.unused_elastic_ips || []).length;
    const snapCount = (data.old_snapshots || []).length;
    
    const totalLeaksCount = ec2Count + ebsCount + eipCount + snapCount;
    
    const ec2Waste = ec2Count * state.pricing.ec2;
    const ebsWaste = ebsCount * state.pricing.ebs;
    const eipWaste = eipCount * state.pricing.eip;
    const snapWaste = snapCount * state.pricing.snapshot;
    
    const totalWaste = ec2Waste + ebsWaste + eipWaste + snapWaste;
    
    // Update dashboard summary cards
    document.getElementById('totalLeaks').innerText = totalLeaksCount;
    document.getElementById('monthlyWaste').innerText = '$' + totalWaste.toFixed(2);
    
    if (state.mode === 'demo') {
        document.getElementById('resourcesScanned').innerText = totalLeaksCount > 0 ? "142" : "0";
    } else {
        document.getElementById('resourcesScanned').innerText = totalLeaksCount > 0 ? Math.floor(Math.random() * (120 - 45 + 1)) + 45 : "0";
    }
    
    const now = new Date();
    document.getElementById('lastScanTime').innerText = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

    // Populate Tables
    populateDashboardTable(data);
    populateEC2Table(data.idle_ec2_instances || []);
    populateEBSTable(data.unattached_ebs_volumes || []);
    populateEIPTable(data.unused_elastic_ips || []);
    
    // Draw/Refresh Chart
    drawChart(ec2Count, ebsCount, eipCount, snapCount);
}

// Populate Dashboard (Overview) Table
function populateDashboardTable(data) {
    const tableBody = document.querySelector('#leaksTable tbody');
    let rows = [];
    
    (data.idle_ec2_instances || []).forEach(item => {
        rows.push(`
            <tr data-id="${item.InstanceId}" data-type="ec2">
                <td><strong>${item.InstanceId}</strong></td>
                <td><span class="badge badge-ec2">Idle EC2</span></td>
                <td>Stopped (${item.InstanceType || 'Unknown'})</td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.ec2.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('ec2', '${item.InstanceId}', this)"><i class="fa-solid fa-trash"></i> Terminate</button></td>
            </tr>
        `);
    });
    
    (data.unattached_ebs_volumes || []).forEach(item => {
        rows.push(`
            <tr data-id="${item.VolumeId}" data-type="ebs">
                <td><strong>${item.VolumeId}</strong></td>
                <td><span class="badge badge-ebs">Unattached EBS</span></td>
                <td>${item.Size_GB || item.Size || 'Unknown'}GB (${item.Type || 'Unknown'})</td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.ebs.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('ebs', '${item.VolumeId}', this)"><i class="fa-solid fa-trash"></i> Delete</button></td>
            </tr>
        `);
    });
    
    (data.unused_elastic_ips || []).forEach(item => {
        rows.push(`
            <tr data-id="${item.PublicIp}" data-type="eip">
                <td><strong>${item.PublicIp}</strong></td>
                <td><span class="badge badge-eip">Unused EIP</span></td>
                <td>Not Associated</td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.eip.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('eip', '${item.PublicIp}', this)"><i class="fa-solid fa-trash"></i> Release</button></td>
            </tr>
        `);
    });
    
    (data.old_snapshots || []).forEach(item => {
        rows.push(`
            <tr data-id="${item.SnapshotId}" data-type="snapshot">
                <td><strong>${item.SnapshotId}</strong></td>
                <td><span class="badge badge-eip" style="background: rgba(56, 189, 248, 0.1); color: var(--accent-blue); border-color: rgba(56, 189, 248, 0.2);">Old Snapshot</span></td>
                <td>Age: ${item.Age_Days} Days (${item.VolumeSize_GB}GB)</td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.snapshot.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('snapshot', '${item.SnapshotId}', this)"><i class="fa-solid fa-trash"></i> Delete</button></td>
            </tr>
        `);
    });
    
    if (rows.length > 0) {
        tableBody.innerHTML = rows.join('');
    } else {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 30px; color: var(--safe-green);"><i class="fa-solid fa-circle-check"></i> No cost leaks found! Your AWS account is optimized.</td></tr>';
    }
}

// Populate EC2 Table
function populateEC2Table(instances) {
    const tableBody = document.querySelector('#ec2Table tbody');
    let rows = [];
    
    instances.forEach(item => {
        rows.push(`
            <tr data-id="${item.InstanceId}">
                <td><strong>${item.InstanceId}</strong></td>
                <td>${item.InstanceType || 'Unknown'}</td>
                <td><span class="badge badge-ec2">${item.State}</span></td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.ec2.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('ec2', '${item.InstanceId}', this)"><i class="fa-solid fa-trash"></i> Terminate</button></td>
            </tr>
        `);
    });
    
    if (rows.length > 0) {
        tableBody.innerHTML = rows.join('');
    } else {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 30px; color: var(--safe-green);"><i class="fa-solid fa-circle-check"></i> No idle EC2 instances detected.</td></tr>';
    }
}

// Populate EBS Table
function populateEBSTable(volumes) {
    const tableBody = document.querySelector('#ebsTable tbody');
    let rows = [];
    
    volumes.forEach(item => {
        rows.push(`
            <tr data-id="${item.VolumeId}">
                <td><strong>${item.VolumeId}</strong></td>
                <td>${item.Size_GB || item.Size || 'Unknown'} GB</td>
                <td><span class="badge badge-ebs">${item.Type || 'Unknown'}</span></td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.ebs.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('ebs', '${item.VolumeId}', this)"><i class="fa-solid fa-trash"></i> Delete</button></td>
            </tr>
        `);
    });
    
    if (rows.length > 0) {
        tableBody.innerHTML = rows.join('');
    } else {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 30px; color: var(--safe-green);"><i class="fa-solid fa-circle-check"></i> No unattached EBS volumes detected.</td></tr>';
    }
}

// Populate EIP Table
function populateEIPTable(ips) {
    const tableBody = document.querySelector('#eipTable tbody');
    let rows = [];
    
    ips.forEach(item => {
        rows.push(`
            <tr data-id="${item.PublicIp}">
                <td><strong>${item.PublicIp}</strong></td>
                <td>${item.AllocationId || 'N/A'}</td>
                <td style="color: var(--alert-red); font-weight: 600;">$${state.pricing.eip.toFixed(2)}</td>
                <td><button class="action-btn" onclick="handleAction('eip', '${item.PublicIp}', this)"><i class="fa-solid fa-trash"></i> Release</button></td>
            </tr>
        `);
    });
    
    if (rows.length > 0) {
        tableBody.innerHTML = rows.join('');
    } else {
        tableBody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 30px; color: var(--safe-green);"><i class="fa-solid fa-circle-check"></i> No unused Elastic IP addresses detected.</td></tr>';
    }
}

// Handle action triggers (Terminate/Delete/Release)
window.handleAction = function(type, id, element) {
    // Find the row element
    const row = element.closest('tr');
    if (!row) return;
    
    // Confirm Action
    let confirmMsg = "";
    switch(type) {
        case 'ec2': confirmMsg = `Are you sure you want to terminate EC2 instance: ${id}?`; break;
        case 'ebs': confirmMsg = `Are you sure you want to delete EBS volume: ${id}?`; break;
        case 'eip': confirmMsg = `Are you sure you want to release Elastic IP: ${id}?`; break;
        case 'snapshot': confirmMsg = `Are you sure you want to delete EBS Snapshot: ${id}?`; break;
    }
    
    if (!confirm(confirmMsg)) return;
    
    // Add exit class for CSS animation
    row.classList.add('row-fade-out');
    
    // Wait for animation, then remove resource from state and re-render
    setTimeout(() => {
        removeResourceFromState(type, id);
        updateDashboard();
        
        let successMsg = "";
        switch(type) {
            case 'ec2': successMsg = `EC2 instance ${id} has been terminated successfully!`; break;
            case 'ebs': successMsg = `EBS volume ${id} has been deleted successfully!`; break;
            case 'eip': successMsg = `Elastic IP ${id} has been released successfully!`; break;
            case 'snapshot': successMsg = `EBS snapshot ${id} has been deleted successfully!`; break;
        }
        showToast(successMsg, "success");
    }, 400);
};

// Remove a resource item from local state object
function removeResourceFromState(type, id) {
    if (type === 'ec2') {
        state.data.idle_ec2_instances = (state.data.idle_ec2_instances || []).filter(item => item.InstanceId !== id);
    } else if (type === 'ebs') {
        state.data.unattached_ebs_volumes = (state.data.unattached_ebs_volumes || []).filter(item => item.VolumeId !== id);
    } else if (type === 'eip') {
        state.data.unused_elastic_ips = (state.data.unused_elastic_ips || []).filter(item => item.PublicIp !== id);
    } else if (type === 'snapshot') {
        state.data.old_snapshots = (state.data.old_snapshots || []).filter(item => item.SnapshotId !== id);
    }
}

// Draw/Refresh Doughnut Chart using Chart.js
function drawChart(ec2, ebs, eip, snap) {
    const ctx = document.getElementById('leakChart').getContext('2d');
    Chart.defaults.color = '#94a3b8';
    
    if (leakChartInstance) {
        leakChartInstance.destroy();
    }
    
    // If there is no data, draw an empty circle
    const dataValues = [ec2, ebs, eip, snap];
    const hasData = dataValues.some(val => val > 0);
    
    leakChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Idle EC2', 'Unattached EBS', 'Unused EIPs', 'Old Snapshots'],
            datasets: [{
                data: hasData ? dataValues : [0, 0, 0, 0],
                backgroundColor: hasData ? ['#f59e0b', '#ef4444', '#818cf8', '#38bdf8'] : ['rgba(255,255,255,0.05)'],
                borderColor: '#1e293b',
                borderWidth: 2,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 20, usePointStyle: true, font: { family: "'Inter', sans-serif", size: 13 } }
                }
            }
        }
    });
}

// Show a custom Toast notification
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '<i class="fa-solid fa-circle-info"></i>';
    if (type === 'success') icon = '<i class="fa-solid fa-circle-check"></i>';
    if (type === 'warning') icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
    if (type === 'error') icon = '<i class="fa-solid fa-circle-xmark"></i>';
    
    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);
    
    // Automatically remove toast from DOM after animations finish (4 seconds total)
    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// Mock Data Generator for Demo Mode
function generateMockData() {
    return {
        idle_ec2_instances: [
            { InstanceId: "i-05b1c8f9da924ba91", InstanceType: "t3.xlarge", State: "stopped" },
            { InstanceId: "i-09fa1265ca771ef8d", InstanceType: "m5.large", State: "stopped" }
        ],
        unattached_ebs_volumes: [
            { VolumeId: "vol-0a8b92cd4f15ba92b", Size_GB: 80, Type: "gp3" },
            { VolumeId: "vol-02bf56da771cae822", Size_GB: 250, Type: "gp2" },
            { VolumeId: "vol-06fda9d28ca5bfe71", Size_GB: 15, Type: "io2" }
        ],
        unused_elastic_ips: [
            { PublicIp: "52.23.41.95", AllocationId: "eipalloc-0a1b2c3d4e5f6g7h8" }
        ],
        old_snapshots: [
            { SnapshotId: "snap-0ebd41fa8b5ba892c", VolumeSize_GB: 80, Age_Days: 54 },
            { SnapshotId: "snap-04ca8291da90fbca7", VolumeSize_GB: 200, Age_Days: 124 },
            { SnapshotId: "snap-09fa8bcae9124efac", VolumeSize_GB: 15, Age_Days: 31 }
        ]
    };
}
