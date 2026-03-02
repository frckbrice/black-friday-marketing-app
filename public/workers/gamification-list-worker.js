/**
 * Web Worker for Client-Side Heavy List Operations
 * Handles sorting, filtering, and processing large notification/transaction lists
 */

// Worker receives messages from main thread
self.onmessage = function (e) {
  const { type, data } = e.data;

  try {
    let result;

    switch (type) {
      case 'SORT_NOTIFICATIONS':
        result = sortNotifications(data.notifications, data.sortBy, data.order);
        break;

      case 'FILTER_NOTIFICATIONS':
        result = filterNotifications(data.notifications, data.filters);
        break;

      case 'SORT_TRANSACTIONS':
        result = sortTransactions(data.transactions, data.sortBy, data.order);
        break;

      case 'FILTER_TRANSACTIONS':
        result = filterTransactions(data.transactions, data.filters);
        break;

      case 'CALCULATE_STATS':
        result = calculateStats(data.items);
        break;

      default:
        throw new Error(`Unknown operation type: ${type}`);
    }

    // Send result back to main thread
    self.postMessage({
      success: true,
      type,
      result,
    });
  } catch (error) {
    // Send error back to main thread
    self.postMessage({
      success: false,
      type,
      error: error.message,
    });
  }
};

/**
 * Sort notifications by various criteria
 */
function sortNotifications(
  notifications,
  sortBy = 'createdAt',
  order = 'desc'
) {
  const sorted = [...notifications].sort((a, b) => {
    let aVal, bVal;

    switch (sortBy) {
      case 'createdAt':
        aVal = a.createdAt || 0;
        bVal = b.createdAt || 0;
        break;
      case 'type':
        aVal = a.type || '';
        bVal = b.type || '';
        break;
      case 'isRead':
        aVal = a.isRead ? 1 : 0;
        bVal = b.isRead ? 1 : 0;
        break;
      default:
        aVal = a.createdAt || 0;
        bVal = b.createdAt || 0;
    }

    if (order === 'asc') {
      return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    } else {
      return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
    }
  });

  return sorted;
}

/**
 * Filter notifications
 */
function filterNotifications(notifications, filters) {
  return notifications.filter(notification => {
    if (filters.type && notification.type !== filters.type) {
      return false;
    }
    if (
      filters.isRead !== undefined &&
      notification.isRead !== filters.isRead
    ) {
      return false;
    }
    if (filters.search && filters.search.trim()) {
      const searchLower = filters.search.toLowerCase();
      const matchesTitle = (notification.title || '')
        .toLowerCase()
        .includes(searchLower);
      const matchesMessage = (notification.message || '')
        .toLowerCase()
        .includes(searchLower);
      if (!matchesTitle && !matchesMessage) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Sort transactions
 */
function sortTransactions(transactions, sortBy = 'createdAt', order = 'desc') {
  const sorted = [...transactions].sort((a, b) => {
    let aVal, bVal;

    switch (sortBy) {
      case 'createdAt':
        aVal = a.createdAt || 0;
        bVal = b.createdAt || 0;
        break;
      case 'points':
        aVal = a.points || 0;
        bVal = b.points || 0;
        break;
      case 'type':
        aVal = a.type || '';
        bVal = b.type || '';
        break;
      default:
        aVal = a.createdAt || 0;
        bVal = b.createdAt || 0;
    }

    if (order === 'asc') {
      return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    } else {
      return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
    }
  });

  return sorted;
}

/**
 * Filter transactions
 */
function filterTransactions(transactions, filters) {
  return transactions.filter(transaction => {
    if (filters.type && transaction.type !== filters.type) {
      return false;
    }
    if (
      filters.minPoints !== undefined &&
      (transaction.points || 0) < filters.minPoints
    ) {
      return false;
    }
    if (
      filters.maxPoints !== undefined &&
      (transaction.points || 0) > filters.maxPoints
    ) {
      return false;
    }
    if (filters.startDate && transaction.createdAt < filters.startDate) {
      return false;
    }
    if (filters.endDate && transaction.createdAt > filters.endDate) {
      return false;
    }
    return true;
  });
}

/**
 * Calculate statistics from items
 */
function calculateStats(items) {
  if (!items || items.length === 0) {
    return {
      total: 0,
      count: 0,
      average: 0,
      min: 0,
      max: 0,
    };
  }

  const values = items
    .map(item => item.points || item.value || 0)
    .filter(v => v !== 0);

  if (values.length === 0) {
    return {
      total: 0,
      count: items.length,
      average: 0,
      min: 0,
      max: 0,
    };
  }

  const total = values.reduce((sum, val) => sum + val, 0);
  const average = total / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);

  return {
    total,
    count: values.length,
    average: Math.round(average * 100) / 100,
    min,
    max,
  };
}
