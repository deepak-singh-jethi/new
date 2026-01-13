// js/ui-manager.js
import { Store } from './store.js';

export function initManager() {
    renderMenuTab();
    
    // Tab Switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            const tab = e.target.dataset.tab;
            if(tab === 'mgr-menu') renderMenuTab();
            if(tab === 'mgr-tables') renderTableTab();
            if(tab === 'mgr-history') renderHistoryTab();
        });
    });
}

function renderMenuTab() {
    const menu = Store.getMenu();
    let html = `
        <h3>Menu Management</h3>
        <div style="margin-bottom: 1rem; border-bottom: 1px solid #ddd; padding-bottom: 1rem;">
            <h4>Add New Item</h4>
            <form id="add-item-form" style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 10px;">
                <input type="text" id="new-name" placeholder="Name" required>
                <input type="text" id="new-cat" placeholder="Category" required>
                <input type="number" id="new-price" placeholder="Price" required>
                <select id="new-veg"><option value="true">Veg</option><option value="false">Non-Veg</option></select>
                <button type="submit" class="btn-primary" style="padding: 0.5rem;">Add</button>
            </form>
        </div>
        <table>
            <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
    `;
    
    menu.forEach(item => {
        html += `
            <tr>
                <td>${item.name} ${item.veg ? '🟢' : '🔴'}</td>
                <td>${item.category}</td>
                <td>₹${item.price}</td>
                <td>${item.enabled ? 'Active' : 'Disabled'}</td>
                <td><button onclick="window.toggleItem(${item.id})">Toggle</button></td>
            </tr>
        `;
    });
    
    html += `</tbody></table>`;
    document.getElementById('mgr-content').innerHTML = html;

    // Attach Form Listener
    document.getElementById('add-item-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const newItem = {
            id: Date.now(),
            name: document.getElementById('new-name').value,
            category: document.getElementById('new-cat').value,
            price: Number(document.getElementById('new-price').value),
            veg: document.getElementById('new-veg').value === 'true',
            enabled: true
        };
        Store.addMenuItem(newItem);
        renderMenuTab();
    });
}

window.toggleItem = (id) => {
    Store.toggleMenuItem(id);
    renderMenuTab();
};

function renderTableTab() {
    const tables = Store.getTables();
    let html = `
        <h3>Table Settings</h3>
        <div style="display:flex; gap:10px; align-items:center; margin-bottom: 1rem;">
            <label>Total Tables:</label>
            <input type="number" id="table-count" value="${tables.length}" style="width: 80px;">
            <button id="save-tables" class="btn-primary" style="padding: 0.5rem;">Save</button>
        </div>
    `;
    document.getElementById('mgr-content').innerHTML = html;
    
    document.getElementById('save-tables').addEventListener('click', () => {
        const count = parseInt(document.getElementById('table-count').value);
        if(count > 0) {
            Store.updateTableSettings(count);
            alert('Tables updated');
        }
    });
}

function renderHistoryTab() {
    const history = Store.getHistory();
    let html = `<h3>Bill History</h3>
    <table><thead><tr><th>ID</th><th>Date</th><th>Type</th><th>Items</th><th>Total</th></tr></thead><tbody>`;
    
    history.forEach(bill => {
        const date = new Date(bill.createdAt).toLocaleString();
        html += `
            <tr>
                <td>#${bill.id.slice(-4)}</td>
                <td>${date}</td>
                <td>${bill.type} ${bill.tableId ? '('+bill.tableId+')' : ''}</td>
                <td>${bill.items.map(i => i.qty + 'x ' + i.name).join(', ')}</td>
                <td>₹${bill.total}</td>
            </tr>
        `;
    });
    html += `</tbody></table>`;
    document.getElementById('mgr-content').innerHTML = html;
}