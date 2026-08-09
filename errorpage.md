Act as a Senior Software Architect and Full Stack Engineer.

Enhance my application with production-grade error handling, user feedback screens, and resilience patterns.

Requirements:

1. Create dedicated pages/components for:

A. HTTP Error Pages
- 404 Not Found ( create an design like this https://spiraldb.com/404?via=404sdesign)
- 401 Unauthorized
- 403 Forbidden
- 429 Too Many Requests (Rate Limit Reached)
- 500 Internal Server Error
- 503 Service Unavailable (Maintenance Mode)

B. Authentication & Authorization States
- Session Expired
- Access Denied
- Account Suspended / Blocked

C. Network & API Error States
- No Internet Connection
- API Timeout
- Generic API Failure

D. UI States
- Empty State (No Data Available)
- Loading State (Skeleton Loader preferred)

2. Design Requirements
- Professional enterprise-grade UI
- Responsive for desktop, tablet, and mobile
- Modern design with illustrations/icons
- Consistent branding and color theme
- Clear user-friendly messages
- Accessibility compliant (WCAG)
- Dark mode support

3. Required Actions on Pages

404:
- Go Home
- Search
- Back Button

401:
- Login
- Register
- Go Home

403:
- Request Access
- Go Back

429:
- Retry Later
- Contact Support

500:
- Retry
- Return Home
- Report Issue

503:
- Show maintenance message
- Show expected availability if configured

Session Expired:
- Re-login button
- Preserve return URL

Access Denied:
- Contact Administrator
- Go Back

No Internet:
- Retry Connection
- Offline Indicator

API Timeout:
- Retry Request

Empty State:
- Show illustration
- CTA button to create new item

Loading:
- Skeleton loaders and progress indicators

Account Suspended:
- Contact Support
- View Help Center

4. Technical Requirements

- Implement global exception handling.
- Implement API interceptor/middleware for:
  - 401 responses
  - 403 responses
  - 429 responses
  - 500 responses
  - timeout handling
  - network failure detection

- Centralized error management service.
- Logging integration hooks for:
  - Sentry
  - Azure Application Insights
  - Datadog

- Correlation/Trace ID support.
- User-friendly error messages.
- Secure handling with no sensitive data exposure.

5. Monitoring & Telemetry

Add support for:
- Error logging
- Request tracing
- Health check endpoint (/health)
- Audit logging
- Performance monitoring
- Alerting integration

6. Deliverables

Generate:
- Folder structure
- Routing configuration
- Reusable error components
- Global error boundary
- Middleware/interceptor implementation
- Best practices for production deployment
- Sample UI layouts for every state
- Clean, maintainable, scalable code

Ensure the solution follows enterprise-level production standards and is ready for deployment.   so which one need for this application use this above.