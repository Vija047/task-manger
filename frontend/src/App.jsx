import React, { useState, useEffect } from 'react';
import { 
  LogOut, Plus, Search, Edit2, Trash2, Calendar, User, Lock, Mail, 
  CheckCircle2, AlertCircle, X, ShieldAlert, ListTodo, Check, Filter
} from 'lucide-react';
import { api } from './utils/api';

function App() {
  // Auth State
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(!!token);

  // App Routing/Views State: 'login' | 'register' | 'dashboard'
  const [view, setView] = useState(token ? 'dashboard' : 'login');

  // Register Form State
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('user');
  const [regLoading, setRegLoading] = useState(false);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Tasks State
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('DESC');

  // Admin view toggle (admins can view all tasks or toggle to see their own)
  const [isAdminMode, setIsAdminMode] = useState(true);

  // Toast State
  const [toasts, setToasts] = useState([]);

  // Modal State for Task Create/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [editingTask, setEditingTask] = useState(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskStatus, setTaskStatus] = useState('pending');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  // Helper to trigger Toast alerts
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Verify and fetch User details on init or token change
  useEffect(() => {
    if (token) {
      setLoadingUser(true);
      api.auth.getMe()
        .then(res => {
          if (res.success) {
            setUser(res.data.user);
            setView('dashboard');
          } else {
            handleLogout();
          }
        })
        .catch(err => {
          showToast(err.message || 'Session expired. Please log in again.', 'error');
          handleLogout();
        })
        .finally(() => {
          setLoadingUser(false);
        });
    } else {
      setUser(null);
      setLoadingUser(false);
    }
  }, [token]);

  // Fetch tasks when logged in or filters change
  useEffect(() => {
    if (view === 'dashboard' && user) {
      fetchTasks();
    }
  }, [view, user, statusFilter, priorityFilter, sortBy, sortOrder, isAdminMode]);

  // Debounced search query fetching
  useEffect(() => {
    if (view === 'dashboard' && user) {
      const delayDebounceFn = setTimeout(() => {
        fetchTasks();
      }, 400);

      return () => clearTimeout(delayDebounceFn);
    }
  }, [searchQuery]);

  const fetchTasks = async () => {
    setLoadingTasks(true);
    try {
      // Determine filters. If not admin mode and user is admin, force query option to show own tasks.
      // Note: Backend default for Admin is to fetch all. To simulate "own tasks", we could request own or filter in frontend.
      // But standard GET /tasks returns all for admin. Let's filter on frontend or just showcase the API returns all.
      const params = {
        status: statusFilter,
        priority: priorityFilter,
        search: searchQuery,
        sortBy,
        order: sortOrder
      };
      
      const res = await api.tasks.getTasks(params);
      if (res.success) {
        let fetchedTasks = res.data.tasks;
        if (user.role === 'admin' && !isAdminMode) {
          // Client-side filter for showing only admin's own tasks if Admin Mode toggle is OFF
          fetchedTasks = fetchedTasks.filter(t => t.userId === user.id);
        }
        setTasks(fetchedTasks);
      }
    } catch (err) {
      showToast(err.message || 'Error fetching tasks', 'error');
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setView('login');
    setTasks([]);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!regUsername || !regEmail || !regPassword) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    
    setRegLoading(true);
    try {
      const res = await api.auth.register(regUsername, regEmail, regPassword, regRole);
      if (res.success) {
        showToast('Registration successful! Logging in...', 'success');
        localStorage.setItem('token', res.token);
        setToken(res.token);
        // Clear fields
        setRegUsername('');
        setRegEmail('');
        setRegPassword('');
      }
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setRegLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    setLoginLoading(true);
    try {
      const res = await api.auth.login(loginEmail, loginPassword);
      if (res.success) {
        showToast('Login successful!', 'success');
        localStorage.setItem('token', res.token);
        setToken(res.token);
        // Clear fields
        setLoginEmail('');
        setLoginPassword('');
      }
    } catch (err) {
      showToast(err.message || 'Invalid email or password', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  // Open modal for task creation
  const openCreateModal = () => {
    setModalMode('create');
    setEditingTask(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskStatus('pending');
    setTaskPriority('medium');
    setTaskDueDate('');
    setIsModalOpen(true);
  };

  // Open modal for task editing
  const openEditModal = (task) => {
    setModalMode('edit');
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskDueDate(task.dueDate || '');
    setIsModalOpen(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskTitle) {
      showToast('Task title is required', 'error');
      return;
    }

    setModalLoading(true);
    const taskData = {
      title: taskTitle,
      description: taskDescription,
      status: taskStatus,
      priority: taskPriority,
      dueDate: taskDueDate || null
    };

    try {
      if (modalMode === 'create') {
        const res = await api.tasks.createTask(taskData);
        if (res.success) {
          showToast('Task created successfully', 'success');
          setIsModalOpen(false);
          fetchTasks();
        }
      } else {
        const res = await api.tasks.updateTask(editingTask.id, taskData);
        if (res.success) {
          showToast('Task updated successfully', 'success');
          setIsModalOpen(false);
          fetchTasks();
        }
      }
    } catch (err) {
      showToast(err.message || 'Failed to save task', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDeleteTask = async (id) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    try {
      const res = await api.tasks.deleteTask(id);
      if (res.success) {
        showToast('Task deleted successfully', 'success');
        fetchTasks();
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete task', 'error');
    }
  };

  // Render Loading spinner during startup
  if (loadingUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '20px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#00f2fe', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)' }}>Authenticating Session...</p>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin { to { transform: rotate(360deg); } }
        `}} />
      </div>
    );
  }

  return (
    <>
      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
            {toast.type === 'error' ? <AlertCircle size={18} color="var(--accent-red)" /> : <CheckCircle2 size={18} color="var(--accent-green)" />}
            <span className="toast-message">{toast.message}</span>
            <button className="toast-close" onClick={() => removeToast(toast.id)}>
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* VIEW: Login */}
      {view === 'login' && (
        <div className="auth-page">
          <div className="auth-card">
            <div className="auth-header">
              <h1 className="auth-title">Primetrade.ai</h1>
              <p className="auth-subtitle">Login to access your trading dashboard</p>
            </div>
            
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" size={18} />
                  <input 
                    type="email" 
                    className="form-input" 
                    placeholder="name@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="input-wrapper">
                  <Lock className="input-icon" size={18} />
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={loginLoading}>
                {loginLoading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>

            <div className="auth-toggle">
              Don't have an account?{' '}
              <button className="auth-toggle-btn" onClick={() => setView('register')}>
                Sign Up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: Register */}
      {view === 'register' && (
        <div className="auth-page">
          <div className="auth-card">
            <div className="auth-header">
              <h1 className="auth-title">Create Account</h1>
              <p className="auth-subtitle">Join the Primetrade.ai network</p>
            </div>
            
            <form onSubmit={handleRegisterSubmit}>
              <div className="form-group">
                <label className="form-label">Username</label>
                <div className="input-wrapper">
                  <User className="input-icon" size={18} />
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="alex_trade"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" size={18} />
                  <input 
                    type="email" 
                    className="form-input" 
                    placeholder="name@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="input-wrapper">
                  <Lock className="input-icon" size={18} />
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="••••••••"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Account Role (Testing RBAC)</label>
                <div className="input-wrapper">
                  <ShieldAlert className="input-icon" size={18} />
                  <select 
                    className="form-input form-select"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                  >
                    <option value="user">Standard User</option>
                    <option value="admin">Administrator (Admin CRUD control)</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={regLoading}>
                {regLoading ? 'Creating Account...' : 'Sign Up'}
              </button>
            </form>

            <div className="auth-toggle">
              Already have an account?{' '}
              <button className="auth-toggle-btn" onClick={() => setView('login')}>
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: Dashboard */}
      {view === 'dashboard' && user && (
        <div className="dashboard-layout">
          <header className="dashboard-header">
            <div className="header-logo">
              <span className="logo-text">Primetrade.ai</span>
              <span className="logo-badge">Console</span>
            </div>

            <div className="header-actions">
              <div className="user-profile">
                <div className="user-avatar">
                  {user.username.substring(0, 2).toUpperCase()}
                </div>
                <div className="user-info">
                  <span className="user-name">{user.username}</span>
                  <span className="user-role">
                    Role: <span className={`role-tag ${user.role}`}>{user.role}</span>
                  </span>
                </div>
              </div>

              <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </header>

          <main className="dashboard-main">
            {/* Filter and Control Bar */}
            <section className="filter-bar">
              <div className="filter-inputs">
                <div className="search-input-wrapper">
                  <Search className="search-icon" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search tasks..." 
                    className="search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <select 
                  className="filter-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>

                <select 
                  className="filter-select"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                >
                  <option value="">All Priorities</option>
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>

                <select 
                  className="filter-select"
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [field, order] = e.target.value.split('-');
                    setSortBy(field);
                    setSortOrder(order);
                  }}
                >
                  <option value="createdAt-DESC">Newest First</option>
                  <option value="createdAt-ASC">Oldest First</option>
                  <option value="dueDate-ASC">Due Date (Soonest)</option>
                  <option value="title-ASC">Title (A-Z)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {user.role === 'admin' && (
                  <div className="admin-mode-toggle">
                    <label className="toggle-switch">
                      <input 
                        type="checkbox" 
                        checked={isAdminMode} 
                        onChange={(e) => setIsAdminMode(e.target.checked)}
                      />
                      <span className="slider"></span>
                    </label>
                    <span className="toggle-label">Admin Overseer Mode</span>
                  </div>
                )}

                <button className="btn btn-primary" onClick={openCreateModal}>
                  <Plus size={18} />
                  Add Task
                </button>
              </div>
            </section>

            {/* Task list Section */}
            {loadingTasks ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '100px 0' }}>
                <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#00f2fe', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
              </div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <ListTodo size={48} className="empty-icon" />
                <h3 className="empty-title">No tasks found</h3>
                <p className="empty-subtitle">Create a task to get started, or change filters to view other tasks.</p>
                <button className="btn btn-primary" onClick={openCreateModal}>
                  <Plus size={18} />
                  Create First Task
                </button>
              </div>
            ) : (
              <section className="tasks-grid">
                {tasks.map(task => (
                  <div key={task.id} className="task-card">
                    <div className="task-card-header">
                      <h3 className="task-title">{task.title}</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                        <span className={`badge badge-priority-${task.priority}`}>
                          <span className="badge-dot"></span>
                          {task.priority}
                        </span>
                        <span className={`badge badge-status-${task.status}`}>
                          <span className="badge-dot"></span>
                          {task.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <p className="task-description">
                      {task.description || <i>No description provided</i>}
                    </p>

                    <div className="task-meta">
                      <div className="task-meta-left">
                        {task.dueDate && (
                          <span className="task-due-date">
                            <Calendar size={14} />
                            Due: {task.dueDate}
                          </span>
                        )}
                        {/* Show owner tag for admin mode */}
                        {user.role === 'admin' && task.user && (
                          <span className="task-owner">
                            <User size={12} />
                            By: {task.user.username} ({task.user.role})
                          </span>
                        )}
                      </div>

                      <div className="task-actions">
                        <button 
                          className="action-btn btn-edit" 
                          title="Edit Task"
                          onClick={() => openEditModal(task)}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          className="action-btn btn-delete" 
                          title="Delete Task"
                          onClick={() => handleDeleteTask(task.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            )}
          </main>
        </div>
      )}

      {/* Task Creation & Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === 'create' ? 'Create New Task' : 'Modify Task'}</h2>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Task Title</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Audit smart contract"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea 
                    className="form-input form-textarea" 
                    placeholder="Detailed description of the task..."
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="form-input form-select"
                      style={{ paddingLeft: '14px' }}
                      value={taskStatus}
                      onChange={(e) => setTaskStatus(e.target.value)}
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select 
                      className="form-input form-select"
                      style={{ paddingLeft: '14px' }}
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input 
                    type="date" 
                    className="form-input" 
                    style={{ paddingLeft: '14px' }}
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={modalLoading}>
                  {modalLoading ? 'Saving...' : modalMode === 'create' ? 'Create Task' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
