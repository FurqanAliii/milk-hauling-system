# Milk Hauling Route Tracking System

A Progressive Web App (PWA) for managing milk hauling operations, including driver ticket management, farm stop tracking, and admin CRUD operations.

## Features

### Driver App
- **Offline-First**: Works without internet connection, syncs when online
- **Ticket Management**: Create, track, and close milk pickup tickets
- **Farm Stops**: Record milk pickups with volume/weight calculations
- **Barcode Scanning**: Scan sample barcodes for quick farm identification
- **GPS Tracking**: Automatic route tracking and location recording
- **Digital Signatures**: Capture driver and receiver signatures

### Admin Panel
- **Dashboard**: Overview of operations, recent tickets, statistics
- **Hauler Management**: CRUD operations for hauling companies
- **Driver Management**: Manage driver accounts and assignments
- **Farm Management**: Track farms with tank configurations
- **Plant Management**: Manage receiving plants
- **Ticket Reports**: View all tickets, download PDFs, send emails

## Tech Stack

### Backend
- Node.js + Express
- PostgreSQL with Sequelize ORM
- JWT Authentication
- PDFKit for PDF generation
- Nodemailer for email notifications

### Frontend
- React 18 + Vite
- Tailwind CSS
- React Router
- Dexie.js (IndexedDB wrapper) for offline storage
- html5-qrcode for barcode scanning
- react-signature-canvas for signatures

## Getting Started

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- npm or yarn

### Installation

1. Clone the repository:
\`\`\`bash
cd milk-hauling-system
\`\`\`

2. Install dependencies:
\`\`\`bash
npm run install:all
\`\`\`

3. Start the database:
\`\`\`bash
docker-compose up -d postgres
\`\`\`

4. Configure environment variables:
\`\`\`bash
cp backend/.env.example backend/.env
# Edit .env with your configuration
\`\`\`

5. Start the development servers:
\`\`\`bash
npm run dev
\`\`\`

### Default URLs
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001/api

### Default Admin Account
- Email: admin@milkhaul.com
- Password: admin123

## Project Structure

\`\`\`
milk-hauling-system/
├── backend/
│   ├── src/
│   │   ├── index.js          # Express server entry
│   │   ├── models/           # Sequelize models
│   │   ├── routes/           # API routes
│   │   ├── middleware/       # Auth & validation middleware
│   │   └── utils/            # Utility functions
│   ├── config/               # Database config
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Main app with routing
│   │   ├── contexts/         # React contexts
│   │   ├── services/         # API & database services
│   │   ├── layouts/          # Layout components
│   │   └── pages/            # Page components
│   ├── vite.config.js        # Vite + PWA config
│   └── package.json
├── docker-compose.yml
└── README.md
\`\`\`

## API Endpoints

### Authentication
- POST /api/auth/login
- POST /api/auth/register
- POST /api/auth/forgot-password
- POST /api/auth/reset-password

### Haulers
- GET/POST /api/haulers
- GET/PUT/DELETE /api/haulers/:id

### Drivers
- GET/POST /api/drivers
- GET/PUT/DELETE /api/drivers/:id

### Farms
- GET/POST /api/farms
- GET/PUT/DELETE /api/farms/:id

### Plants
- GET/POST /api/plants
- GET/PUT/DELETE /api/plants/:id

### Tanks
- GET/POST /api/tanks
- GET/PUT/DELETE /api/tanks/:id

### Tickets
- GET/POST /api/tickets
- GET/PUT /api/tickets/:id
- GET /api/tickets/:id/pdf
- POST /api/tickets/:id/email

### Farm Stops
- GET/POST /api/farm-stops
- GET/PUT /api/farm-stops/:id

### Sync (for offline)
- POST /api/sync/push - Push local changes
- GET /api/sync/pull - Pull server changes

## Environment Variables

### Backend (.env)
\`\`\`
NODE_ENV=development
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=milk_hauling
DB_USER=milk_admin
DB_PASSWORD=milk_secret_2024
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email
SMTP_PASS=your-password
\`\`\`

## License

MIT
