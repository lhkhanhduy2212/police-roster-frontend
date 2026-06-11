/**
 * Pre-generation script to check if backend is running
 * and provide helpful error messages
 */

const http = require('http');

const BACKEND_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000';
const ENDPOINTS = [
  '/api',              // Direct /api endpoint (if it returns JSON)
  '/api/api-json',
  '/api/api-docs',
  '/api/swagger-json',
  '/api-json',
  '/api-docs',
  '/swagger-json',
  '/v3/api-docs',
];

console.log('🔍 Checking backend availability...');
console.log(`   Base URL: ${BACKEND_URL}`);

function checkEndpoint(baseUrl, endpoint) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, baseUrl);
    const request = http.get(url.href, (response) => {
      let data = '';
      
      response.on('data', (chunk) => {
        data += chunk;
      });
      
      response.on('end', () => {
        if (response.statusCode === 200) {
          try {
            const json = JSON.parse(data);
            resolve({
              endpoint,
              statusCode: response.statusCode,
              valid: true,
              info: json.info || json.swagger || json.openapi || 'Valid OpenAPI spec'
            });
          } catch (e) {
            resolve({
              endpoint,
              statusCode: response.statusCode,
              valid: false,
              error: 'Invalid JSON response'
            });
          }
        } else {
          resolve({
            endpoint,
            statusCode: response.statusCode,
            valid: false,
            error: `HTTP ${response.statusCode}`
          });
        }
      });
    });

    request.on('error', (error) => {
      resolve({
        endpoint,
        valid: false,
        error: error.code || error.message
      });
    });

    request.setTimeout(5000, () => {
      request.destroy();
      resolve({
        endpoint,
        valid: false,
        error: 'Timeout'
      });
    });
  });
}

async function checkBackend() {
  const results = await Promise.all(
    ENDPOINTS.map(endpoint => checkEndpoint(BACKEND_URL, endpoint))
  );

  const validEndpoint = results.find(r => r.valid);

  if (validEndpoint) {
    console.log(`✅ Backend is running!`);
    console.log(`   Found OpenAPI spec at: ${BACKEND_URL}${validEndpoint.endpoint}`);
    console.log(`   Status: ${validEndpoint.info}`);
    return true;
  }

  // No valid endpoint found
  console.error('\n❌ Backend is not accessible or OpenAPI endpoint not found.\n');
  console.error('Tried endpoints:');
  results.forEach(result => {
    const status = result.valid ? '✅' : '❌';
    const error = result.error || `HTTP ${result.statusCode || 'N/A'}`;
    console.error(`   ${status} ${BACKEND_URL}${result.endpoint} - ${error}`);
  });

  console.error('\n💡 Troubleshooting:');
  console.error('   1. Make sure your backend server is running');
  console.error(`   2. Check that the backend is accessible at: ${BACKEND_URL}`);
  console.error('   3. Verify the OpenAPI/Swagger endpoint path (usually /api-json or /api-docs)');
  console.error('   4. Check CORS settings if backend is on a different port');
  console.error('\n   Alternative commands:');
  console.error('   - npm run gen-api (try port 3000)');
  console.error('   - npm run gen-api:docs (try /api-docs endpoint)');
  console.error('   - Or set NEXT_PUBLIC_API_BASE_URL env var before running');

  process.exit(1);
}

checkBackend().catch((error) => {
  console.error('❌ Error checking backend:', error.message);
  process.exit(1);
});

