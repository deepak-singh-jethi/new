// js/app.js
import { initBilling } from './ui-billing.js';
import { initManager } from './ui-manager.js';

// Init Logic
document.addEventListener('DOMContentLoaded', () => {
    initBilling();
    initManager();
    startClock();
});

// Navigation Router
const billingScreen = document.getElementById('billing-screen');
const managerScreen = document.getElementById('manager-screen');
const navBtn = document.getElementById('nav-btn');

navBtn.addEventListener('click', () => {
    if(navBtn.textContent === 'Manager') {
        billingScreen.classList.remove('active');
        billingScreen.classList.add('hidden');
        managerScreen.classList.remove('hidden');
        managerScreen.classList.add('active');
        navBtn.textContent = 'Back to Billing';
    } else {
        managerScreen.classList.remove('active');
        managerScreen.classList.add('hidden');
        billingScreen.classList.remove('hidden');
        billingScreen.classList.add('active');
        navBtn.textContent = 'Manager';
        // Refresh billing UI in case tables changed
        initBilling(); 
    }
});

function startClock() {
    setInterval(() => {
        const now = new Date();
        document.getElementById('live-clock').textContent = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    }, 1000);
}