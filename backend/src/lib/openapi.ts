export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'KRIS Community API',
    description: 'Backend API for the KRIS Community discovery platform (Phase 1)',
    version: '1.0.0',
  },
  servers: [{ url: 'http://localhost:4000' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          handle: { type: 'string', nullable: true },
          bio: { type: 'string', nullable: true },
          avatarUrl: { type: 'string', nullable: true },
          city: { type: 'string', nullable: true },
          latitude: { type: 'number', nullable: true },
          longitude: { type: 'number', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Tag: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          slug: { type: 'string' },
          icon: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Community: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          description: { type: 'string', nullable: true },
          purposes: { type: 'array', items: { type: 'string' } },
          city: { type: 'string', nullable: true },
          latitude: { type: 'number', nullable: true },
          longitude: { type: 'number', nullable: true },
          isPublic: { type: 'boolean' },
          ownerId: { type: 'string', format: 'uuid' },
          owner: { $ref: '#/components/schemas/User' },
          tags: { type: 'array', items: { type: 'object' } },
          membership: { type: 'object', nullable: true },
          isMember: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          communityId: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true },
          type: { type: 'string', enum: ['FREE', 'PAID'] },
          price: { type: 'number', nullable: true },
          currency: { type: 'string', nullable: true },
          location: { type: 'string', nullable: true },
          latitude: { type: 'number', nullable: true },
          longitude: { type: 'number', nullable: true },
          startTime: { type: 'string', format: 'date-time', nullable: true },
          endTime: { type: 'string', format: 'date-time', nullable: true },
          maxAttendees: { type: 'integer', nullable: true },
          status: { type: 'string' },
          createdBy: { $ref: '#/components/schemas/User' },
          community: { $ref: '#/components/schemas/Community' },
          isRegistered: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Membership: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          communityId: { type: 'string', format: 'uuid' },
          role: { type: 'string', enum: ['OWNER', 'ORGANIZER', 'MEMBER'] },
          status: { type: 'string', enum: ['JOINED', 'PENDING', 'INVITED'] },
          joinedAt: { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        responses: {
          '200': { description: 'OK' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Create profile and get token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                  name: { type: 'string' },
                  city: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  interests: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User created' },
          '409': { description: 'Email already registered', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Login and get token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Token returned' },
          '401': { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/users/me': {
      get: {
        summary: 'Get current profile',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Profile', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
        },
      },
      patch: {
        summary: 'Update profile',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  handle: { type: 'string' },
                  bio: { type: 'string' },
                  avatarUrl: { type: 'string' },
                  city: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  interests: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Updated profile' },
        },
      },
    },
    '/users/me/communities': {
      get: {
        summary: 'List my communities',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'query', name: 'role', schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Memberships' },
        },
      },
    },
    '/tags': {
      get: {
        summary: 'Search tags',
        parameters: [{ in: 'query', name: 'search', schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Tags', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Tag' } } } } },
        },
      },
      post: {
        summary: 'Create a tag',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string' },
                  icon: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Tag created' },
        },
      },
    },
    '/communities': {
      get: {
        summary: 'Explore communities',
        parameters: [
          { in: 'query', name: 'search', schema: { type: 'string' } },
          { in: 'query', name: 'city', schema: { type: 'string' } },
          { in: 'query', name: 'tag', schema: { type: 'string' } },
          { in: 'query', name: 'purpose', schema: { type: 'string' } },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': { description: 'Communities list', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Community' } } } } },
        },
      },
      post: {
        summary: 'Create a community',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  purposes: { type: 'array', items: { type: 'string' } },
                  city: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  isPublic: { type: 'boolean' },
                  tags: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Community created' },
        },
      },
    },
    '/communities/{id}': {
      get: {
        summary: 'Get community details',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Community', content: { 'application/json': { schema: { $ref: '#/components/schemas/Community' } } } },
          '404': { description: 'Not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      patch: {
        summary: 'Update community',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  purposes: { type: 'array', items: { type: 'string' } },
                  city: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  isPublic: { type: 'boolean' },
                  tags: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Updated' },
        },
      },
    },
    '/communities/{id}/join': {
      post: {
        summary: 'Join a community',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Membership', content: { 'application/json': { schema: { $ref: '#/components/schemas/Membership' } } } },
        },
      },
    },
    '/communities/{id}/membership': {
      delete: {
        summary: 'Leave a community',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '204': { description: 'Left community' },
        },
      },
    },
    '/communities/{id}/members': {
      get: {
        summary: 'List community members',
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { type: 'string' } },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': { description: 'Members' },
        },
      },
    },
    '/events': {
      get: {
        summary: 'Explore events',
        parameters: [
          { in: 'query', name: 'communityId', schema: { type: 'string' } },
          { in: 'query', name: 'search', schema: { type: 'string' } },
          { in: 'query', name: 'city', schema: { type: 'string' } },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': { description: 'Events list', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Event' } } } } },
        },
      },
    },
    '/events/{id}': {
      get: {
        summary: 'Get event details',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Event', content: { 'application/json': { schema: { $ref: '#/components/schemas/Event' } } } },
          '404': { description: 'Not found' },
        },
      },
    },
    '/events/communities/{communityId}/events': {
      get: {
        summary: 'List events in a community',
        parameters: [
          { in: 'path', name: 'communityId', required: true, schema: { type: 'string' } },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': { description: 'Events' },
        },
      },
      post: {
        summary: 'Create an event in a community',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'communityId', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title'],
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  type: { type: 'string', enum: ['FREE', 'PAID'] },
                  price: { type: 'number' },
                  currency: { type: 'string' },
                  location: { type: 'string' },
                  latitude: { type: 'number' },
                  longitude: { type: 'number' },
                  startTime: { type: 'string', format: 'date-time' },
                  endTime: { type: 'string', format: 'date-time' },
                  maxAttendees: { type: 'integer' },
                  status: { type: 'string', enum: ['PUBLISHED', 'DRAFT', 'CANCELLED'] },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Event created' },
        },
      },
    },
    '/events/{id}/register': {
      post: {
        summary: 'Register for an event',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '201': { description: 'Registered' },
        },
      },
      delete: {
        summary: 'Cancel event registration',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '204': { description: 'Cancelled' },
        },
      },
    },
  },
};
