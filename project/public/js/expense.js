// expense.js - Manages expense functionality for non-premium users
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }

    // DOM Elements
    const expenseForm = document.getElementById('expense-form');
    const expensesContainer = document.getElementById('expenses-container');
    const prevPageBtn = document.getElementById('prev-page-btn');
    const nextPageBtn = document.getElementById('next-page-btn');
    const currentPageSpan = document.getElementById('current-page');
    const upgradeBtn = document.getElementById('upgrade-btn');
    const premiumPromoBtn = document.getElementById('premium-promo-btn');

    // State variables
    let currentPage = 1;
    const itemsPerPage = 10;
    let totalPages = 1;
    let expensesCache = []; // Cache for current page expenses

    // Initialize
    loadExpenses(currentPage);

    // Event Listeners
    if (upgradeBtn) {
        upgradeBtn.addEventListener('click', function() {
            window.location.href = '/payment.html';
        });
    }

    if (premiumPromoBtn) {
        premiumPromoBtn.addEventListener('click', function() {
            window.location.href = '/payment.html';
        });
    }

    // Add expense form submission
    if (expenseForm) {
        expenseForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            try {
                const amount = document.getElementById('amount').value;
                const category = document.getElementById('category').value;
                const description = document.getElementById('description').value;
                const frequency = document.getElementById('frequency').value;

                // Use global validation utility if available
                if (window.utils && window.utils.validateAmount) {
                    const validation = window.utils.validateAmount(amount);
                    if (!validation.isValid) {
                        //showToast(validation.message, 'error');
                        return;
                    }
                } else if (!amount || !category) {
                    showToast('Amount and category are required', 'error');
                    return;
                }

                const response = await fetch('/expense', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        amount: parseFloat(amount),
                        category,
                        description,
                        frequency
                    })
                });

                if (!response.ok) {
                    const data = await response.json();
                    throw new Error(data.error || 'Failed to add expense');
                }

                const newExpense = await response.json();

                expenseForm.reset();

                // 1. Add new expense to the top of the current page without reload
                // If on first page, prepend; otherwise, reload current page
                if (currentPage === 1) {
                    // Insert at the start of the cache and trim if needed
                    expensesCache.unshift(newExpense);
                    if (expensesCache.length > itemsPerPage) {
                        expensesCache.pop();
                    }
                    updateExpensesList(expensesCache);
                    updatePagination();
                } else {
                    // If not on first page, go to first page to see new expense
                    currentPage = 1;
                    loadExpenses(currentPage);
                }

                //showToast('Expense added successfully', 'success');
            } catch (error) {
                //showToast(error.message, 'error');
            }
        });
    }

    // Pagination event listeners
    if (prevPageBtn) {
        prevPageBtn.addEventListener('click', function() {
            if (currentPage > 1) {
                currentPage--;
                loadExpenses(currentPage);
            }
        });
    }

    if (nextPageBtn) {
        nextPageBtn.addEventListener('click', function() {
            if (currentPage < totalPages) {
                currentPage++;
                loadExpenses(currentPage);
            }
        });
    }

    // Load expenses function
    async function loadExpenses(page) {
        try {
            if (!expensesContainer) return;

            expensesContainer.innerHTML = '<div class="text-center"><div class="loading"></div><p>Loading expenses...</p></div>';

            const response = await fetch(`/expense?page=${page}&limit=${itemsPerPage}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch expenses');
            }

            const data = await response.json();
            const expenses = data.expenses || [];
            totalPages = Math.ceil(data.total / itemsPerPage) || 1;

            expensesCache = expenses; // Update cache for current page

            updateExpensesList(expenses);
            updatePagination();

        } catch (error) {
            showToast(error.message, 'error');
            if (expensesContainer) {
                expensesContainer.innerHTML = '<p class="text-center">Error loading expenses</p>';
            }
        }
    }

    // Update expenses list
    function updateExpensesList(expenses) {
        if (!expensesContainer) return;

        if (expenses.length === 0) {
            expensesContainer.innerHTML = '<p class="text-center">No expenses found. Add your first expense!</p>';
            return;
        }

        expensesContainer.innerHTML = '';

        expenses.forEach(expense => {
            const expenseElement = document.createElement('div');
            expenseElement.className = 'expense-item';
            expenseElement.id = `expense-${expense.id}`;

            // Use global formatDate and formatCurrency if available
            let formattedDate = '';
            if (window.utils && window.utils.formatDate) {
                formattedDate = window.utils.formatDate(expense.createdAt);
            } else {
                const date = new Date(expense.createdAt);
                formattedDate = date.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                });
            }

            let formattedAmount = '';
            if (window.utils && window.utils.formatCurrency) {
                formattedAmount = window.utils.formatCurrency(expense.amount);
            } else {
                formattedAmount = '$' + parseFloat(expense.amount).toFixed(2);
            }

            expenseElement.innerHTML = `
                <div class="expense-info">
                    <div class="expense-title">${expense.description ? window.utils ? window.utils.sanitizeHTML(expense.description) : expense.description : 'Untitled Expense'}</div>
                    <div class="expense-meta">
                        <span class="expense-category category-${expense.category}">${expense.category}</span>
                        <span>${formattedDate}</span>
                        ${expense.frequency ? `<span> • ${expense.frequency}</span>` : ''}
                    </div>
                </div>
                <div class="expense-amount">${formattedAmount}</div>
                <div class="expense-actions">
                    <button class="btn-danger btn-sm delete-expense" data-id="${expense.id}">Delete</button>
                </div>
            `;

            expensesContainer.appendChild(expenseElement);

            // Add event listeners for delete buttons
            const deleteBtn = expenseElement.querySelector('.delete-expense');
            deleteBtn.addEventListener('click', () => {
                // 2. Use alert for confirmation instead of modal
                if (window.confirm('Are you sure you want to delete this expense? This action cannot be undone.')) {
                    deleteExpense(expense.id);
                }
            });
        });
    }

    // Update pagination UI
    function updatePagination() {
        if (!currentPageSpan) return;

        currentPageSpan.textContent = currentPage;

        if (prevPageBtn) {
            prevPageBtn.disabled = currentPage <= 1;
        }

        if (nextPageBtn) {
            nextPageBtn.disabled = currentPage >= totalPages;
        }
    }

    // 2 & 3. Delete expense and update UI without reload, handle empty page
    async function deleteExpense(expenseId) {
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

            // Remove from cache and UI
            expensesCache = expensesCache.filter(exp => exp.id !== expenseId);
            const expenseElement = document.getElementById(`expense-${expenseId}`);
            if (expenseElement) {
                expenseElement.style.animation = 'fadeOut 0.3s ease forwards';
                setTimeout(() => {
                    expenseElement.remove();

                    // 3. If current page is empty after delete, go to previous page if possible
                    if (expensesCache.length === 0 && currentPage > 1) {
                        currentPage--;
                        loadExpenses(currentPage);
                    } else if (expensesCache.length === 0) {
                        // If no expenses at all, reload to show empty state
                        loadExpenses(currentPage);
                    } else {
                        // Otherwise, just update the list
                        updateExpensesList(expensesCache);
                        updatePagination();
                    }
                }, 300);
            } else {
                // Fallback: reload page data
                loadExpenses(currentPage);
            }

            //showToast('Expense deleted successfully', 'success');
        } catch (error) {
            //showToast(error.message, 'error');
        }
    }

    // Toast notification function
    function showToast(message, type = 'info') {
        // Create toast container if it doesn't exist
        let toastContainer = document.querySelector('.toast-container');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container';
            document.body.appendChild(toastContainer);
        }

        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-message">${message}</div>
            <div class="toast-close">&times;</div>
        `;

        // Add to container
        toastContainer.appendChild(toast);

        // Auto remove after 5 seconds
        const timeout = setTimeout(() => {
            removeToast(toast);
        }, 5000);

        // Add close button functionality
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            clearTimeout(timeout);
            removeToast(toast);
        });

        function removeToast(toastElement) {
            toastElement.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                toastElement.remove();

                // Remove container
                 if (toastContainer.children.length === 0) {
                    toastContainer.remove();
                }
            }, 300);
        }
    }
});