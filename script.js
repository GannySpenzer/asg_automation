// Replace this with your Lambda Function URL
const LAMBDA_FUNCTION_URL = 'https://cmywerlvmmm37cw7nnohimzsxu0blpzq.lambda-url.us-east-1.on.aws/';

// Hardcoded instances
const INSTANCES = [
    { id: 'i-02b71b16246a0ff3e', name: 'ssm-poc-windows' },
    { id: 'i-0d5ef59e52d0170d6', name: 'MyInfra-EC2Instance' }
];

let selectedInstanceId = null;

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('isAuthenticated');
        window.location.href = 'login.html';
    }
}

// Load instances on page load
window.addEventListener('DOMContentLoaded', () => {
    loadInstances();
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('customDropdown');
        if (!dropdown.contains(e.target)) {
            closeDropdown();
        }
    });
});

// Toggle dropdown
function toggleDropdown() {
    const dropdownOptions = document.getElementById('dropdownOptions');
    const dropdownSelected = document.querySelector('.dropdown-selected');
    
    dropdownOptions.classList.toggle('show');
    dropdownSelected.classList.toggle('active');
}

// Close dropdown
function closeDropdown() {
    const dropdownOptions = document.getElementById('dropdownOptions');
    const dropdownSelected = document.querySelector('.dropdown-selected');
    
    dropdownOptions.classList.remove('show');
    dropdownSelected.classList.remove('active');
}

// Load instances into custom dropdown
function loadInstances() {
    const dropdownOptions = document.getElementById('dropdownOptions');
    dropdownOptions.innerHTML = '';
    
    INSTANCES.forEach(instance => {
        const option = document.createElement('div');
        option.className = 'dropdown-option';
        option.dataset.instanceId = instance.id;
        option.innerHTML = `
            <span class="option-name">${instance.name}</span>
            <span class="option-id">${instance.id}</span>
        `;
        option.onclick = () => selectInstance(instance.id, instance.name);
        dropdownOptions.appendChild(option);
    });
    
    // Load saved selection
    const savedInstanceId = localStorage.getItem('selectedInstanceId');
    if (savedInstanceId) {
        const savedInstance = INSTANCES.find(i => i.id === savedInstanceId);
        if (savedInstance) {
            selectInstance(savedInstance.id, savedInstance.name, false);
            checkStatus();
        }
    }
}

// Select instance from dropdown
function selectInstance(instanceId, instanceName, autoCheck = true) {
    selectedInstanceId = instanceId;
    localStorage.setItem('selectedInstanceId', instanceId);
    
    // Update selected text
    const selectedText = document.querySelector('.selected-text');
    selectedText.innerHTML = `
        <span style="font-weight: 600;">${instanceName}</span>
        <span style="font-family: 'Courier New', monospace; color: #1a1a1a; margin-left: 10px; background: rgba(209, 255, 121, 0.2); padding: 2px 8px; border-radius: 4px; border: 1px solid #D1FF79;">${instanceId}</span>
    `;
    
    // Update selected option styling
    document.querySelectorAll('.dropdown-option').forEach(opt => {
        opt.classList.remove('selected');
        if (opt.dataset.instanceId === instanceId) {
            opt.classList.add('selected');
        }
    });
    
    closeDropdown();
    
    // Auto-check status when instance is selected
    if (autoCheck) {
        checkStatus();
    }
}

function getInstanceId() {
    if (!selectedInstanceId) {
        showResponse('Please select an EC2 instance', 'error');
        return null;
    }
    return selectedInstanceId;
}

function updateStatusDisplay(state) {
    const statusDisplay = document.getElementById('statusDisplay');
    const statusIcon = statusDisplay.querySelector('.status-icon');
    const statusText = statusDisplay.querySelector('.status-text');
    
    statusDisplay.className = 'status-display';
    
    switch(state.toLowerCase()) {
        case 'running':
            statusDisplay.classList.add('running');
            statusIcon.textContent = '🟢';
            statusText.textContent = 'Running';
            break;
        case 'stopped':
            statusDisplay.classList.add('stopped');
            statusIcon.textContent = '🔴';
            statusText.textContent = 'Stopped';
            break;
        case 'pending':
        case 'stopping':
        case 'starting':
            statusDisplay.classList.add('pending');
            statusIcon.textContent = '🟡';
            statusText.textContent = state.charAt(0).toUpperCase() + state.slice(1);
            break;
        default:
            statusIcon.textContent = '⚪';
            statusText.textContent = 'Unknown';
    }
}

function showResponse(message, type = 'success') {
    const responseArea = document.getElementById('responseArea');
    responseArea.textContent = message;
    responseArea.className = 'response-area show ' + type;
    
    setTimeout(() => {
        responseArea.classList.remove('show');
    }, 5000);
}

function disableButtons(disabled) {
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        btn.disabled = disabled;
        if (disabled) {
            btn.classList.add('loading');
        } else {
            btn.classList.remove('loading');
        }
    });
}

async function makeRequest(action, instanceId) {
    try {
        disableButtons(true);
        
        const response = await fetch(LAMBDA_FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: action,
                instanceId: instanceId
            })
        });

        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }

        return data;
    } catch (error) {
        throw error;
    } finally {
        disableButtons(false);
    }
}

async function checkStatus() {
    const instanceId = getInstanceId();
    if (!instanceId) return;

    try {
        const data = await makeRequest('status', instanceId);
        
        if (data.state) {
            updateStatusDisplay(data.state);
            showResponse(`Instance status: ${data.state}`, 'success');
        } else {
            showResponse(data.message || 'Status retrieved', 'success');
        }
    } catch (error) {
        showResponse(`Error: ${error.message}`, 'error');
    }
}

async function startInstance() {
    const instanceId = getInstanceId();
    if (!instanceId) return;

    if (!confirm('Are you sure you want to start this EC2 instance?')) {
        return;
    }

    try {
        const data = await makeRequest('start', instanceId);
        
        if (data.state) {
            updateStatusDisplay(data.state);
        }
        showResponse(data.message || 'Instance start initiated', 'success');
    } catch (error) {
        showResponse(`Error: ${error.message}`, 'error');
    }
}

async function stopInstance() {
    const instanceId = getInstanceId();
    if (!instanceId) return;

    if (!confirm('Are you sure you want to stop this EC2 instance?')) {
        return;
    }

    try {
        const data = await makeRequest('stop', instanceId);
        
        if (data.state) {
            updateStatusDisplay(data.state);
        }
        showResponse(data.message || 'Instance stop initiated', 'success');
    } catch (error) {
        showResponse(`Error: ${error.message}`, 'error');
    }
}
