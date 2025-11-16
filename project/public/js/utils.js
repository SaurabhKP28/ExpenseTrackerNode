/**
 * Utility functions for the expense tracker application
 * Enhanced with better date handling and user feedback
 */

/**
 * Formats a date to a readable string with improved error handling
 * @param {string|Date} dateInput - The date to format
 * @param {Object} options - Formatting options
 * @returns {string} - Formatted date string
 */
function formatDate(dateInput, options = {}) {
  try {
    // Handle various date formats
    let date;
    
    if (!dateInput) {
      return 'N/A';
    }
    
    
    if (dateInput instanceof Date) {
      date = dateInput;
    } else if (typeof dateInput === 'string') {
      // Try parsing ISO format first
      date = new Date(dateInput);
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        // Try parsing MM/DD/YYYY format
        const parts = dateInput.split(/[\/\-\.]/);
        if (parts.length === 3) {
          // Try both MM-DD-YYYY and YYYY-MM-DD formats
          date = new Date(parseInt(parts[2]), parseInt(parts[0]) - 1, parseInt(parts[1]));
          
          // If still invalid, try YYYY-MM-DD format
          if (isNaN(date.getTime())) {
            date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
          }
        }
      }
    } else if (typeof dateInput === 'number') {
      date = new Date(dateInput);
    }
    
    // If date is still invalid, return a default message
    if (!date || isNaN(date.getTime())) {
      console.warn('Invalid date input:', dateInput);
      return 'Invalid Date';
    }
    
    // Default options
    const defaultOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    };
    
    // Merge options
    const formatOptions = { ...defaultOptions, ...options };
    
    return date.toLocaleDateString('en-US', formatOptions);
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Date Error';
  }
}

/**
 * Format a number as currency with proper validation
 * @param {number|string} amount - The amount to format
 * @returns {string} - Formatted currency string
 */
function formatCurrency(amount) {
  if (amount === undefined || amount === null || amount === '') {
    return '$0.00';
  }
  
  // Convert to number if it's a string
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  // Check if it's a valid number
  if (isNaN(numericAmount)) {
    return '$0.00';
  }
  
  return '$' + numericAmount.toFixed(2);
}

/**
 * Capitalize the first letter of a string
 * @param {string} string - The string to capitalize
 * @returns {string} - Capitalized string
 */
function capitalizeFirstLetter(string) {
  if (!string || typeof string !== 'string') return '';
  return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate amount input
 * @param {string|number} amount - Amount to validate
 * @returns {Object} - Validation result with isValid and message
 */
function validateAmount(amount) {
  if (!amount || amount === '') {
    return { isValid: false, message: 'Amount is required' };
  }
  
  const numericAmount = parseFloat(amount);
  
  if (isNaN(numericAmount)) {
    return { isValid: false, message: 'Amount must be a valid number' };
  }
  
  if (numericAmount <= 0) {
    return { isValid: false, message: 'Amount must be greater than 0' };
  }
  
  if (numericAmount > 1000000) {
    return { isValid: false, message: 'Amount cannot exceed $1,000,000' };
  }
  
  return { isValid: true, message: '' };
}

/**
 * Debounce function to limit function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function to limit function calls
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} - Throttled function
 */
function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Generate a simple hash for cache keys
 * @param {string} str - String to hash
 * @returns {string} - Simple hash
 */
function simpleHash(str) {
  let hash = 0;
  if (str.length === 0) return hash.toString();
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString();
}

/**
 * Format number with commas for better readability
 * @param {number} num - Number to format
 * @returns {string} - Formatted number string
 */
function formatNumber(num) {
  if (typeof num !== 'number' || isNaN(num)) {
    return '0';
  }
  return num.toLocaleString();
}

/**
 * Get relative time string (e.g., "2 hours ago")
 * @param {Date|string} date - Date to compare
 * @returns {string} - Relative time string
 */
function getRelativeTime(date) {
  try {
    const now = new Date();
    const targetDate = new Date(date);
    
    if (isNaN(targetDate.getTime())) {
      return 'Unknown time';
    }
    
    const diffInSeconds = Math.floor((now - targetDate) / 1000);
    
    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 2592000) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else {
      return formatDate(targetDate);
    }
  } catch (error) {
    console.error('Error calculating relative time:', error);
    return 'Unknown time';
  }
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} - Success status
 */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'absolute';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return true;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Sanitize HTML to prevent XSS attacks
 * @param {string} str - String to sanitize
 * @returns {string} - Sanitized string
 */
function sanitizeHTML(str) {
  if (typeof str !== 'string') return '';
  
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
}

/**
 * Format file size in human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Export utilities for global use
window.utils = {
  formatDate,
  formatCurrency,
  capitalizeFirstLetter,
  isValidEmail,
  validateAmount,
  debounce,
  throttle,
  simpleHash,
  formatNumber,
  getRelativeTime,
  copyToClipboard,
  sanitizeHTML,
  formatFileSize
};

// Additional export for individual functions
window.formatDate = formatDate;
window.formatCurrency = formatCurrency;
window.capitalizeFirstLetter = capitalizeFirstLetter;