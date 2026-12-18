const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const equipmentRoutes = require('./routes/equipmentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const allowedOrigins=[
  process.env.CORS_ORIGIN,
  process.env.PRODUCTION_URL,
]

app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again later.', errors: [] }
});

function jsonRequestBody(schemaName, required = true) {
  return {
    required,
    content: {
      'application/json': {
        schema: { $ref: `#/components/schemas/${schemaName}` }
      }
    }
  };
}

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'LabFix API',
    version: '1.0.0',
    description: 'Laboratory Equipment Fault Reporting and Maintenance Management System'
  },
  servers: [{ url: '/api', description: 'Current server' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'array', items: { type: 'object' } }
        }
      },
      EquipmentInput: {
        type: 'object',
        required: ['name', 'category', 'location'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 100, example: 'Microscope 02' },
          category: { type: 'string', minLength: 2, maxLength: 100, example: 'Laboratory Instrument' },
          location: { type: 'string', minLength: 2, maxLength: 150, example: 'Science Laboratory' },
          description: { type: 'string', nullable: true, example: 'Compound microscope' },
          status: { type: 'string', enum: ['AVAILABLE', 'UNAVAILABLE', 'UNDER_MAINTENANCE'], default: 'AVAILABLE' }
        }
      },
      EquipmentUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 100 },
          category: { type: 'string', minLength: 2, maxLength: 100 },
          location: { type: 'string', minLength: 2, maxLength: 150 },
          description: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['AVAILABLE', 'UNAVAILABLE', 'UNDER_MAINTENANCE'] }
        }
      },
      FaultReportInput: {
        type: 'object',
        required: ['equipment_id', 'problem_description'],
        properties: {
          equipment_id: { type: 'integer', minimum: 1, example: 1 },
          problem_description: { type: 'string', minLength: 5, maxLength: 5000, example: 'The microscope has a damaged lens' }
        }
      },
      ReportAssignmentInput: {
        type: 'object',
        required: ['technician_id'],
        properties: {
          technician_id: { type: 'integer', minimum: 1, example: 2 }
        }
      },
      ReportStatusInput: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['IN_PROGRESS', 'RESOLVED'], example: 'IN_PROGRESS' }
        }
      },
      TechnicianInput: {
        type: 'object',
        required: ['full_name', 'email', 'password'],
        properties: {
          full_name: { type: 'string', example: 'Lab Technician' },
          email: { type: 'string', format: 'email', example: 'technician@example.com' },
          password: { type: 'string', format: 'password', minLength: 8, maxLength: 72 }
        }
      },
      UserRoleInput: {
        type: 'object',
        required: ['role'],
        properties: {
          role: { type: 'string', enum: ['STUDENT', 'ADMIN', 'TECHNICIAN'] }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a student',
        security: [],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['full_name', 'email', 'password'], properties: { full_name: { type: 'string' }, email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' } } } } } },
        responses: { 201: { description: 'Student created' }, 422: { description: 'Validation failed' }, 409: { description: 'Email already exists' } }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Log in',
        security: [],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' } } } } } },
        responses: { 200: { description: 'JWT token returned' }, 401: { description: 'Invalid credentials' } }
      }
    },
    '/auth/profile': { get: { tags: ['Authentication'], summary: 'View profile', responses: { 200: { description: 'Profile returned' }, 401: { description: 'Unauthorized' } } } },
    '/equipment': {
      get: { tags: ['Equipment'], summary: 'View all equipment', responses: { 200: { description: 'Equipment list' } } },
      post: { tags: ['Equipment'], summary: 'Add equipment (ADMIN)', requestBody: jsonRequestBody('EquipmentInput'), responses: { 201: { description: 'Equipment created' }, 403: { description: 'Forbidden' }, 422: { description: 'Validation failed' } } }
    },
    '/equipment/{id}': {
      get: { tags: ['Equipment'], summary: 'View equipment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Equipment returned' }, 404: { description: 'Not found' } } },
      put: { tags: ['Equipment'], summary: 'Update equipment (ADMIN)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: jsonRequestBody('EquipmentUpdate'), responses: { 200: { description: 'Equipment updated' }, 403: { description: 'Forbidden' }, 422: { description: 'Validation failed' } } },
      delete: { tags: ['Equipment'], summary: 'Delete equipment (ADMIN)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Equipment deleted' }, 409: { description: 'Associated reports exist' } } }
    },
    '/reports': {
      post: { tags: ['Reports'], summary: 'Submit a fault report (STUDENT)', requestBody: jsonRequestBody('FaultReportInput'), responses: { 201: { description: 'Report submitted' }, 403: { description: 'Forbidden' }, 422: { description: 'Validation failed' } } },
      get: { tags: ['Reports'], summary: 'View all reports (ADMIN)', responses: { 200: { description: 'Report list' }, 403: { description: 'Forbidden' } } }
    },
    '/reports/my-reports': { get: { tags: ['Reports'], summary: 'View own reports (STUDENT)', responses: { 200: { description: 'Report list' } } } },
    '/reports/assigned': { get: { tags: ['Reports'], summary: 'View assigned reports (TECHNICIAN)', responses: { 200: { description: 'Report list' } } } },
    '/reports/{id}': { get: { tags: ['Reports'], summary: 'View an authorized report', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Report returned' }, 403: { description: 'Forbidden' }, 404: { description: 'Not found' } } } },
    '/reports/{id}/assign': { patch: { tags: ['Reports'], summary: 'Assign a report (ADMIN)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: jsonRequestBody('ReportAssignmentInput'), responses: { 200: { description: 'Report assigned' }, 400: { description: 'Invalid technician' } } } },
    '/reports/{id}/status': { patch: { tags: ['Reports'], summary: 'Update assigned report status (TECHNICIAN)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: jsonRequestBody('ReportStatusInput'), responses: { 200: { description: 'Status updated' }, 403: { description: 'Not assigned' } } } },
    '/users': {
      get: { tags: ['Users'], summary: 'View users (ADMIN)', responses: { 200: { description: 'User list' } } },
      post: { tags: ['Users'], summary: 'Create technician account (ADMIN)', requestBody: jsonRequestBody('TechnicianInput'), responses: { 201: { description: 'Technician created' } } }
    },
    '/users/{id}/role': { patch: { tags: ['Users'], summary: 'Update user role (ADMIN)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: jsonRequestBody('UserRoleInput'), responses: { 200: { description: 'Role updated' }, 400: { description: 'Invalid role change' } } } }
  }
};

const swaggerSpec = swaggerDefinition;

app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => {
  res.status(200).json(swaggerSpec);
});

app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'LabFix API is running',
    data: { documentation: '/api-docs' }
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;

