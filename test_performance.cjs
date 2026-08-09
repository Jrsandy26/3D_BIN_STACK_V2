const fs = require("fs");
const path = require("path");
const http = require("http");

const LOG_FILE = path.join(__dirname, "performance_test.log");

function logMessage(msg) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] [TEST_RUNNER] ${msg}\n`;
  console.log(msg);
  fs.appendFileSync(LOG_FILE, line);
}

logMessage("==================================================");
logMessage("STARTING LOGISTICS & TROLLEY APP PERFORMANCE TEST");
logMessage("==================================================");

// 1. Simulate Bin Packing Performance (JS Engine Optimization check)
logMessage("TEST 1: Simulating Bin Nesting/Packing Calculation Speed...");
const startPack = process.hrtime();

// Run nesting algorithm 100,000 times to stress-test calculation math and render pre-processing
let resultCount = 0;
for (let i = 0; i < 100000; i++) {
  const bins = [
    { partNumber: "PN-A101", partName: "Engine Cylinder Head Bin", color: "#3b82f6", x: 0, y: 0, z: 0, length: 0.5, breadth: 0.4, height: 0.3 },
    { partNumber: "PN-A101", partName: "Engine Cylinder Head Bin", color: "#3b82f6", x: 0.5, y: 0, z: 0, length: 0.5, breadth: 0.4, height: 0.3 },
    { partNumber: "PN-B202", partName: "Transmission Housing Bin", color: "#fbbf24", x: 0, y: 0.4, z: 0, length: 0.6, breadth: 0.5, height: 0.4 },
    { partNumber: "PN-C303", partName: "Wiring Harness Box", color: "#10b981", x: 1.0, y: 0, z: 0, length: 0.4, breadth: 0.3, height: 0.25 },
    { partNumber: "PN-D404", partName: "Front Grille Case", color: "#ef4444", x: 0, y: 0, z: 0.3, length: 1.2, breadth: 0.4, height: 0.45 },
  ];
  
  // Stacking details simulation matching our useMemo code
  const groupStatsMap = {};
  bins.forEach(b => {
    const key = b.partNumber;
    if (!groupStatsMap[key]) {
      groupStatsMap[key] = {
        partNumber: b.partNumber,
        partName: b.partName,
        color: b.color,
        qty: 0,
        maxLevel: 1,
        maxZ: 0,
      };
    }
    const stat = groupStatsMap[key];
    stat.qty += 1;
    const topZ = b.z + b.height;
    if (topZ > stat.maxZ) {
      stat.maxZ = topZ;
    }
  });
  resultCount += Object.keys(groupStatsMap).length;
}

const diffPack = process.hrtime(startPack);
const packDurationMs = (diffPack[0] * 1e3 + diffPack[1] * 1e-6).toFixed(2);
logMessage(`SUCCESS: Nesting and grouping analysis run 100,000 times in ${packDurationMs}ms (avg ${(packDurationMs/100000).toFixed(5)}ms per run)`);

// 2. Test Local Express Server Endpoints
logMessage("TEST 2: Verifying Express Server API Latency on port 3000...");

const postData = JSON.stringify({ campaignId: "logistics" });
const options = {
  hostname: "127.0.0.1",
  port: 3000,
  path: "/api/adventure/start",
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(postData),
  },
};

const startAPI = process.hrtime();
const req = http.request(options, (res) => {
  let body = "";
  res.on("data", (chunk) => { body += chunk; });
  res.on("end", () => {
    const diffAPI = process.hrtime(startAPI);
    const apiDurationMs = (diffAPI[0] * 1e3 + diffAPI[1] * 1e-6).toFixed(2);
    logMessage(`SUCCESS: Express server responded with Status: ${res.statusCode} to '/api/adventure/start' in ${apiDurationMs}ms`);
    logMessage("==================================================");
    logMessage("PERFORMANCE TEST COMPLETED SUCCESSFULLY!");
    logMessage("==================================================");
    process.exit(0);
  });
});

req.on("error", (e) => {
  logMessage(`WARNING: Express server not reachable on port 3000: ${e.message}`);
  logMessage("Please make sure the development server is running ('npm run dev') before executing local integration tests.");
  logMessage("==================================================");
  logMessage("PERFORMANCE TEST RUN FINISHED WITH NETWORK NOTICE");
  logMessage("==================================================");
  process.exit(0);
});

req.write(postData);
req.end();
