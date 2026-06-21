const NOTIFICATIONS_URL = '/api/notifications';

async function fetchNotifications() {
    try {
        const response = await fetch(NOTIFICATIONS_URL);
        const data = await response.json();
        renderTable(data);
    } catch (error) {
        console.error('Error fetching notifications:', error);
    }
}

function renderTable(data) {
    const tbody = document.getElementById('notifications-body');

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading">No notifications yet.</td></tr>';
        return;
    }

    tbody.innerHTML = data.map(item => `
        <tr>
            <td>#${item.id}</td>
            <td>${item.package_name}</td>
            <td>${item.title}</td>
            <td style="color: #cbd5e1"><code style="background: rgba(0,0,0,0.3); padding: 4px; border-radius: 4px; font-size: 0.85em;">${item.raw_data}</code></td>
            <td style="color: #94a3b8; white-space: nowrap;">${new Date(item.received_at).toLocaleString()}</td>
        </tr>
    `).join('');
}

// Initial fetch
fetchNotifications();

// Auto-refresh every 5 seconds
setInterval(fetchNotifications, 5000);
