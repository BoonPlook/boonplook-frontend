# บุญปลูก frontend

Next.js frontend for the Boon Plook LINE Mini App. The login, registration, and
profile pages are available at `/`, `/register`, and `/profile`.

## LINE and backend setup

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_LIFF_ID` to the LIFF ID from the LINE Developers Console and
   `BACKEND_API_BASE_URL` to the backend origin. The existing
   `NEXT_PUBLIC_API_BASE_URL` key is also supported for local setup.
3. Configure LIFF with `openid` and `profile` scopes. If its channel is in
   development status, add the testing LINE account as a channel developer.
4. Ensure the backend is reachable from the Next.js server, then install
   dependencies and start the app:

   ```bash
   npm install
   npm run dev
   ```

The browser sends API requests to same-origin Next.js routes. Those routes
proxy to the backend, so the browser does not call the backend origin directly.
After LINE login, `POST /api/auth/login` sends the LINE ID token and LINE user
ID. Unregistered accounts go to `/register`; registration sends
`POST /api/auth/register` with the LINE ID token and entered user fields. The
returned backend JWT is stored for the current tab, and `/profile` loads with
`GET /api/users/profile`. The profile edit form updates the three editable
fields through `PUT /api/users/profile`.

Use a test database while exercising registration because that endpoint creates
a user record.
