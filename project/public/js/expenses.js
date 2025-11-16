/**
 * Enhanced expenses.js - Real-time expense management without page reloads
 */
document.addEventListener('DOMContentLoaded', function() {
  // Check if user is authenticated and premium
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/login.html';
    return;
  }

  checkPremiumStatus();
  loadUserProfile();

  // DOM Elements
  const expenseForm = document.getElementById('expense-form');
  const expensesContainer = document.getElementById('expenses-container');
  const leaderboardBtn = document.getElementById('leaderboard-btn');
  const leaderboard = document.getElementById('leaderboard');
  const leaderboardContainer = document.getElementById('leaderboard-container');
  const reportTypeSelect = document.getElementById('report-type');
  const viewReportBtn = document.getElementById('view-report-btn');
  const downloadReportBtn = document.getElementById('download-report-btn');
  const reportContainer = document.getElementById('report-container');
  const itemsPerPageSelect = document.getElementById('items-per-page');
  const userNameElement = document.getElementById('user-name');
  const userEmailElement = document.getElementById('user-email');

  // State variables
  let isLeaderboardVisible = false;
  let currentExpenses = []; // Store current page expenses locally
  
  // Initialize pagination
  const pagination = window.createPagination({
    initialItemsPerPage: parseInt(itemsPerPageSelect?.value || '10', 10),
    onChange: (state) => {
      loadExpenses(state.page, state.itemsPerPage);
    }
  });

  // Load user profile data from API
  async function loadUserProfile() {
    try {
      const response = await fetch('/auth/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user profile');
      }

      const user = await response.json();
      userNameElement.textContent = user.name || 'No Name';
      userEmailElement.textContent = user.email || 'No Email';

    } catch (error) {
      console.error('Error loading user profile:', error);
      userNameElement.textContent = 'Error loading';
      userEmailElement.textContent = '';
    }
  }
  
  // Check if user is actually premium
  async function checkPremiumStatus() {
    try {
      const response = await fetch('/auth/check-premium', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to check premium status');
      }
      
      const data = await response.json();
      
      if (!data.isPremium) {
        window.location.href = '/expense.html';
      }
    } catch (error) {
      console.error('Error checking premium status:', error);
      window.location.href = '/expense.html';
    }
  }
  
  // Initialize by loading expenses for the first page
  loadExpenses(1, parseInt(itemsPerPageSelect?.value || '10', 10));
  
  // Add expense form submission - NO PAGE RELOAD
  if (expenseForm) {
    expenseForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      try {
        const amount = document.getElementById('amount').value;
        const category = document.getElementById('category').value;
        const description = document.getElementById('description').value;
        const frequency = document.getElementById('frequency').value;
        
        if (!amount || !category) {
          showMessage('Please fill in all required fields', 'error');
          return;
        }
        
        const expenseData = {
          amount: parseFloat(amount),
          category,
          description,
          frequency
        };
        
        // Show loading state in button
        const submitBtn = expenseForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading"></span> Adding...';
        
        const response = await fetch('/expense', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(expenseData)
        });
        
        // Reset button state
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to add expense');
        }
        
        const newExpense = await response.json();
        
        // Clear form
        expenseForm.reset();
        
        // Show success message
        showMessage('Expense added successfully', 'success');
        
        
        await addExpenseToCurrentView(newExpense);
        
        // Update leaderboard if visible
        if (isLeaderboardVisible) {
          await fetchLeaderboard();
        }
        
      } catch (error) {
        showMessage(error.message, 'error');
      }
    });
  }
  
  
  async function addExpenseToCurrentView(newExpense) {
    const state = pagination.getState();
    
    
    if (state.currentPage === 1) {
      
      if (currentExpenses.length >= state.itemsPerPage) {
        
        currentExpenses.pop();
      }
      
     
      currentExpenses.unshift(newExpense);
      
      
      updateExpensesList(currentExpenses);
      
      
      pagination.setTotalItems(pagination.getState().totalItems + 1);
    } else {
      
      loadExpenses(state.currentPage, state.itemsPerPage);
    }
  }
  
  // Leaderboard toggle
  if (leaderboardBtn) {
    leaderboardBtn.addEventListener('click', function() {
      if (isLeaderboardVisible) {
        leaderboard.style.display = 'none';
        leaderboardBtn.textContent = 'Show Leaderboard';
      } else {
        fetchLeaderboard();
        leaderboard.style.display = 'block';
        leaderboardBtn.textContent = 'Hide Leaderboard';
      }
      
      isLeaderboardVisible = !isLeaderboardVisible;
    });
  }
  
  // Report buttons
  if (viewReportBtn) {
    viewReportBtn.addEventListener('click', function() {
      const reportType = reportTypeSelect.value;
      generateReport(reportType);
    });
  }
  
  if (downloadReportBtn) {
    downloadReportBtn.addEventListener('click', function() {
      const reportType = reportTypeSelect.value;
      downloadReport(reportType);
    });
  }
  
  // Function to load expenses with pagination
  async function loadExpenses(page, limit) {
    try {
      if (!expensesContainer) return;
      
      expensesContainer.innerHTML = '<div class="text-center"><div class="loading"></div><p>Loading expenses...</p></div>';
      
      const response = await fetch(`/expense?page=${page}&limit=${limit}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch expenses');
      }
      
      const data = await response.json();
      const expenses = data.expenses || [];
      const totalItems = data.total || 0;
      
      // Store current expenses
      currentExpenses = expenses;
      
      
      pagination.setTotalItems(totalItems);
      
      // Update UI
      updateExpensesList(expenses);
      
    } catch (error) {
      showMessage(error.message, 'error');
      if (expensesContainer) {
        expensesContainer.innerHTML = '<p class="text-center">Error loading expenses</p>';
      }
    }
  }
  
  // Function to update the expenses list UI
  function updateExpensesList(expenses) {
    if (!expensesContainer) return;
    
    if (expenses.length === 0) {
      expensesContainer.innerHTML = '<p class="text-center">No expenses found. Add your first expense!</p>';
      return;
    }
    
    expensesContainer.innerHTML = '';
    
    expenses.forEach(expense => {
      const expenseItem = document.createElement('div');
      expenseItem.className = 'expense-item';
      expenseItem.id = `expense-${expense.id}`;
      
      // Format date using the utility function
      const formattedDate = window.utils.formatDate(expense.createdAt);
      
      expenseItem.innerHTML = `
        <div class="expense-info">
          <div class="expense-title">${expense.description || 'Untitled Expense'}</div>
          <div class="expense-meta">
            <span class="expense-category category-${expense.category}">${expense.category}</span>
            <span>${formattedDate}</span>
            ${expense.frequency ? `<span> • ${expense.frequency}</span>` : ''}
          </div>
        </div>
        <div class="expense-amount">${window.utils.formatCurrency(expense.amount)}</div>
        <div class="expense-actions">
          <button class="btn-danger btn-sm delete-expense" data-id="${expense.id}">Delete</button>
        </div>
      `;
      
      expensesContainer.appendChild(expenseItem);
      
      // Add event listeners for delete button
      const deleteBtn = expenseItem.querySelector('.delete-expense');
      deleteBtn.addEventListener('click', () => {
        deleteExpense(expense.id);
      });
    });
  }
  

  // Function to delete expense with smart pagination
  async function deleteExpense(expenseId) {
  if (!confirm('Are you sure you want to delete this expense? This action cannot be undone.')) {
    return;
  }

  const expenseElement = document.getElementById(`expense-${expenseId}`);
  if (expenseElement) {
    expenseElement.classList.add('removing');
  }

  try {
    const response = await fetch(`/expense/${expenseId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to delete expense');
    }

    showMessage('Expense deleted successfully', 'success');

    // Update in-memory list
    currentExpenses = currentExpenses.filter(exp => exp.id !== expenseId);

    // Update pagination count
    const state = pagination.getState();
    const newTotalItems = state.totalItems - 1;
    pagination.setTotalItems(newTotalItems);

   
    if (currentExpenses.length === 0 && state.currentPage > 1) {
      const newPage = state.currentPage - 1;
      loadExpenses(newPage, state.itemsPerPage); 
      return;
    }

    
    updateExpensesList(currentExpenses);

    
    if (currentExpenses.length === 0) {
      document.getElementById('expenses-container').innerHTML =
        '<p class="text-center">No expenses on this page.</p>';
    }

    // Update leaderboard if visible
    if (isLeaderboardVisible) {
      await fetchLeaderboard();
    }

  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    if (expenseElement) {
      expenseElement.classList.remove('removing');
    }
  }
}

  
  // Function to fetch leaderboard data
  async function fetchLeaderboard() {
    try {
      if (!leaderboardContainer) return;
      
      leaderboardContainer.innerHTML = '<div class="text-center"><div class="loading"></div><p>Loading leaderboard...</p></div>';
      
      const response = await fetch('/leaderboard', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch leaderboard');
      }
      
      const leaderboardData = await response.json();
      
      if (leaderboardData.length === 0) {
        leaderboardContainer.innerHTML = '<p class="text-center">No leaderboard data available yet.</p>';
        return;
      }
      
      leaderboardContainer.innerHTML = '';
      
      leaderboardData.forEach((user, index) => {
        const leaderboardItem = document.createElement('div');
        leaderboardItem.className = 'leaderboard-item';
        
        leaderboardItem.innerHTML = `
          <div class="leaderboard-rank">${index + 1}</div>
          <div class="leaderboard-user">${user.name}</div>
          <div class="leaderboard-amount">${window.utils.formatCurrency(user.totalExpense)}</div>
        `;
        
        leaderboardContainer.appendChild(leaderboardItem);
      });
      
    } catch (error) {
      showMessage(error.message, 'error');
      leaderboardContainer.innerHTML = '<p class="text-center">Error loading leaderboard</p>';
    }
  }
  


  // Function to generate expense report based on selected timeframe
  async function generateReport(timeframe) {
    try {
      if (!reportContainer) return;

      reportContainer.innerHTML = '<div class="text-center"><div class="loading"></div><p>Generating report...</p></div>';

      const response = await fetch(`/expense/report/${timeframe}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to generate report');
      }

      const reportData = await response.json();

      // Filter expenses based on timeframe and frequency
      const filteredExpenses = filterExpensesByTimeframe(reportData.expenses, timeframe);

      // Calculate totals for filtered expenses
      const totalAmount = filteredExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
      
      // Calculate category totals for filtered expenses
      const categoryTotals = {};
      filteredExpenses.forEach(expense => {
        const category = expense.category || 'Other';
        categoryTotals[category] = (categoryTotals[category] || 0) + parseFloat(expense.amount || 0);
      });

      // Build the report UI
      let reportHTML = `
        <div class="report-card">
          <h3>${window.utils.capitalizeFirstLetter(timeframe)} Expense Report</h3>
          <div class="report-stats">
            <div class="stat-card">
              <div class="stat-title">Total Expenses</div>
              <div class="stat-value">${window.utils.formatCurrency(totalAmount)}</div>
            </div>
            <div class="stat-card">
              <div class="stat-title">Number of Expenses</div>
              <div class="stat-value">${filteredExpenses.length}</div>
            </div>
          </div>
      `;

      // Add category breakdown
      if (Object.keys(categoryTotals).length > 0) {
        reportHTML += '<h4>Expenses by Category</h4><div class="category-breakdown">';
        Object.entries(categoryTotals).forEach(([category, total]) => {
          reportHTML += `
            <div class="expense-item">
              <div class="expense-info">
                <div class="expense-title">${category}</div>
              </div>
              <div class="expense-amount">${window.utils.formatCurrency(total)}</div>
            </div>
          `;
        });
        reportHTML += '</div>';
      }

      // Add expense details
      if (filteredExpenses.length > 0) {
        reportHTML += '<h4>Expense Details</h4>';
        filteredExpenses.forEach(expense => {
          const formattedDate = window.utils.formatDate(expense.createdAt);
          reportHTML += `
            <div class="expense-item">
              <div class="expense-info">
                <div class="expense-title">${expense.description || 'Untitled Expense'}</div>
                <div class="expense-meta">
                  <span class="expense-category category-${expense.category}">${expense.category}</span>
                  <span>${formattedDate}</span>
                  ${expense.frequency ? `<span> • ${expense.frequency}</span>` : ''}
                </div>
              </div>
              <div class="expense-amount">${window.utils.formatCurrency(expense.amount)}</div>
            </div>
          `;
        });
      } else {
        reportHTML += '<p class="text-center">No expenses found for this period.</p>';
      }

      reportHTML += '</div>';
      reportContainer.innerHTML = reportHTML;

    } catch (error) {
      console.error('Error generating report:', error);
      reportContainer.innerHTML = '<p class="text-center">Error generating report</p>';
    }
  }

  


/**
 * Filter expenses by time frame based on user's selected report type at the time of adding the expense.
 * @param {Array} expenses - List of all expenses
 * @param {String} timeframe - Report filter selected by user (daily, weekly, monthly, all)
 * @returns {Array} - Filtered list of expenses
 */
function filterExpensesByTimeframe(expenses, timeframe) {
  if (timeframe === 'all') {
    // Show all expenses regardless of frequency or date
    return expenses;
  }

  const now = new Date();

  return expenses.filter(expense => {
    const expenseDate = new Date(expense.createdAt);
    const frequency = expense.frequency;

    // Check if expense matches the selected report type
    if (frequency !== timeframe) return false;

    if (timeframe === 'daily') {
      return expenseDate.toDateString() === now.toDateString();
    } else if (timeframe === 'weekly') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(now.getDate() - 7);
      return expenseDate >= oneWeekAgo && expenseDate <= now;
    } else if (timeframe === 'monthly') {
      const oneMonthAgo = new Date();
      oneMonthAgo.setDate(now.getDate() - 30);
      return expenseDate >= oneMonthAgo && expenseDate <= now;
    }

    return false;
  });
}


// Function to generate expense report based on selected timeframe
async function generateReport(timeframe) {
  try {
    if (!reportContainer) return;

    reportContainer.innerHTML = '<div class="text-center"><div class="loading"></div><p>Generating report...</p></div>';

    const response = await fetch(`/expense/report/${timeframe === 'all' ? 'monthly' : timeframe}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to generate report');
    }

    const reportData = await response.json();

    // Filter expenses based on timeframe and frequency
    const filteredExpenses = filterExpensesByTimeframe(reportData.expenses, timeframe);

    // Calculate totals for filtered expenses
    const totalAmount = filteredExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);

    // Calculate category totals for filtered expenses
    const categoryTotals = {};
    filteredExpenses.forEach(expense => {
      const category = expense.category || 'Other';
      categoryTotals[category] = (categoryTotals[category] || 0) + parseFloat(expense.amount || 0);
    });

    // Build the report UI
    let reportHTML = `
      <div class="report-card">
        <h3>${timeframe === 'all' ? 'All Expense' : window.utils.capitalizeFirstLetter(timeframe)} Expense Report</h3>
        <div class="report-stats">
          <div class="stat-card">
            <div class="stat-title">Total Expenses</div>
            <div class="stat-value">${window.utils.formatCurrency(totalAmount)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-title">Number of Expenses</div>
            <div class="stat-value">${filteredExpenses.length}</div>
          </div>
        </div>
    `;

    // Add category breakdown
    if (Object.keys(categoryTotals).length > 0) {
      reportHTML += '<h4>Expenses by Category</h4><div class="category-breakdown">';
      Object.entries(categoryTotals).forEach(([category, total]) => {
        reportHTML += `
          <div class="expense-item">
            <div class="expense-info">
              <div class="expense-title">${category}</div>
            </div>
            <div class="expense-amount">${window.utils.formatCurrency(total)}</div>
          </div>
        `;
      });
      reportHTML += '</div>';
    }

    // Add expense details
    if (filteredExpenses.length > 0) {
      reportHTML += '<h4>Expense Details</h4>';
      filteredExpenses.forEach(expense => {
        const formattedDate = window.utils.formatDate(expense.createdAt);
        reportHTML += `
          <div class="expense-item">
            <div class="expense-info">
              <div class="expense-title">${expense.description || 'Untitled Expense'}</div>
              <div class="expense-meta">
                <span class="expense-category category-${expense.category}">${expense.category}</span>
                <span>${formattedDate}</span>
                ${expense.frequency ? `<span> • ${expense.frequency}</span>` : ''}
              </div>
            </div>
            <div class="expense-amount">${window.utils.formatCurrency(expense.amount)}</div>
          </div>
        `;
      });
    } else {
      reportHTML += '<p class="text-center">No expenses found for this period.</p>';
    }

    reportHTML += '</div>';
    reportContainer.innerHTML = reportHTML;

  } catch (error) {
    console.error('Error generating report:', error);
    reportContainer.innerHTML = '<p class="text-center">Error generating report</p>';
  }
}



// Function to download report as CSV
async function downloadReport(timeframe) {
  const errorElement = document.getElementById('download-error');
  const linkDiv = document.getElementById('downloaded-file-link');
  if (errorElement) errorElement.textContent = '';
  if (linkDiv) linkDiv.innerHTML = '';

  try {
    // Always fetch all expenses for 'all' report, otherwise fetch by timeframe
    const fetchTimeframe = timeframe === 'all' ? 'monthly' : timeframe;
    const response = await fetch(`/expense/report/${fetchTimeframe}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to generate report: ${response.statusText}`);
    }

    const reportData = await response.json();

    // Filter expenses based on timeframe
    const filteredExpenses = filterExpensesByTimeframe(reportData.expenses, timeframe);

    if (filteredExpenses.length === 0) {
      if (errorElement) errorElement.textContent = 'No expenses to download for this period.';
      return;
    }

    let csvContent = 'ID,Date,Description,Category,Amount,Frequency\n';

    filteredExpenses.forEach(expense => {
      const id = expense.id || '';
      const rawDate = expense.createdAt;
      let formattedDate = '';

      if (rawDate) {
        const parsedDate = new Date(rawDate);
        if (!isNaN(parsedDate.getTime())) {
          formattedDate = parsedDate.toISOString().split('T')[0];
        } else {
          formattedDate = 'Invalid Date';
        }
      } else {
        formattedDate = 'No Date';
      }

      const description = (expense.description || '').replace(/"/g, '""');
      const category = expense.category || '';
      const amount = parseFloat(expense.amount || 0).toFixed(2);
      const frequency = expense.frequency || '';

      csvContent += `${id},${formattedDate},"${description}",${category},${amount},${frequency}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', `${timeframe}-expense-report.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    if (linkDiv) linkDiv.innerHTML = `<span class="success-message">✓ CSV file downloaded successfully</span>`;
  } catch (error) {
    console.error('CSV download error:', error);
   if (errorElement) errorElement.textContent = error.message || 'An error occurred while downloading the report.';
  }
}
  
  // Simple message display function
  function showMessage(message, type = 'info') {
    // Create or get message container
    let messageContainer = document.querySelector('.message-container');
    if (!messageContainer) {
      messageContainer = document.createElement('div');
      messageContainer.className = 'message-container';
      messageContainer.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1000;
      `;
      document.body.appendChild(messageContainer);
    }
    
    // Create message element
    const messageElement = document.createElement('div');
    messageElement.style.cssText = `
      background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
      color: white;
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideIn 0.3s ease forwards;
    `;
    messageElement.textContent = message;
    
    // Add CSS animation
    if (!document.querySelector('#message-animations')) {
      const style = document.createElement('style');
      style.id = 'message-animations';
      style.textContent = `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
    
    messageContainer.appendChild(messageElement);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
      messageElement.style.animation = 'slideOut 0.3s ease forwards';
      setTimeout(() => {
        messageElement.remove();
        if (messageContainer.children.length === 0) {
          messageContainer.remove();
        }
      }, 300);
    }, 3000);
  }
  
  // Logout function
  window.logout = function() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
  };
});