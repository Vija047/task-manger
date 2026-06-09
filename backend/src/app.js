const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerJSDoc = require('swagger-jsdoc');

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const { errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// 1. Security Headers
app.use(helmet());

// 2. CORS setup (Allow frontend)
app.use(cors({
  origin: '*', // Allow all in development, restrict in production
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 3. Rate Limiting (to prevent brute force/DDoS)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false // Disable the `X-RateLimit-*` headers
});
app.use('/api', limiter);

// 4. Request Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// 5. Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 6. Swagger API Documentation Setup
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Primetrade.ai - Task Management API',
      version: '1.0.0',
      description: 'A secure, scalable REST API for user authentication (JWT) and task management with Role-Based Access Control (RBAC).',
      contact: {
        name: 'Primetrade.ai Hiring Team'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token in the format: Bearer <token>'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            username: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['user', 'admin'] },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Task: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            title: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high'] },
            dueDate: { type: 'string', format: 'date' },
            userId: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: [] // We define documentation inline below for simplicity and high reliability
};

// Define all routes and paths in Swagger configuration directly to guarantee zero parsing errors
swaggerOptions.definition.paths = {
  '/api/v1/auth/register': {
    post: {
      summary: 'Register a new user',
      tags: ['Authentication'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['username', 'email', 'password'],
              properties: {
                username: { type: 'string', example: 'alex_trade' },
                email: { type: 'string', example: 'alex@primetrade.ai' },
                password: { type: 'string', example: 'securePassword123' },
                role: { type: 'string', enum: ['user', 'admin'], example: 'user' }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: 'Registration successful',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  token: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' }
                    }
                  }
                }
              }
            }
          }
        },
        400: { description: 'Validation or duplicate field errors' }
      }
    }
  },
  '/api/v1/auth/login': {
    post: {
      summary: 'Authenticate user and return JWT',
      tags: ['Authentication'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: {
                email: { type: 'string', example: 'alex@primetrade.ai' },
                password: { type: 'string', example: 'securePassword123' }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Login successful',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  token: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Invalid email or password' }
      }
    }
  },
  '/api/v1/auth/me': {
    get: {
      summary: 'Get current user profile details',
      tags: ['Authentication'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'User details retrieved',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Missing or invalid authentication token' }
      }
    }
  },
  '/api/v1/tasks': {
    get: {
      summary: 'Retrieve tasks (Users get their own tasks, Admins get all tasks)',
      tags: ['Tasks'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'in_progress', 'completed'] }, description: 'Filter tasks by status' },
        { name: 'priority', in: 'query', schema: { type: 'string', enum: ['low', 'medium', 'high'] }, description: 'Filter tasks by priority' },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search title and description' },
        { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['createdAt', 'title', 'status', 'dueDate', 'priority'] }, description: 'Field to sort tasks by' },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC'] }, description: 'Sort order (ascending or descending)' }
      ],
      responses: {
        200: {
          description: 'List of tasks',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  results: { type: 'integer' },
                  data: {
                    type: 'object',
                    properties: {
                      tasks: { type: 'array', items: { $ref: '#/components/schemas/Task' } }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' }
      }
    },
    post: {
      summary: 'Create a new task',
      tags: ['Tasks'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['title'],
              properties: {
                title: { type: 'string', example: 'Setup Redis Caching' },
                description: { type: 'string', example: 'Cache user profile queries to optimize responses.' },
                status: { type: 'string', enum: ['pending', 'in_progress', 'completed'], example: 'pending' },
                priority: { type: 'string', enum: ['low', 'medium', 'high'], example: 'high' },
                dueDate: { type: 'string', format: 'date', example: '2026-06-15' }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: 'Task created successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      task: { $ref: '#/components/schemas/Task' }
                    }
                  }
                }
              }
            }
          }
        },
        400: { description: 'Validation errors' },
        401: { description: 'Unauthorized' }
      }
    }
  },
  '/api/v1/tasks/{id}': {
    get: {
      summary: 'Get details of a specific task by ID',
      tags: ['Tasks'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'integer' }, description: 'Task ID' }
      ],
      responses: {
        200: {
          description: 'Task details retrieved',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  data: {
                    type: 'object',
                    properties: {
                      task: { $ref: '#/components/schemas/Task' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Forbidden (Not the task owner)' },
        404: { description: 'Task not found' }
      }
    },
    put: {
      summary: 'Update details of a specific task by ID',
      tags: ['Tasks'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'integer' }, description: 'Task ID' }
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                status: { type: 'string', enum: ['pending', 'in_progress', 'completed'] },
                priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                dueDate: { type: 'string', format: 'date' }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Task updated successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      task: { $ref: '#/components/schemas/Task' }
                    }
                  }
                }
              }
            }
          }
        },
        400: { description: 'Validation errors' },
        401: { description: 'Unauthorized' },
        403: { description: 'Forbidden' },
        404: { description: 'Task not found' }
      }
    },
    delete: {
      summary: 'Delete a specific task by ID',
      tags: ['Tasks'],
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'integer' }, description: 'Task ID' }
      ],
      responses: {
        200: {
          description: 'Task deleted successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Forbidden' },
        404: { description: 'Task not found' }
      }
    }
  }
};

const swaggerSpec = swaggerJSDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 7. Routes mounting
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tasks', taskRoutes);

// Fallback Route for Undefined Endpoints
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Cannot find ${req.originalUrl} on this server!`
  });
});

// 8. Global Central Error Handler Middleware
app.use(errorHandler);

module.exports = app;
