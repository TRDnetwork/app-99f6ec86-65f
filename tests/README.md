# SubHub Test Suite

## How to Run
1. Install dependencies: `npm install vitest jsdom @testing-library/react @testing-library/dom`
2. Run tests: `npm test` or `npx vitest`

## Test Coverage
- **app.test.js**: Unit tests for the React Checkout component
  - Tests UI rendering for different plans (Pro, Enterprise)
  - Validates checkout flow initiation
  - Checks error handling and loading states
  - Mocks Stripe.js and fetch calls

- **api.test.js**: Integration tests for Supabase API interactions
  - Tests database queries with proper filtering
  - Validates function invocations (Stripe checkout, cancellation)
  - Verifies Row Level Security implementation
  - Mocks Supabase client methods

## Notes
- All sensitive API calls are tested with mocked responses
- Environment-specific configurations are abstracted
- Tests verify both happy paths and error conditions
- Security controls like RLS policies are validated through query structure checks