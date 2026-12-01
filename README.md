# 🏄‍♂️ Surf App - El Salvador

A full-stack surf instructor booking platform connecting students with certified surf instructors across El Salvador's world-class surf beaches.

## 🌊 Features

- **User Authentication** - Secure login/registration with role-based access (Student, Instructor, Admin)
- **Instructor Profiles** - Detailed profiles with certifications, experience, and ratings
- **Beach Locations** - Dynamic beach cards with real images and difficulty ratings
- **Booking System** - Real-time availability and booking management
- **Messaging** - In-app messaging between students and instructors
- **Reviews & Ratings** - Student feedback system for instructors
- **Admin Dashboard** - Location management, user verification, and analytics
- **Email Notifications** - Automated emails for bookings and status updates

## 🛠️ Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
- **Language:** TypeScript
- **Database:** PostgreSQL with [Prisma ORM](https://www.prisma.io/)
- **Authentication:** [NextAuth.js v5](https://authjs.dev/)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com/)
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/) + [Radix UI](https://www.radix-ui.com/)
- **Email:** [Resend](https://resend.com/) + [React Email](https://react.email/)
- **Deployment:** [Vercel](https://vercel.com/)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Resend API key (for emails)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/deathwilliam/surfapp.git
   cd surfapp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   **Never point your local `.env` at the production database.** Use a local
   Postgres (or a Neon dev branch):
   ```bash
   docker run -d --name surfapp-db -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=surfapp -p 5432:5432 postgres:16-alpine
   ```

   ```env
   # Database (local)
   DATABASE_URL="postgresql://postgres:dev@localhost:5432/surfapp"
   
   # NextAuth
   AUTH_SECRET="your-secret-key-here"
   NEXTAUTH_URL="http://localhost:3000"
   
   # Resend (Email)
   RESEND_API_KEY="your-resend-api-key"
   RESEND_FROM_EMAIL="onboarding@resend.dev"
   ```

4. **Set up the database**
   ```bash
   # Apply migrations and generate Prisma Client
   npm run db:deploy
   npm run db:generate

   # Seed the database with sample data (wipes it first)
   npm run db:seed
   ```

   `db:seed`, `db:reset`, `db:push` and `db:migrate` refuse to run when
   `DATABASE_URL` is not a local host (`scripts/guard-db.mjs`). Set
   `ALLOW_REMOTE_DB=true` for one command only if you really mean it.

5. **Run the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma Client
- `npm run test` - Run Vitest
- `npm run db:deploy` - Apply pending migrations (`prisma migrate deploy`; the only command for production)
- `npm run db:migrate` - Create a new migration in development (local DB only)
- `npm run db:push` - Push the schema without a migration (local prototyping only)
- `npm run db:seed` - Wipe and seed sample data (local DB only)
- `npm run db:studio` - Open Prisma Studio
- `npm run db:reset` - Drop, re-migrate and seed (local DB only)

## 🗄️ Database Schema

The application uses Prisma with PostgreSQL. Key models include:

- **User** - Base user model with role (STUDENT, INSTRUCTOR, ADMIN)
- **InstructorProfile** - Extended profile for instructors
- **Location** - Surf beach locations across El Salvador
- **InstructorAvailability** - Instructor schedule and availability
- **Booking** - Booking records with status tracking
- **Review** - Student reviews for instructors
- **Message** - In-app messaging system
- **Payment** - Payment records and transactions

## 🌐 Deployment

The application is deployed on Vercel at: **https://surfapp-two.vercel.app/**

### Deploy to Vercel

1. Push your code to GitHub
2. Import the repository in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Environment Variables for Production

Make sure to add these in your Vercel project settings:
- `DATABASE_URL` - Your production PostgreSQL connection string
- `AUTH_SECRET` - Generate a secure random string
- `NEXTAUTH_URL` - Your production URL
- `RESEND_API_KEY` - Your Resend API key
- `RESEND_FROM_EMAIL` - Your verified sender email
- `NEXT_PUBLIC_APP_URL` - Public base URL (used in emails)
- `AI_GATEWAY_API_KEY` - Vercel AI Gateway key for the AI advisor
- `SEED_KEY` / `ALLOW_PROD_SEED` - Leave unset. `/api/admin/seed` wipes the
  database and stays disabled unless both are set.

### Database changes in production

The Vercel build does not run migrations. After merging a PR that adds a
migration, apply it once from a trusted machine (migrations must be
additive or backwards compatible, because the old deployment keeps running
until the new one is live):

```bash
DATABASE_URL="<production url>" npm run db:deploy
```

## 🏖️ Featured Beaches

The platform features El Salvador's top surf destinations:

- **El Tunco** - Intermediate | Beach Break
- **El Sunzal** - Intermediate | Point Break
- **Punta Roca** - Expert | Point Break
- **La Libertad** - All Levels | Beach Break
- **El Zonte** - Intermediate | Beach Break
- **Las Flores** - Intermediate | Point Break
- **Punta Mango** - Expert | Point Break
- **K59** - Intermediate | Beach Break
- **Mizata** - Expert | Point Break

## 👥 User Roles

### Student
- Browse and search instructors
- Book surf lessons
- Leave reviews and ratings
- Message instructors
- Manage bookings

### Instructor
- Create and manage profile
- Set availability schedule
- Accept/decline bookings
- Message students
- View earnings and statistics

### Admin
- Manage locations (CRUD)
- Verify instructor certifications
- View platform analytics
- Manage users

## 📧 Email Notifications

Automated emails are sent for:
- Welcome emails (new users)
- Booking confirmations
- Booking status updates (confirmed, cancelled, completed)
- Instructor verification

## 🔐 Authentication

The app uses NextAuth.js v5 with credentials provider. Passwords are hashed using bcrypt.

Default test accounts after running `npm run db:seed` on a **local** database
(the production admin password is different and is not in this repo):
- **Admin:** admin@surfapp.com / admin123
- **Instructor:** roberto.surf@example.com / password123
- **Student:** carlos.martinez@example.com / password123

## Isolated regression tests

Integration tests require disposable PostgreSQL 16. They reject missing or
non-local `TEST_DATABASE_URL` values and never fall back to `.env`.
The database must be named `surf_test` with user `surf_test`; tests delete its
fixtures between cases. Do not point these commands at an existing database.

```powershell
docker run --detach --rm --name surf-test --publish 127.0.0.1:15432:5432 --env POSTGRES_USER=surf_test --env POSTGRES_PASSWORD=surf_test --env POSTGRES_DB=surf_test postgres:16
$env:DATABASE_URL = 'postgresql://surf_test:surf_test@127.0.0.1:15432/surf_test'
$env:TEST_DATABASE_URL = $env:DATABASE_URL
npm ci
npx prisma migrate deploy
npx tsc --noEmit
npm run lint
npx vitest run
docker stop surf-test
Remove-Item Env:DATABASE_URL, Env:TEST_DATABASE_URL
```

Wait until `docker exec surf-test pg_isready -U surf_test -d surf_test` succeeds
before applying migrations. CI provisions and health-checks this database
automatically. Tests without a database can be run with `npx vitest run --exclude
'**/*.integration.test.ts' --exclude '**/seed.cleanup.test.ts'`. Build verification uses dummy service credentials
as listed in `.github/workflows/ci.yml`.

Prisma 6.19 reads its schema/migration paths and seed command from
`prisma.config.ts`. Its `dotenv/config` import loads local `.env` values without
overriding shell variables. The CLI seed still imports `scripts/guard-db.mjs`
before calling the shared `src/lib/demo-seed.ts` implementation; the API calls
that same implementation only after its unchanged key/production guard.
The historical datasets remain distinct: CLI has 9 locations, 6 instructors,
3 students and 1 admin; API has 5 locations, 4 instructors, 3 students and 1 admin.
`node scripts/inspect-seed.mjs` reports row counts for all ten application tables
without changing data. Neither schema nor migrations were changed for this cleanup.

## 📱 Responsive Design

The application is fully responsive and optimized for:
- Desktop (1920px+)
- Laptop (1024px - 1919px)
- Tablet (768px - 1023px)
- Mobile (320px - 767px)

## 🎨 UI/UX Features

- Ocean-themed gradients (primary → secondary → accent)
- Dynamic beach background images
- Difficulty badges with color coding
- Smooth animations and transitions
- Dark mode support (via next-themes)

## 📝 License

This project is private and proprietary.

## 🤝 Contributing

This is a private project. For any questions or suggestions, please contact the repository owner.

---

**Built with ❤️ for El Salvador's Surf City** 🇸🇻

## Image sources and optimization

Image delivery remains globally `unoptimized` in `next.config.ts`. The source
inventory is:

- Local beach PNGs in `public/images/beaches/`: `el-tunco`, `el-sunzal`,
  `el-zonte`, `punta-roca`, `las-flores`, `punta-mango`, `mizata`, `k59`,
  and `la-bocana`. The home hero/AI/CTA use three of these; the CLI seed
  supplies all nine to the location cards.
- The legacy API seed references `/images/locations/{el-tunco,el-sunzal,
  la-paz,el-zonte,las-flores}.jpg`. These files, and the location-card fallback
  `/images/placeholder-beach.jpg`, are absent from this checkout. The cleanup
  preserves the existing fixture values rather than inventing replacement assets.
- Three decorative home avatars use `https://api.dicebear.com/7.x/avataaars/svg`
  with seeds 11–13. They use `next/image` with explicit dimensions and
  `unoptimized` because the responses are SVG.
- Location cards render database `Location.imageUrl` through `next/image`;
  admin forms/API accept external URLs without a hostname allowlist.
- Profile/avatar images come from user-provided `User.profileImageUrl` (including
  the auth session image) and render through Radix `AvatarImage` across profiles,
  search, bookings, dashboards, chat and reviews. Their URLs are not host-limited;
  demo seeds do not assign profile images.
- The home wave texture is an inline data-URL SVG background, with an inline SVG
  wave separator. Neither uses the image optimizer.

The two remaining home `<img>` elements were converted to `next/image`, retaining
sizes and aspect ratio. No remote optimization allowlist is enabled because it
would reject existing arbitrary location URLs. Expected additional Vercel Image
Optimization transformations from this change: **zero**, regardless of traffic.
Direct image transfers still consume normal hosting/external-provider bandwidth;
there is no measured traffic forecast in this repository. Enabling optimization
later requires an explicit known-host `remotePatterns` allowlist and a review of
traffic and size variants; arbitrary user URLs must remain unoptimized.
