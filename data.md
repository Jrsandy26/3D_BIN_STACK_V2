I have completed building my application in Google AI Studio.

The application is called:

MATERIAL FLOW OPTIMIZER

It is an industrial SaaS application for material-flow optimization, trolley planning, simulation, analysis, and operational dashboards.

IMPORTANT:
Do NOT modify, refactor, redesign, delete, or add anything to the application yet.

First, perform a COMPLETE technical architecture and production-readiness audit of the existing codebase.

Your job in this step is ONLY to inspect, understand, document, and identify what already exists and what is missing.

==================================================
1. APPLICATION ARCHITECTURE
==================================================

Analyze the entire project and explain:

- Frontend framework
- Build tool
- Programming language
- UI framework/library
- CSS architecture
- State management
- Routing
- Component architecture
- Utility/helper architecture
- API/service architecture
- Authentication
- Database
- File storage
- External APIs
- AI/Gemini integrations if any
- Simulation engine
- 3D rendering libraries
- Optimization/calculation engine
- Charts/data visualization libraries
- Environment configuration
- Deployment configuration

Create a high-level architecture diagram in text:

User
 ↓
Frontend
 ↓
API / Server
 ↓
Business Logic
 ↓
Database / External Services
 ↓
Response

Clearly identify which parts run:

CLIENT-SIDE
SERVER-SIDE
BUILD-TIME
EXTERNAL SERVICE

==================================================
2. PROJECT STRUCTURE
==================================================

Analyze the complete folder and file structure.

Explain the purpose of every important directory and file.

Create a table:

File / Folder | Purpose | Client/Server | Important Dependencies | Production Concern

Identify:

- Unused files
- Duplicate files
- Dead code
- Temporary files
- Test files
- Development-only files
- Hardcoded configuration
- Hardcoded URLs
- Hardcoded API keys
- Sensitive information
- Large assets
- Unnecessary dependencies

Do NOT delete anything.

==================================================
3. API AND BACKEND ARCHITECTURE
==================================================

Identify every API call in the application.

For each API:

- Endpoint
- HTTP method
- Request payload
- Response
- Where it is called
- Whether it is client-side or server-side
- Authentication requirement
- API key requirement
- Error handling
- Timeout handling
- Retry handling
- Rate-limit handling

Create a table:

API | Purpose | Called From | Secret Required | Server-side? | Risk | Recommendation

Pay special attention to:

- Gemini APIs
- External optimization APIs
- Database APIs
- Any third-party services
- Fetch/axios calls
- WebSocket connections

==================================================
4. SECURITY AUDIT
==================================================

DO NOT change anything.

Identify security risks such as:

- API keys exposed in frontend
- Secrets inside source code
- Secrets inside VITE_* variables
- Public environment variables
- Direct external API calls from browser
- Missing authentication
- Missing authorization
- Missing input validation
- Unsafe user input
- Arbitrary URL proxying
- CORS problems
- Missing rate limiting
- Sensitive data exposed to browser
- Excessive error information
- Insecure file uploads
- Unsafe database queries
- Missing security headers

For each issue give:

Severity:
CRITICAL / HIGH / MEDIUM / LOW

Risk:

Recommended solution:

Do not implement the solution yet.

==================================================
5. VERCEL DEPLOYMENT AUDIT
==================================================

Determine whether this project is currently ready for Vercel.

Check:

- package.json
- build command
- start command
- output directory
- framework detection
- Vercel configuration
- API routes
- serverless functions
- SPA routing
- environment variables
- Node.js version
- Python usage if any
- server-side code compatibility
- filesystem usage
- persistent server requirements
- WebSocket requirements
- long-running processes
- background jobs
- cron requirements

Determine:

WHAT WILL WORK DIRECTLY ON VERCEL

WHAT WILL NOT WORK ON VERCEL

WHAT NEEDS TO BE MODIFIED

WHAT REQUIRES AN EXTERNAL SERVICE

Do not make changes.

==================================================
6. PERFORMANCE AUDIT
==================================================

Analyze performance risks.

Check:

- Initial JavaScript bundle
- Large dependencies
- 3D libraries
- Three.js usage
- GLB/GLTF models
- Textures
- Images
- Fonts
- Chart libraries
- Large JSON files
- Unnecessary renders
- useEffect usage
- State updates
- API calls
- Duplicate API calls
- Memory leaks
- Event listeners
- Animation loops
- WebGL rendering
- Canvas rendering
- Large calculations running in browser
- Synchronous calculations
- Lazy loading
- Code splitting
- Dynamic imports

Identify the TOP 10 performance improvements.

For each:

Current problem
Impact
Recommended solution
Priority

Do not implement anything.

==================================================
7. 3D / SIMULATION ARCHITECTURE
==================================================

Because this application contains material-flow/trolley simulation, deeply analyze the simulation architecture.

Identify:

- 3D engine
- Rendering pipeline
- Scene structure
- Models
- Animation system
- Physics engine if any
- Collision detection
- Camera controls
- State synchronization
- Simulation calculations
- Frame/update loop
- Data visualization
- Performance bottlenecks

Determine whether the simulation is:

CLIENT-SIDE
SERVER-SIDE
HYBRID

Explain why.

Identify whether heavy calculations could block the browser.

Recommend whether calculations should remain client-side or move to a server/worker.

Do not change anything.

==================================================
8. OPTIMIZATION ENGINE
==================================================

Find the actual trolley/material-flow optimization logic.

Explain:

- Where the algorithm exists
- Inputs
- Outputs
- Constraints
- Calculation method
- Complexity
- Where calculations execute
- Whether calculations are synchronous
- Whether calculations can timeout
- Whether calculations can consume excessive memory
- Whether calculations can be moved to a server/worker

Create:

INPUT
 ↓
VALIDATION
 ↓
OPTIMIZATION
 ↓
RESULT
 ↓
VISUALIZATION

Explain every stage.

==================================================
9. DATABASE / DATA STORAGE
==================================================

Determine whether the application uses:

- Database
- LocalStorage
- IndexedDB
- Firebase
- Supabase
- PostgreSQL
- MongoDB
- Files
- Static JSON
- Browser memory

Identify all persistent data.

Explain:

What data is stored
Where it is stored
Who can access it
Whether it is secure
Whether it survives deployment
Whether backups are required

If there is no database, explicitly state:

"NO DATABASE CURRENTLY IMPLEMENTED"

Do not assume one exists.

==================================================
10. AUTHENTICATION AND AUTHORIZATION
==================================================

Determine:

- Is login implemented?
- What authentication system is used?
- Where sessions/tokens are stored?
- Are protected routes implemented?
- Are API endpoints protected?
- Are roles implemented?
- Is organization/plant-level access implemented?

If missing, recommend an architecture suitable for an internal enterprise industrial application.

Do not implement it.

==================================================
11. ERROR HANDLING
==================================================

Audit:

- API errors
- Network errors
- Calculation errors
- Simulation errors
- 3D rendering errors
- Database errors
- Authentication errors
- Invalid user input
- Timeout errors

Determine whether the application has:

- Error boundaries
- Retry mechanisms
- User-friendly error messages
- Logging
- Error IDs
- Fallback UI

Identify gaps.

==================================================
12. OBSERVABILITY AND MONITORING
==================================================

Determine what monitoring currently exists.

Check for:

- Console logging
- Structured logging
- Error tracking
- Performance monitoring
- API latency monitoring
- Database monitoring
- User analytics
- Health checks
- Uptime monitoring
- Deployment monitoring

Then recommend what should eventually be added.

Separate:

MUST HAVE
SHOULD HAVE
OPTIONAL

Do not install or implement anything yet.

==================================================
13. MAINTENANCE ARCHITECTURE
==================================================

Determine whether the application requires:

- Cron jobs
- Scheduled cleanup
- Database backups
- Cache cleanup
- Temporary file cleanup
- Model/data refresh
- External API health checks
- Scheduled reports
- Maintenance mode
- Background workers

Explain which of these are actually necessary for THIS application.

Do not assume that every feature is required.

==================================================
14. DEPLOYMENT ARCHITECTURE
==================================================

Recommend the ideal production architecture based ONLY on the existing code.

For example:

GitHub
 ↓
Vercel
 ↓
Frontend
 ↓
Vercel Functions
 ↓
Database
 ↓
External APIs

OR, if Vercel is not suitable for some component:

Vercel
 ↓
External Backend / Worker
 ↓
Database

Explain exactly why.

Do not change the architecture yet.

==================================================
15. ENVIRONMENT VARIABLES
==================================================

Find every environment variable currently used.

Create:

Variable | Purpose | Client/Server | Secret? | Required in Production?

Also identify hardcoded values that should become environment variables.

DO NOT expose actual secret values in your report.

If you find a secret, report only:

"SECRET FOUND — DO NOT EXPOSE"

Never print the actual secret.

==================================================
16. DEPENDENCY AUDIT
==================================================

Analyze package.json and all dependencies.

Create:

Dependency | Purpose | Used? | Heavy? | Production Risk | Recommendation

Identify:

- Unused dependencies
- Duplicate dependencies
- Very large dependencies
- Development-only packages
- Packages incompatible with Vercel
- Packages that can be replaced
- Packages that should be lazy-loaded

Do not uninstall anything.

==================================================
17. PRODUCTION READINESS SCORE
==================================================

Give the current application a score:

Architecture: /10
Security: /10
Performance: /10
Scalability: /10
Vercel readiness: /10
Monitoring: /10
Maintainability: /10
UX reliability: /10

Then provide:

OVERALL PRODUCTION READINESS: /100

==================================================
18. PRIORITY ROADMAP
==================================================

Create a roadmap with ONLY things that are actually necessary.

PHASE 0 — CRITICAL BEFORE DEPLOYMENT

PHASE 1 — PRODUCTION HARDENING

PHASE 2 — MONITORING & OBSERVABILITY

PHASE 3 — PERFORMANCE OPTIMIZATION

PHASE 4 — ENTERPRISE FEATURES

For every item provide:

Priority
Reason
Estimated complexity
Files/components affected

==================================================
19. FINAL ARCHITECTURE DIAGRAM
==================================================

Create a final recommended architecture diagram based on the ACTUAL application.

Show:

User
 ↓
Frontend
 ↓
Authentication
 ↓
API / Proxy
 ↓
Business Logic
 ↓
Optimization Engine
 ↓
Simulation
 ↓
Database
 ↓
External Services
 ↓
Monitoring

Only include components that are actually required.

==================================================
20. MOST IMPORTANT FINAL OUTPUT
==================================================

At the end, provide a section called:

"WHAT SHOULD WE DO NEXT?"

Give me the exact top 10 actions I should perform before deploying this application to Vercel.

Do NOT modify the code.

Do NOT install packages.

Do NOT refactor.

Do NOT redesign.

Do NOT delete files.

Do NOT create new architecture without first explaining the existing architecture.

This is an AUDIT ONLY.

I want to understand the current system completely before making production changes.   so generate audit.md file  and place all details