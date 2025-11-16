/**
 * Main entry point for the expense tracker application.
 * This script initializes the app and handles global functionality.
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('ExpenseTracker application initialized');
  
  // Check for token and redirect if needed
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/login.html';
    return;
  }
  
  // Initialize global variables
  window.appState = {
    isAuthenticated: !!token,
    currentUser: null,
    expenses: [],
    pagination: {
      currentPage: 1,
      itemsPerPage: 10,
      totalItems: 0
    }
  };
  
  // Global error handler
  window.addEventListener('error', function(event) {
    console.error('Global error:', event.error);
  });
  
  // Global unhandled promise rejection handler
  window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
  });
  
  // Set up global logout function
  window.logout = function() {
    // Clear token
    localStorage.removeItem('token');
    
    // Clear any cached data
    window.appState = null;
    
    // Redirect to login
    window.location.href = '/login.html';
  };
  
  // Set up global navigation helpers
  window.navigateTo = function(path) {
    window.location.href = path;
  };
  
  // Global utility for making authenticated requests
  window.authenticatedFetch = async function(url, options = {}) {
    const token = localStorage.getItem('token');
    
    if (!token) {
      window.location.href = '/login.html';
      throw new Error('No authentication token found');
    }
    
    const defaultOptions = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    };
    
    const finalOptions = { ...defaultOptions, ...options };
    
    try {
      const response = await fetch(url, finalOptions);
      
      // Handle unauthorized responses
      if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/login.html';
        throw new Error('Session expired. Please login again.');
      }
      
      return response;
    } catch (error) {
      console.error('Authenticated fetch error:', error);
      throw error;
    }
  };
  
  // Performance monitoring
  if ('performance' in window) {
    window.addEventListener('load', () => {
      const loadTime = performance.now();
      console.log(`Page loaded in ${loadTime.toFixed(2)}ms`);
    });
  }
  
  // Service worker registration (if available)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('Service Worker registered:', registration);
      })
      .catch(error => {
        console.log('Service Worker registration failed:', error);
      });
  }
  
  console.log('Main application setup complete');
});

// Global keyboard shortcuts
document.addEventListener('keydown', function(event) {
  // Alt + N: Focus on new expense form
  if (event.altKey && event.key === 'n') {
    event.preventDefault();
    const amountInput = document.getElementById('amount');
    if (amountInput) {
      amountInput.focus();
    }
  }
  
  // Alt + L: Toggle leaderboard
  if (event.altKey && event.key === 'l') {
    event.preventDefault();
    const leaderboardBtn = document.getElementById('leaderboard-btn');
    if (leaderboardBtn) {
      leaderboardBtn.click();
    }
  }
  
  // Escape: Close any open modals or reset forms
  if (event.key === 'Escape') {
    // Reset form if focused
    const activeElement = document.activeElement;
    if (activeElement && activeElement.form) {
      activeElement.form.reset();
      activeElement.blur();
    }
  }
});

// Global click handler for improved UX
document.addEventListener('click', function(event) {
  // Add ripple effect to buttons
  if (event.target.matches('.btn, .btn-outline, .page-button, .page-number')) {
    createRippleEffect(event);
  }
});

// Create ripple effect for buttons
function createRippleEffect(event) {
  const button = event.target;
  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = event.clientX - rect.left - size / 2;
  const y = event.clientY - rect.top - size / 2;
  
  const ripple = document.createElement('span');
  ripple.style.cssText = `
    position: absolute;
    width: ${size}px;
    height: ${size}px;
    left: ${x}px;
    top: ${y}px;
    background: rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    transform: scale(0);
    animation: ripple 0.6s linear;
    pointer-events: none;
  `;
  
  // Add ripple animation CSS if not exists
  if (!document.querySelector('#ripple-animation')) {
    const style = document.createElement('style');
    style.id = 'ripple-animation';
    style.textContent = `
      @keyframes ripple {
        to {
          transform: scale(2);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
  }
  
  // Set button position to relative if not already
  const buttonStyle = window.getComputedStyle(button);
  if (buttonStyle.position === 'static') {
    button.style.position = 'relative';
  }
  button.style.overflow = 'hidden';
  
  button.appendChild(ripple);
  
  // Remove ripple after animation
  setTimeout(() => {
    ripple.remove();
  }, 600);
}