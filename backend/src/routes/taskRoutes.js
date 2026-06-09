const express = require('express');
const taskController = require('../controllers/taskController');
const protect = require('../middleware/authMiddleware');
const { createTaskValidation, updateTaskValidation } = require('../middleware/validationMiddleware');

const router = express.Router();

// All task routes require authentication
router.use(protect);

router.route('/')
  .get(taskController.getTasks)
  .post(createTaskValidation, taskController.createTask);

router.route('/:id')
  .get(taskController.getTask)
  .put(updateTaskValidation, taskController.updateTask)
  .delete(taskController.deleteTask);

module.exports = router;
