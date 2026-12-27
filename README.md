<<<<<<< HEAD
# Smart Xerox — Phase 1

Customer-facing upload and print-configuration starter for a single Xerox shop.

## Requirements
- Node.js 20 or newer
- npm

## Run locally

Open two terminals.

### 1. Backend
```bash
cd server
npm install
npm run dev
```
API runs at http://localhost:5000

### 2. Customer app
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown in the terminal (usually http://localhost:5173).

## What works in Phase 1
- Responsive customer page for Android, iPhone and desktop browsers
- Upload one PDF, Word, Excel, CSV or common image file
- File type and 50 MB size validation on the server
- PDF page count detection; images count as one page
- B&W / colour, paper size, single/double-sided and copies
- Estimated pricing for files whose page count is known
- Upload creates a local print job record and returns a job ID

## Important Phase 1 limitations
- This is a development starter, not yet a public production service.
- Word and Excel files are accepted, but their final page count is not calculated yet. Their price is shown as pending until a document conversion/preview service is added.
- No payment is collected and no printer is triggered yet. Never print a job based only on a customer-side payment success screen.
- Files are stored locally in `server/uploads`. Add authentication, retention cleanup, malware scanning, HTTPS and private object storage before public deployment.
- The API currently allows local development origins. Configure production CORS and HTTPS before exposing it publicly.

## Use on a phone on the same Wi-Fi
1. Find your Windows PC's LAN IPv4 address using `ipconfig`.
2. Start Vite with `npm run dev -- --host 0.0.0.0`.
3. Set `VITE_API_URL=http://YOUR_PC_IP:5000` in `client/.env` (copy `.env.example`).
4. Set `server/.env` `CLIENT_ORIGIN` to the Vite URL reachable from the phone, for example `http://YOUR_PC_IP:5173`.
5. Open `http://YOUR_PC_IP:5173` on the phone.

Some mobile browser features and camera/QR scanning require HTTPS outside localhost. For a real shop QR code, deploy the customer app/API behind HTTPS with a stable domain. Do not expose the development server directly to the internet.

## Suggested next milestones
1. Add office document conversion (LibreOffice headless) for accurate page counts and previews.
2. Build Electron owner dashboard and Windows printer discovery.
3. Add server-verified UPI payment, webhook reconciliation and refunds.
4. Add a local print agent with a paid-job-only queue and printer status checks.
=======
# smart-xerox
QR-Based Smart Xerox Self-Service Printing System
>>>>>>> 783acbc7114a09b317ea242363366a8ccc770ae9
