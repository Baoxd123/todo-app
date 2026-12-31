const request = require('supertest');
const express = require('express');
const { errorHandler, ApiError } = require('../middleware/errorHandler');

describe('Error Handling Middleware', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  describe('Scenario: Unhandled exception is converted to a safe 500 response', () => {
    it('should return 500 status code', async () => {
      app.get('/test-error', (req, res, next) => {
        next(new Error('Unexpected error'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test-error');

      expect(response.status).toBe(500);
    });

    it('should return response body matching standard error schema', async () => {
      app.get('/test-error', (req, res, next) => {
        next(new Error('Unexpected error'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test-error');

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.body.error.message).toBe('Unexpected error');
    });

    it('should not crash the server process', async () => {
      app.get('/test-error', (req, res, next) => {
        next(new Error('Unexpected error'));
      });
      app.use(errorHandler);

      await request(app).get('/test-error');

      // If we can make another request, the server is still running
      app.get('/test-alive', (req, res) => res.json({ alive: true }));
      const response = await request(app).get('/test-alive');
      expect(response.status).toBe(200);
      expect(response.body.alive).toBe(true);
    });
  });

  describe('Scenario: Known client error uses appropriate status code', () => {
    it('should return 400 status code for bad request', async () => {
      app.post('/test-validation', (req, res, next) => {
        next(ApiError.badRequest('Invalid payload'));
      });
      app.use(errorHandler);

      const response = await request(app).post('/test-validation').send({});

      expect(response.status).toBe(400);
    });

    it('should return response body matching standard error schema', async () => {
      app.post('/test-validation', (req, res, next) => {
        next(ApiError.badRequest('Invalid payload'));
      });
      app.use(errorHandler);

      const response = await request(app).post('/test-validation').send({});

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error.code).toBe('BAD_REQUEST');
      expect(response.body.error.message).toBe('Invalid payload');
    });
  });

  describe('Scenario: Error schema includes code and message', () => {
    it('should include error.code in response', async () => {
      app.get('/test-error', (req, res, next) => {
        next(ApiError.notFound('Resource not found'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test-error');

      expect(response.body.error).toHaveProperty('code');
      expect(typeof response.body.error.code).toBe('string');
    });

    it('should include error.message in response', async () => {
      app.get('/test-error', (req, res, next) => {
        next(ApiError.notFound('Resource not found'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test-error');

      expect(response.body.error).toHaveProperty('message');
      expect(typeof response.body.error.message).toBe('string');
    });

    it('should optionally include error.details in response', async () => {
      app.post('/test-error', (req, res, next) => {
        next(ApiError.badRequest('Validation failed', { field: 'email', reason: 'invalid format' }));
      });
      app.use(errorHandler);

      const response = await request(app).post('/test-error').send({});

      expect(response.body.error).toHaveProperty('details');
      expect(response.body.error.details).toEqual({ field: 'email', reason: 'invalid format' });
    });

    it('should not include details field when not provided', async () => {
      app.get('/test-error', (req, res, next) => {
        next(ApiError.notFound('Not found'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test-error');

      expect(response.body.error).not.toHaveProperty('details');
    });
  });

  describe('ApiError utility methods', () => {
    it('should create 400 Bad Request error', async () => {
      app.post('/test', (req, res, next) => {
        next(ApiError.badRequest('Bad request'));
      });
      app.use(errorHandler);

      const response = await request(app).post('/test').send({});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('BAD_REQUEST');
    });

    it('should create 404 Not Found error', async () => {
      app.get('/test', (req, res, next) => {
        next(ApiError.notFound('Not found'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('should create 500 Internal Server Error', async () => {
      app.get('/test', (req, res, next) => {
        next(ApiError.internal('Internal error'));
      });
      app.use(errorHandler);

      const response = await request(app).get('/test');

      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
