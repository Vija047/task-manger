const { Task, User } = require('../models');
const { Op } = require('sequelize');
const { AppError } = require('../middleware/errorMiddleware');

// @desc    Get all tasks (filtered/searched, user specific or admin total view)
// @route   GET /api/v1/tasks
// @access  Private
exports.getTasks = async (req, res, next) => {
  try {
    const { status, priority, search, sortBy, order } = req.query;

    // Build query filter
    const queryOptions = {
      where: {},
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email', 'role']
        }
      ],
      order: [['createdAt', 'DESC']]
    };

    // Role-based visibility
    if (req.user.role !== 'admin') {
      // Standard users can only view their own tasks
      queryOptions.where.userId = req.user.id;
    }

    // Apply status filter if provided
    if (status) {
      queryOptions.where.status = status;
    }

    // Apply priority filter if provided
    if (priority) {
      queryOptions.where.priority = priority;
    }

    // Apply search filter (title or description)
    if (search) {
      queryOptions.where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    // Apply sorting
    if (sortBy) {
      const sortOrder = order && order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      queryOptions.order = [[sortBy, sortOrder]];
    }

    const tasks = await Task.findAll(queryOptions);

    res.status(200).json({
      success: true,
      results: tasks.length,
      data: { tasks }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single task by ID
// @route   GET /api/v1/tasks/:id
// @access  Private
exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
        }
      ]
    });

    if (!task) {
      return next(new AppError('Task not found', 404));
    }

    // Check permissions: standard user can only access their own tasks
    if (req.user.role !== 'admin' && task.userId !== req.user.id) {
      return next(new AppError('You do not have permission to view this task', 403));
    }

    res.status(200).json({
      success: true,
      data: { task }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/v1/tasks
// @access  Private
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;

    const task = await Task.create({
      title,
      description,
      status: status || 'pending',
      priority: priority || 'medium',
      dueDate: dueDate || null,
      userId: req.user.id // Associate task with current authenticated user
    });

    // Reload with User info for immediate frontend display
    const detailedTask = await Task.findByPk(task.id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task: detailedTask }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing task
// @route   PUT /api/v1/tasks/:id
// @access  Private
exports.updateTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;

    const task = await Task.findByPk(req.params.id);

    if (!task) {
      return next(new AppError('Task not found', 404));
    }

    // Check permissions: standard user can only edit their own tasks
    if (req.user.role !== 'admin' && task.userId !== req.user.id) {
      return next(new AppError('You do not have permission to update this task', 403));
    }

    // Update fields
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;

    await task.save();

    // Reload with User relation
    const updatedTask = await Task.findByPk(task.id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
        }
      ]
    });

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: { task: updatedTask }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/v1/tasks/:id
// @access  Private
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id);

    if (!task) {
      return next(new AppError('Task not found', 404));
    }

    // Check permissions: standard user can only delete their own tasks
    if (req.user.role !== 'admin' && task.userId !== req.user.id) {
      return next(new AppError('You do not have permission to delete this task', 403));
    }

    await task.destroy();

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
