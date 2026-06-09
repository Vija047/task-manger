const API_BASE_URL = 'http://localhost:5000/api/v1';

/**
 * Custom fetch wrapper to handle request configurations and response formatting.
 */
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Create detailed error message from response data
      const errorMessage = data.message || `Request failed with status ${response.status}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.errors = data.errors || null;
      throw error;
    }

    return data;
  } catch (error) {
    console.error('API Fetch Error:', error);
    throw error;
  }
}

export const api = {
  auth: {
    register: (username, email, password, role) => 
      apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password, role })
      }),
      
    login: (email, password) => 
      apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      }),
      
    getMe: () => 
      apiFetch('/auth/me', {
        method: 'GET'
      })
  },
  tasks: {
    getTasks: (params = {}) => {
      const queryParts = [];
      if (params.status) queryParts.push(`status=${encodeURIComponent(params.status)}`);
      if (params.priority) queryParts.push(`priority=${encodeURIComponent(params.priority)}`);
      if (params.search) queryParts.push(`search=${encodeURIComponent(params.search)}`);
      if (params.sortBy) queryParts.push(`sortBy=${encodeURIComponent(params.sortBy)}`);
      if (params.order) queryParts.push(`order=${encodeURIComponent(params.order)}`);
      
      const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
      return apiFetch(`/tasks${queryString}`, { method: 'GET' });
    },
    
    getTask: (id) => 
      apiFetch(`/tasks/${id}`, { method: 'GET' }),
      
    createTask: (taskData) => 
      apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData)
      }),
      
    updateTask: (id, taskData) => 
      apiFetch(`/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(taskData)
      }),
      
    deleteTask: (id) => 
      apiFetch(`/tasks/${id}`, {
        method: 'DELETE'
      })
  }
};
