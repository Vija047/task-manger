const { spawn } = require('child_process');
const path = require('path');

// Test data
const userCredentials = {
  username: 'test_user_' + Date.now(),
  email: `user_${Date.now()}@test.com`,
  password: 'userpassword123',
  role: 'user'
};

const adminCredentials = {
  username: 'test_admin_' + Date.now(),
  email: `admin_${Date.now()}@test.com`,
  password: 'adminpassword123',
  role: 'admin'
};

let userToken = '';
let adminToken = '';
let createdTaskId = null;

const BASE_URL = 'http://localhost:5000/api/v1';

async function runTests() {
  console.log('🚀 Starting API Integration Tests...');

  try {
    // 1. Register Standard User
    console.log('\n--- Test 1: Register Standard User ---');
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userCredentials)
    });
    const regData = await regRes.json();
    console.log('Status:', regRes.status);
    console.log('Body:', JSON.stringify(regData, null, 2));
    if (regRes.status !== 201 || !regData.success) throw new Error('User registration failed');
    userToken = regData.token;

    // 2. Register Admin User
    console.log('\n--- Test 2: Register Admin User ---');
    const adminRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(adminCredentials)
    });
    const adminRegData = await adminRegRes.json();
    console.log('Status:', adminRegRes.status);
    if (adminRegRes.status !== 201 || !adminRegData.success) throw new Error('Admin registration failed');
    adminToken = adminRegData.token;

    // 3. Login Standard User
    console.log('\n--- Test 3: Login Standard User ---');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: userCredentials.email,
        password: userCredentials.password
      })
    });
    const loginData = await loginRes.json();
    console.log('Status:', loginRes.status);
    if (loginRes.status !== 200 || !loginData.success) throw new Error('User login failed');
    console.log('Login successful! Token acquired.');

    // 4. Get Current User profile (Me)
    console.log('\n--- Test 4: Get Profile Details (/auth/me) ---');
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      method: 'GET',
      headers: { 
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json' 
      }
    });
    const meData = await meRes.json();
    console.log('Status:', meRes.status);
    console.log('Profile User Role:', meData.data.user.role);
    if (meRes.status !== 200 || meData.data.user.email !== userCredentials.email) {
      throw new Error('Get profile details failed');
    }

    // 5. Create Task (User)
    console.log('\n--- Test 5: Create a Task (User) ---');
    const taskData = {
      title: 'Complete internship assignment',
      description: 'Build backend and frontend application.',
      status: 'pending',
      priority: 'high',
      dueDate: '2026-06-12'
    };
    const createTaskRes = await fetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(taskData)
    });
    const createTaskData = await createTaskRes.json();
    console.log('Status:', createTaskRes.status);
    console.log('Task Created:', JSON.stringify(createTaskData, null, 2));
    if (createTaskRes.status !== 201 || !createTaskData.success) throw new Error('Task creation failed');
    createdTaskId = createTaskData.data.task.id;

    // 6. Read Tasks (User) -> Should see 1 task
    console.log('\n--- Test 6: Read Tasks (User scope) ---');
    const getTasksUserRes = await fetch(`${BASE_URL}/tasks`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      }
    });
    const getTasksUserData = await getTasksUserRes.json();
    console.log('Status:', getTasksUserRes.status);
    console.log('Number of user tasks:', getTasksUserData.results);
    if (getTasksUserRes.status !== 200 || getTasksUserData.results !== 1) {
      throw new Error('Task reading for standard user failed');
    }

    // 7. Read Tasks (Admin scope) -> Should see 1 task (cross-owner visibility)
    console.log('\n--- Test 7: Read Tasks (Admin scope) ---');
    const getTasksAdminRes = await fetch(`${BASE_URL}/tasks`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });
    const getTasksAdminData = await getTasksAdminRes.json();
    console.log('Status:', getTasksAdminRes.status);
    console.log('Number of tasks visible to Admin:', getTasksAdminData.results);
    if (getTasksAdminRes.status !== 200 || getTasksAdminData.results < 1) {
      throw new Error('Task reading for admin failed');
    }

    // 8. Update Task (User)
    console.log('\n--- Test 8: Update Task (User) ---');
    const updateRes = await fetch(`${BASE_URL}/tasks/${createdTaskId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'in_progress',
        priority: 'medium'
      })
    });
    const updateData = await updateRes.json();
    console.log('Status:', updateRes.status);
    console.log('Updated Task:', JSON.stringify(updateData, null, 2));
    if (updateRes.status !== 200 || updateData.data.task.status !== 'in_progress') {
      throw new Error('Task update failed');
    }

    // 9. Unauthorized access check (Admin trying to update user's task)
    console.log('\n--- Test 9: Update User Task (Admin authority) ---');
    const adminUpdateRes = await fetch(`${BASE_URL}/tasks/${createdTaskId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        description: 'Updated description by Admin'
      })
    });
    const adminUpdateData = await adminUpdateRes.json();
    console.log('Status:', adminUpdateRes.status);
    if (adminUpdateRes.status !== 200 || !adminUpdateData.success) {
      throw new Error('Admin task override failed');
    }

    // 10. Delete Task (User)
    console.log('\n--- Test 10: Delete Task ---');
    const deleteRes = await fetch(`${BASE_URL}/tasks/${createdTaskId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      }
    });
    const deleteData = await deleteRes.json();
    console.log('Status:', deleteRes.status);
    console.log('Body:', JSON.stringify(deleteData, null, 2));
    if (deleteRes.status !== 200 || !deleteData.success) throw new Error('Task deletion failed');

    console.log('\n✅ ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ✅\n');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ INTEGRATION TEST FAILED:', error.message);
    process.exit(1);
  }
}

// Start backend server before running tests
function startAppAndTest() {
  console.log('Starting backend server for testing...');
  const serverPath = path.join(__dirname, 'server.js');
  const server = spawn('node', [serverPath], {
    env: { ...process.env, PORT: '5000', NODE_ENV: 'development' },
    detached: false
  });

  server.stdout.on('data', (data) => {
    const output = data.toString();
    console.log(`[Server]: ${output.trim()}`);
    // Once database sync and server startup logs are printed, run tests
    if (output.includes('Server running') || output.includes('API Documentation')) {
      // Wait a moment for server initialization
      setTimeout(runTests, 1000);
    }
  });

  server.stderr.on('data', (data) => {
    console.error(`[Server Error]: ${data.toString()}`);
  });

  server.on('close', (code) => {
    console.log(`Server process exited with code ${code}`);
  });

  // Ensure server process is terminated on exit
  process.on('exit', () => {
    server.kill();
  });
  process.on('SIGINT', () => {
    server.kill();
    process.exit();
  });
}

startAppAndTest();
