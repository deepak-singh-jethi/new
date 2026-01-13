// js/store.js
import { db } from './firebase-config.js';

// --- INITIAL STATE ---
const DEFAULT_MENU = [
    { id: 1, name: 'Paneer Butter Masala', category: 'Main', price: 250, veg: true, enabled: true },
    { id: 2, name: 'Chicken Curry', category: 'Main', price: 320, veg: false, enabled: true },
    { id: 3, name: 'Butter Naan', category: 'Bread', price: 40, veg: true, enabled: true },
    { id: 4, name: 'Coke', category: 'Drinks', price: 60, veg: true, enabled: true }
];

const DEFAULT_TABLES = Array.from({ length: 5 }, (_, i) => ({
    id: `T${i + 1}`, name: `Table ${i + 1}`, status: 'VACANT', activeBillId: null
}));

// --- STATE MANAGEMENT ---
const State = {
    menu: JSON.parse(localStorage.getItem('menu')) || DEFAULT_MENU,
    tables: JSON.parse(localStorage.getItem('tables')) || DEFAULT_TABLES,
    activeBills: JSON.parse(localStorage.getItem('activeBills')) || {}, // Key: BillID, Value: BillObj
    history: JSON.parse(localStorage.getItem('billHistory')) || []
};

// --- PERSISTENCE HELPERS ---
function saveLocal(key) {
    if(key === 'menu') localStorage.setItem('menu', JSON.stringify(State.menu));
    if(key === 'tables') localStorage.setItem('tables', JSON.stringify(State.tables));
    if(key === 'activeBills') localStorage.setItem('activeBills', JSON.stringify(State.activeBills));
    if(key === 'billHistory') localStorage.setItem('billHistory', JSON.stringify(State.history));
}

// --- FIREBASE SYNC (ONE WAY: APP -> CLOUD) ---
async function syncToCloud(collection, data) {
    if (!db) return;
    try {
        await db.collection(collection).doc(String(data.id)).set(data, { merge: true });
    } catch (e) {
        console.warn('Offline: Data saved locally, sync failed.', e);
    }
}

// --- PUBLIC API ---

export const Store = {
    // READERS
    getMenu: () => State.menu,
    getTables: () => State.tables,
    getBill: (billId) => State.activeBills[billId],
    getHistory: () => State.history,

    // ACTIONS: TABLES
    updateTableSettings: (count) => {
        const currentCount = State.tables.length;
        if (count > currentCount) {
            for (let i = currentCount; i < count; i++) {
                State.tables.push({ id: `T${i + 1}`, name: `Table ${i + 1}`, status: 'VACANT', activeBillId: null });
            }
        } else if (count < currentCount) {
            // Only remove if vacant
            State.tables = State.tables.slice(0, count);
        }
        saveLocal('tables');
    },

    // ACTIONS: MENU
    addMenuItem: (item) => {
        State.menu.push(item);
        saveLocal('menu');
        syncToCloud('menu', item);
    },
    toggleMenuItem: (id) => {
        const item = State.menu.find(i => i.id == id);
        if(item) {
            item.enabled = !item.enabled;
            saveLocal('menu');
            syncToCloud('menu', item);
        }
    },

    // ACTIONS: BILLING
    startOrGetBill: (type, tableId) => {
        // If table has active bill, return it
        if (type === 'DINE_IN') {
            const table = State.tables.find(t => t.id === tableId);
            if (table.activeBillId) return State.activeBills[table.activeBillId];
            
            // Create new
            const newBill = {
                id: Date.now().toString(),
                type: 'DINE_IN',
                tableId: tableId,
                items: [],
                total: 0,
                status: 'OPEN',
                createdAt: new Date().toISOString()
            };
            
            State.activeBills[newBill.id] = newBill;
            table.status = 'OCCUPIED';
            table.activeBillId = newBill.id;
            
            saveLocal('activeBills');
            saveLocal('tables');
            return newBill;
        } else {
            // Take Away (Temporary bill, not stored in table grid)
            const newBill = {
                id: 'TA-' + Date.now().toString(),
                type: 'TAKE_AWAY',
                tableId: null,
                items: [],
                total: 0,
                status: 'OPEN',
                createdAt: new Date().toISOString()
            };
            State.activeBills[newBill.id] = newBill;
            saveLocal('activeBills');
            return newBill;
        }
    },

    addToCart: (billId, item) => {
        const bill = State.activeBills[billId];
        if (!bill) return;

        const existing = bill.items.find(i => i.itemId === item.id);
        if (existing) {
            existing.qty++;
        } else {
            bill.items.push({ itemId: item.id, name: item.name, price: item.price, qty: 1 });
        }
        Store.recalculate(billId);
    },

    updateQty: (billId, itemId, delta) => {
        const bill = State.activeBills[billId];
        if (!bill) return;
        
        const index = bill.items.findIndex(i => i.itemId === itemId);
        if (index === -1) return;

        bill.items[index].qty += delta;
        if (bill.items[index].qty <= 0) {
            bill.items.splice(index, 1);
        }
        Store.recalculate(billId);
    },

    recalculate: (billId) => {
        const bill = State.activeBills[billId];
        bill.total = bill.items.reduce((sum, i) => sum + (i.price * i.qty), 0);
        saveLocal('activeBills');
        // Notify UI (handled via direct re-render in controller usually)
    },

    finalizeBill: (billId) => {
        const bill = State.activeBills[billId];
        if (!bill) return;

        bill.status = 'CLOSED';
        bill.closedAt = new Date().toISOString();

        // Move to history
        State.history.unshift(bill);
        delete State.activeBills[billId];

        // Free up table if Dine In
        if (bill.type === 'DINE_IN' && bill.tableId) {
            const table = State.tables.find(t => t.id === bill.tableId);
            if (table) {
                table.status = 'VACANT';
                table.activeBillId = null;
            }
        }

        saveLocal('activeBills');
        saveLocal('tables');
        saveLocal('billHistory');
        
        // Sync to Firebase
        syncToCloud('bills', bill);
    }
};