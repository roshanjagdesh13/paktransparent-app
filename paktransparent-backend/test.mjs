/**
 * Automated End-to-End Test Suite for Pakistan Transparent Backend API
 * Uses in-memory request/response mocks to test all endpoints reliably.
 */

import { EventEmitter } from 'node:events';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dataDirectory = await mkdtemp(join(tmpdir(), 'paktransparent-test-'));
process.env.PAKTRANSPARENT_DB_FILE = join(dataDirectory, 'db.json');

let handleRequest;

function executeRequest(method, url, data = null, token = null) {
  return new Promise((resolve, reject) => {
    // Create mock request
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.headers = {
      host: 'localhost:3000',
      'content-type': 'application/json',
      accept: 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    };

    // Create mock response
    let statusCode = 200;
    const responseHeaders = {};
    let responseBody = '';

    const res = {
      setHeader(k, v) {
        responseHeaders[k.toLowerCase()] = v;
      },
      writeHead(code, headers) {
        statusCode = code;
        if (headers) {
          for (const [k, v] of Object.entries(headers)) {
            responseHeaders[k.toLowerCase()] = v;
          }
        }
      },
      write(chunk) {
        responseBody += chunk;
      },
      end(chunk) {
        if (chunk) responseBody += chunk;
        let parsedData = responseBody;
        try {
          parsedData = JSON.parse(responseBody);
        } catch {}
        resolve({ status: statusCode, headers: responseHeaders, data: parsedData });
      },
    };

    // Trigger request handling
    handleRequest(req, res).catch(reject);

    // Stream body if any
    process.nextTick(() => {
      if (data) {
        req.emit('data', JSON.stringify(data));
      }
      req.emit('end');
    });
  });
}

async function runTests() {
  console.log('🧪 Starting Pakistan Transparent API Test Suite...\n');
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`✅ PASS: ${name}`);
      passed++;
    } catch (e) {
      console.error(`❌ FAIL: ${name} ->`, e.message);
      failed++;
    }
  }

  // 1. Citizen Login
  let citizenToken = '';
  await test('Citizen Login with valid credentials', async () => {
    const res = await executeRequest('POST', '/api/auth/login', {
      email: 'citizen@paktransparent.pk',
      password: 'Citizen@123',
      role: 'citizen',
    });
    if (res.status !== 200 || !res.data.success) throw new Error(`Status ${res.status}: ${JSON.stringify(res.data)}`);
    citizenToken = res.data.data.token;
  });

  // 2. Official Login
  let officialToken = '';
  await test('Government Official Login', async () => {
    const res = await executeRequest('POST', '/api/auth/login', {
      email: 'official@paktransparent.pk',
      password: 'Official@123',
      role: 'government',
    });
    if (res.status !== 200 || !res.data.success) throw new Error(`Status ${res.status}: ${JSON.stringify(res.data)}`);
    officialToken = res.data.data.token;
  });

  // 3. User Registration
  await test('New Citizen Registration', async () => {
    const res = await executeRequest('POST', '/api/auth/register', {
      name: 'Test Citizen User',
      email: `test_${Date.now()}@paktransparent.pk`,
      password: 'TestPassword@123',
      role: 'citizen',
      district: 'Faisalabad',
      province: 'punjab',
    });
    if (res.status !== 201 || !res.data.success) throw new Error(`Status ${res.status}: ${JSON.stringify(res.data)}`);
  });

  // 4. Fetch Projects List
  await test('GET /api/projects - Returns paginated projects', async () => {
    const res = await executeRequest('GET', '/api/projects?page=1&limit=5');
    if (res.status !== 200 || !res.data.success || !Array.isArray(res.data.data)) {
      throw new Error(`Failed to fetch projects: ${JSON.stringify(res.data)}`);
    }
    if (res.data.data.length === 0) throw new Error('Expected projects array to be populated');
  });

  for (const endpoint of ['/api/projects', '/api/reports']) {
    await test(endpoint + ' returns consistent pages and defaults', async () => {
      const baseline = await executeRequest('GET', endpoint);
      assert.equal(baseline.status, 200);
      assert.equal(baseline.data.pagination.page, 1);
      assert.equal(baseline.data.pagination.limit, 20);
      assert.ok(baseline.data.data.length > 0);

      const second = await executeRequest('GET', endpoint + '?page=2&limit=1');
      assert.equal(second.status, 200);
      assert.equal(second.data.pagination.page, 2);
      assert.equal(second.data.pagination.hasPrevious, true);
      assert.deepEqual(second.data.data, baseline.data.data.slice(1, 2));

      const beyond = await executeRequest('GET', endpoint + '?page=9007199254740991');
      assert.equal(beyond.status, 200);
      assert.equal(beyond.data.pagination.hasNext, false);
      assert.deepEqual(beyond.data.data, []);
    });

    await test(endpoint + ' rejects invalid page and limit values', async () => {
      for (const query of ['page=', 'page=0', 'page=-1', 'page=2foo', 'page=9007199254740992',
        'limit=0', 'limit=-1', 'limit=1.5', 'limit=101']) {
        const response = await executeRequest('GET', endpoint + '?' + query);
        assert.equal(response.status, 400, query);
        assert.equal(response.data.success, false, query);
      }
    });
  }

  // 5. Create Project (Official Action)
  let createdProjectId = '';
  await test('POST /api/projects - Official sanctions new project', async () => {
    const res = await executeRequest(
      'POST',
      '/api/projects',
      {
        name: 'Automated Test Hospital Wing',
        description: 'New intensive care and emergency response unit in Quetta.',
        category: 'healthcare',
        province: 'balochistan',
        district: 'Quetta',
        budgetAllocated: 5000000000,
      },
      officialToken
    );
    if (res.status !== 201 || !res.data.success) throw new Error(`Project creation failed: ${JSON.stringify(res.data)}`);
    createdProjectId = res.data.data.id;
  });

  // 6. Get Project by ID
  await test('GET /api/projects/:id - Fetch single project', async () => {
    const res = await executeRequest('GET', `/api/projects/${createdProjectId}`);
    if (res.status !== 200 || !res.data.success || res.data.data.id !== createdProjectId) {
      throw new Error(`Failed to fetch project ${createdProjectId}`);
    }
  });

  // 7. Submit Citizen Report
  let createdReportId = '';
  await test('POST /api/reports - Citizen submits complaint', async () => {
    const res = await executeRequest(
      'POST',
      '/api/reports',
      {
        projectId: createdProjectId,
        title: 'Delay observed in Quetta hospital foundation excavation',
        description: 'Heavy machinery has not arrived on site despite deadline passing.',
        category: 'delay',
        isAnonymous: false,
      },
      citizenToken
    );
    if (res.status !== 201 || !res.data.success) throw new Error(`Report submission failed: ${JSON.stringify(res.data)}`);
    createdReportId = res.data.data.id;
  });

  await test('GET /api/reports/my - Signed-in citizen can page through submitted reports', async () => {
    const first = await executeRequest('GET', '/api/reports/my?limit=1', null, citizenToken);
    assert.equal(first.status, 200);
    assert.equal(first.data.data[0].id, createdReportId);
    assert.equal(first.data.pagination.limit, 1);
    assert.equal(first.data.pagination.page, 1);
    assert.ok(first.data.pagination.total >= 1);

    const next = await executeRequest('GET', '/api/reports/my?page=2&limit=1', null, citizenToken);
    assert.equal(next.status, 200);
    assert.equal(next.data.pagination.page, 2);
    assert.equal(next.data.pagination.total, first.data.pagination.total);
    assert.ok(next.data.data.every(report => report.id !== createdReportId));
  });

  // 8. Update Report Status (Government Resolution)
  await test('PATCH /api/reports/:id/status - Government official resolves complaint', async () => {
    const res = await executeRequest(
      'PATCH',
      `/api/reports/${createdReportId}/status`,
      {
        status: 'resolved',
        response: 'Heavy machinery mobilized and on-site inspection verified.',
        actionTaken: 'Contractor issued notice to expedite shift hours.',
      },
      officialToken
    );
    if (res.status !== 200 || !res.data.success || res.data.data.status !== 'resolved') {
      throw new Error(`Failed to update report status: ${JSON.stringify(res.data)}`);
    }
  });

  // 9. Audit Trail Verification
  await test('GET /api/audit - Audit trail contains logged actions', async () => {
    const res = await executeRequest('GET', '/api/audit', null, officialToken);
    if (res.status !== 200 || !res.data.success || !Array.isArray(res.data.data)) {
      throw new Error(`Failed to fetch audit records: ${JSON.stringify(res.data)}`);
    }
  });

  // 10. Web Frontend Single Page Application Serving
  await test('GET / - Serves Web Application HTML', async () => {
    const res = await executeRequest('GET', '/');
    if (res.status !== 200 || !res.headers['content-type']?.includes('text/html')) {
      throw new Error(`Failed to serve index.html: status ${res.status}`);
    }
  });

  // 11. Static CSS Assets Serving
  await test('GET /styles.css - Serves Web Application Stylesheet', async () => {
    const res = await executeRequest('GET', '/styles.css');
    if (res.status !== 200 || !res.headers['content-type']?.includes('text/css')) {
      throw new Error(`Failed to serve styles.css: status ${res.status}`);
    }
  });

  // 12. Static JavaScript Bundle Serving
  await test('GET /app.js - Serves Web Application JavaScript', async () => {
    const res = await executeRequest('GET', '/app.js');
    if (res.status !== 200 || !res.headers['content-type']?.includes('javascript')) {
      throw new Error(`Failed to serve app.js: status ${res.status}`);
    }
  });

  // 13. Macro Analytics Endpoint
  await test('GET /api/analytics - Returns Macro Transparency Metrics', async () => {
    const res = await executeRequest('GET', '/api/analytics');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    const { totalBudget, totalSpent, spendingRate, bySector } = res.data.data;
    const projects = await executeRequest('GET', '/api/projects');
    assert.ok(totalBudget > 0);
    assert.ok(totalSpent > 0);
    assert.equal(totalBudget, projects.data.data.reduce((sum, project) => sum + project.budgetAllocated, 0));
    assert.equal(totalSpent, projects.data.data.reduce((sum, project) => sum + project.budgetSpent, 0));
    assert.equal(spendingRate, Math.round(totalSpent / totalBudget * 100));
    const healthcare = projects.data.data.filter(project => project.category === 'healthcare');
    assert.equal(bySector.healthcare.count, healthcare.length);
    assert.equal(bySector.healthcare.budget, healthcare.reduce((sum, project) => sum + project.budgetAllocated, 0));
  });

  // 14. Budget Comparison Endpoint
  await test('GET /api/budget/comparison - Returns Project Comparison Matrix', async () => {
    const res = await executeRequest('GET', '/api/budget/comparison');
    if (res.status !== 200 || !res.data.success || !Array.isArray(res.data.data)) {
      throw new Error(`Failed to fetch budget comparison: ${JSON.stringify(res.data)}`);
    }
    const created = res.data.data.find(project => project.id === createdProjectId);
    assert.equal(created.title, 'Automated Test Hospital Wing');
    assert.equal(created.sector, 'healthcare');
    assert.equal(created.budget, 5000000000);
    assert.equal(created.progress, 0);
    assert.equal(created.variance, 0);
  });

  console.log(`\n========================================`);
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) process.exitCode = 1;
}

try {
  ({ handleRequest } = await import('./server.mjs'));
  await runTests();
} finally {
  await rm(dataDirectory, { recursive: true, force: true });
}
