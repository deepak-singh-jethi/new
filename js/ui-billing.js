// js/ui-billing.js
import { Store } from './store.js';

let currentBillId = null;

export function initBilling() {
    renderTables();
    renderMenu();

    // Search Filter
    document.getElementById('menu-search').addEventListener('input', (e) => {
        renderMenu(e.target.value);
    });

    // Dine In / Take Away Toggles
    document.getElementById('btn-dine-in').addEventListener('click', () => {
        switchMode('DINE_IN');
    });
    document.getElementById('btn-take-away').addEventListener('click', () => {
        switchMode('TAKE_AWAY');
    });

    // Generate Bill
    document.getElementById('btn-generate-bill').addEventListener('click', () => {
        if(confirm('Finalize and close bill?')) {
            Store.finalizeBill(currentBillId);
            currentBillId = null;
            renderCart();
            renderTables();
            switchMode('DINE_IN'); // Reset to default
        }
    });
}

function switchMode(mode) {
    if(mode === 'DINE_IN') {
        document.getElementById('btn-dine-in').classList.add('active');
        document.getElementById('btn-take-away').classList.remove('active');
        document.getElementById('table-grid').style.opacity = '1';
        document.getElementById('table-grid').style.pointerEvents = 'auto';
        currentBillId = null; // Wait for table selection
        renderCart();
    } else {
        document.getElementById('btn-dine-in').classList.remove('active');
        document.getElementById('btn-take-away').classList.add('active');
        document.getElementById('table-grid').style.opacity = '0.5';
        document.getElementById('table-grid').style.pointerEvents = 'none';
        
        // Start Takeaway Bill immediately
        const bill = Store.startOrGetBill('TAKE_AWAY');
        currentBillId = bill.id;
        renderCart();
    }
}

function renderTables() {
    const tables = Store.getTables();
    const grid = document.getElementById('table-grid');
    grid.innerHTML = tables.map(t => `
        <div class="table-card ${t.status === 'OCCUPIED' ? 'occupied' : ''}" 
             onclick="window.selectTable('${t.id}')">
            <h3>${t.name}</h3>
            <small>${t.status}</small>
            ${t.activeBillId ? '<div>🔴 Busy</div>' : ''}
        </div>
    `).join('');
}

// Global hook for onClick
window.selectTable = (tableId) => {
    // Highlight table visually
    const cards = document.querySelectorAll('.table-card');
    cards.forEach(c => c.classList.remove('active-selection'));
    // (In a real DOM approach, we'd reference the element better, skipping for brevity)
    
    const bill = Store.startOrGetBill('DINE_IN', tableId);
    currentBillId = bill.id;
    renderCart();
    renderTables(); // To show status
};

function renderMenu(filter = '') {
    const menu = Store.getMenu().filter(i => i.enabled);
    const container = document.getElementById('menu-grid');
    
    const filtered = menu.filter(i => i.name.toLowerCase().includes(filter.toLowerCase()));

    container.innerHTML = filtered.map(item => `
        <div class="menu-item ${item.veg ? 'veg' : 'non-veg'}" 
             onclick="window.addToBill(${item.id})">
            <h4>${item.name}</h4>
            <div>₹${item.price}</div>
        </div>
    `).join('');
}

window.addToBill = (itemId) => {
    if(!currentBillId) {
        alert("Please select a Table or Take-Away mode first.");
        return;
    }
    const item = Store.getMenu().find(i => i.id === itemId);
    Store.addToCart(currentBillId, item);
    renderCart();
};

function renderCart() {
    const targetName = document.getElementById('active-target-name');
    const list = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    const genBtn = document.getElementById('btn-generate-bill');

    if(!currentBillId) {
        targetName.textContent = "Select Table";
        list.innerHTML = `<div style="text-align:center; padding:2rem; color:#888;">No Bill Active</div>`;
        totalEl.textContent = "0";
        genBtn.disabled = true;
        return;
    }

    const bill = Store.getBill(currentBillId);
    if(!bill) {
        // Bill might have been finalized
        currentBillId = null;
        renderCart(); 
        return;
    }

    targetName.textContent = bill.type === 'DINE_IN' 
        ? `Table ${bill.tableId} (${bill.status})` 
        : `Take Away #${bill.id.slice(-4)}`;

    list.innerHTML = bill.items.map(item => `
        <div class="cart-row">
            <div>
                <strong>${item.name}</strong><br>
                <small>₹${item.price} x ${item.qty}</small>
            </div>
            <div class="qty-ctrl">
                <button class="qty-btn" onclick="window.modQty(${item.itemId}, -1)">-</button>
                <span>${item.qty}</span>
                <button class="qty-btn" onclick="window.modQty(${item.itemId}, 1)">+</button>
            </div>
            <div>₹${item.price * item.qty}</div>
        </div>
    `).join('');

    totalEl.textContent = bill.total;
    genBtn.disabled = bill.items.length === 0;
}

window.modQty = (itemId, delta) => {
    Store.updateQty(currentBillId, itemId, delta);
    renderCart();
};