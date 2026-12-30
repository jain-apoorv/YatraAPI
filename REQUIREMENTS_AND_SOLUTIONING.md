# YatraAPI — Full Requirements & Solutioning Document

## 1. Executive Overview
This document defines the product requirements and technical solution for adding **Role-Based Access Control (RBAC)**, **Admin Tour Uploads**, **Guide & Trainee Staffing Workflows**, **Role Tenure Tracking**, and **Internal Post-Tour Reviews** to the **YatraAPI** full-stack application (`backend/` Express + MongoDB, `frontend/` React 19 + Vite + Redux Toolkit).

### Scope Boundary
- **In Scope (Tour Operations in YatraAPI)**: Role-based authentication and routing, admin tour upload/management (via image URLs in Phase 1), guide opt-in and admin-approved opt-out requests, trainee onboarding and tour shadowing, strict role transitions with audited Admin Override, role tenure tracking, and internal post-tour ratings/evaluations.
- **Out of Scope (External HR Systems)**: Background checks, identity verification, employment contracts, payroll, and leave management.

---

## 2. Functional Requirements

### 2.1 Role Hierarchy & Permissions
YatraAPI uses four roles: `user`, `trainee`, `guide`, and `admin`.

| Capability | User (Traveler) | Trainee | Guide | Admin |
| :--- | :--- | :--- | :--- | :--- |
| **Browse & book staffed open tours** | Yes | Yes | View all non-draft | View all |
| **Manage own bookings** | Create, edit passengers, cancel | Create, edit passengers, cancel | N/A | View all |
| **Apply to become a Trainee** | Yes (`bio`, `experience`) | No | No | Reviews & approves/rejects |
| **Upload / edit / delete tours** | No | No | No | Full CRUD |
| **Opt in to open tours** | No | No | Yes (up to `maxGuides`) | Can override |
| **Opt out of committed tours** | No | No | Request only (with reason) | Approves / rejects opt-out |
| **Apply to shadow a tour** | No | Yes (only tours with ≥ 1 guide) | No | Can override |
| **Approve trainee shadow requests** | No | No | Own assigned tours only | Any tour |
| **View booked passenger list** | No | No | Own assigned tours only | Any tour |
| **Mark tour completed** | No | No | Own assigned tours only | Any tour |
| **Submit Traveler → Guide rating** | Yes (completed booked tours) | No | No | Views all internal ratings |
| **Submit Guide → Trainee review** | No | No | Yes (completed assigned tours) | Views all evaluations |
| **Promote Trainee → Guide / Revoke Staff** | No | No | No | Admin only |

### 2.2 Role-Based Tour Visibility Rules
- **Admin**: Sees all tours (`draft`, `open`, `completed`).
- **Guide**: Sees all non-draft tours (`open` and `completed`), highlighting tours with `0` guides so guides know where to opt in.
- **Trainee**: Sees `open` tours that already have at least 1 assigned `guide`, plus any tours they are already assigned to or have requested to shadow.
- **User (Traveler)**: Sees only `open` tours that already have at least 1 assigned `guide`. Users can never browse or book unstaffed tours.

### 2.3 Onboarding, Strict Transitions & Role Lifecycle
Regular travelers (`user`) do **not** appear in the Admin's Staff & Promotions table. Only applicants appear in **Trainee Applications**, and only active staff (`trainee`, `guide`, and legacy `lead-guide`) appear in **Staff & Promotions**.

| From | To | Mechanism |
| :--- | :--- | :--- |
| `user` | `trainee` | Admin approves a submitted trainee application (`PATCH /api/v1/users/:id/review-application`) |
| `trainee` | `guide` | Admin promotion in Staff & Promotions (using tenure + guide evaluations) |
| `trainee` | `user` | Admin revokes trainee status |
| `guide` | `user` | Admin revokes guide status (auto-detaches guide from `open` tours & flags `needsGuideAlert` if `0` guides remain) |
| `lead-guide` *(legacy)* | `guide` | One-time Admin migration |
| *Any (except self-demote)* | *Any* | Explicit **Admin Role Override** by email with mandatory `reason` (`PATCH /api/v1/users/override-role`) |

- **Disallowed standard transition**: Demoting `guide` → `trainee` is disallowed—underperforming or inactive guides are revoked to `user` instead.
- **Tenure & Audit Trail**: Every role change closes the previous active entry in `User.roleHistory` (`endedAt`) and appends a new entry (`role`, `startedAt`, `changedBy`, `reason`), prefixing overrides with `[ADMIN OVERRIDE]`.

### 2.4 Guide Opt-In, Opt-Out & Cascade Safeguard
- **Opt-In**: A `guide` can opt in to any `open` tour with available guide slots (`guides.length < maxGuides`). Opting in clears `needsGuideAlert`.
- **Opt-Out via Request**: Guides cannot silently drop a committed tour. They submit an opt-out request with a mandatory `reason`, which an `admin` must approve or reject.
- **Cascade Safeguard (`needsGuideAlert`)**: If an approved opt-out (or a `guide` → `user` revocation) drops an `open` tour's `guides` count to `0` while bookings or assigned `trainees` exist:
  - `tour.needsGuideAlert` is set to `true`.
  - The tour is automatically hidden from new bookings and new trainee applications.
  - Existing traveler bookings remain visible in `MyBookings` with a *"Guide reassignment in progress"* banner, and assigned trainees see a warning banner until another `guide` opts in.

### 2.5 Internal Post-Tour Reviews (Completed Tours Only)
- **Traveler → Guide (`guide_rating`)**: Only `user`s with a confirmed booking on a `completed` tour can rate its assigned guide(s) (1–5 stars + optional comment). Stored internally for `admin` visibility (and aggregate score display on the `guide`'s dashboard), not shown publicly on tour listings.
- **Guide → Trainee (`trainee_evaluation`)**: Only an assigned `guide` on a `completed` tour can evaluate shadowing `trainee`s (1–5 rating, readiness comment, `recommendedForPromotion` flag). Used by `admin` alongside tenure to decide promotions.

---

## 3. Non-Functional & Security Requirements
- **Locked-Down Signup**: `POST /api/v1/users/signup` always forces `role: 'user'` and ignores any client-supplied role.
- **Server-Side RBAC & Transition Enforcement**: Every protected route validates JWT via `authController.protect`, enforces roles via `authController.restrictTo(...)`, and rejects non-standard role jumps unless an explicit override with a non-empty `reason` is provided.
- **Sensitive Field Protection**: Password hashes are stripped from signup/login responses (`user.password = undefined`).
- **Admin Self-Protection**: Admins cannot demote their own account via `PATCH /api/v1/users/:id/role` or `PATCH /api/v1/users/override-role`.
- **Data Integrity**:
  - Compound unique index on `Review` (`{ type, tour, reviewer, targetUser }`) prevents duplicate ratings/evaluations.
  - Booking creation verifies `tour.status === 'open'` and `tour.guides.length > 0` on the backend to prevent direct API bypasses.
  - Legacy tour documents without `status` default cleanly to `open` behavior.

---

## 4. Solution Architecture

### 4.1 High-Level Stack
- **Frontend (`frontend/`)**: React 19, Vite 6, React Router 7, Redux Toolkit, Bootstrap 5.
- **Backend (`backend/`)**: Node.js, Express 4, Mongoose 8, JWT (`jsonwebtoken`), `bcrypt`.
- **Database**: MongoDB (`users`, `tours`, `bookings`, `reviews` collections).

### 4.2 End-to-End Operational Flows

#### Flow A: Trainee Onboarding → Guide Promotion
1. `user` navigates to `/become-guide` and submits `bio` + `experience` → `POST /api/v1/users/apply-trainee`.
2. `admin` views pending applications in `/admin` (Trainee Applications tab) and approves → `PATCH /api/v1/users/:id/review-application`.
3. Backend updates `user.role = 'trainee'` via `user.changeRole(...)`, recording `roleHistory`.
4. `trainee` shadows staffed tours and receives `trainee_evaluation` reviews from assigned `guide`s after tour completion.
5. `admin` reviews tenure + evaluation summary in `/admin` (Staff & Promotions tab) and promotes to `guide` → `PATCH /api/v1/users/:id/role`.

#### Flow B: Tour Upload → Guide Opt-In → Trainee Shadow → Completion
1. `admin` uploads a tour with image URLs, `startDates`, `maxGuides`, `maxTrainees`, and `status: 'open'` → `POST /api/v1/tours`.
2. Tour is visible to `admin` and `guide`s, but hidden from `user`s and `trainee`s until a guide opts in.
3. `guide` opts in from `/guide` → `POST /api/v1/tours/:id/opt-in`. Tour now appears to `user`s (bookable) and `trainee`s (eligible to shadow).
4. `trainee` applies from `/trainee` → `POST /api/v1/tours/:id/trainee-apply`; assigned `guide` (or `admin`) approves → `PATCH /api/v1/tours/:id/trainee-requests/:requestId`.
5. After the trip, assigned `guide` or `admin` marks the tour `completed` → `PATCH /api/v1/tours/:id/complete`, unlocking `guide_rating` for booked travelers and `trainee_evaluation` for the guide.

---

## 5. Data Model Design

### 5.1 `User` (`backend/models/userModel.js`)
- `role`: `String`, enum `['user', 'trainee', 'guide', 'admin']`, default `'user'`
- `roleHistory`: `[{ role, startedAt, endedAt, changedBy (ref: User), reason }]`
- `guideApplication`: `{ status ('none' | 'pending' | 'approved' | 'rejected'), bio, experience, appliedAt, reviewedBy (ref: User), reviewedAt, reviewNote }`
- **Instance Method**: `changeRole(newRole, changedBy, reason)` closes the active `roleHistory` record and opens a new one.

### 5.2 `Tour` (`backend/models/tourModel.js`)
Retains all existing fields (`name`, `duration`, `maxGroupSize`, `difficulty`, `price`, `summary`, `description`, `imageCover`, `images`, `startDates`, `spotsLeftPerDate`, `startLocation`, `locations`, `guides`) and adds:
- `status`: `String`, enum `['draft', 'open', 'completed']`, default `'open'`
- `maxGuides`: `Number`, default `2`, min `1`
- `maxTrainees`: `Number`, default `2`, min `0`
- `trainees`: `[ObjectId (ref: User)]`
- `traineeRequests`: `[{ trainee (ref: User), status, note, requestedAt, reviewedBy, reviewedAt }]`
- `optOutRequests`: `[{ guide (ref: User), reason, status, requestedAt, reviewedBy, reviewedAt, adminNote }]`
- `needsGuideAlert`: `Boolean`, default `false`
- `createdBy`: `ObjectId (ref: User)`

### 5.3 `Review` (`backend/models/reviewModel.js`)
- `type`: `String`, enum `['guide_rating', 'trainee_evaluation']`, required
- `tour`: `ObjectId (ref: Tour)`, required
- `reviewer`: `ObjectId (ref: User)`, required
- `targetUser`: `ObjectId (ref: User)`, required
- `rating`: `Number`, min `1`, max `5`, required
- `comment`: `String`
- `recommendedForPromotion`: `Boolean`, default `false`
- `createdAt`: `Date`
- **Unique Index**: `{ type: 1, tour: 1, reviewer: 1, targetUser: 1 }`

---

## 6. API Contract

### 6.1 Auth & Users (`/api/v1/users`)

| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| POST | `/signup` | Public | Registers a new account (always `role: 'user'`) |
| POST | `/login` | Public | Authenticates and returns JWT + sanitized `user` |
| GET | `/me` | Authenticated | Returns current user with populated `roleHistory` and `guideApplication` |
| PATCH | `/updateData` | Authenticated | Updates `name`, `email`, `photo` |
| DELETE | `/deleteAccount` | Authenticated | Soft-deactivates current account |
| POST | `/apply-trainee` | `user` | Submits trainee application (`bio`, `experience`) |
| GET | `/applications` | `admin` | Lists trainee applications (optional `?status=pending`) |
| PATCH | `/:id/review-application` | `admin` | Approves (`user` → `trainee`) or rejects a trainee application |
| PATCH | `/:id/role` | `admin` | Applies standard transitions (`trainee→guide`, `trainee→user`, `guide→user`, `lead-guide→guide`); rejects other jumps unless `override: true` + `reason` |
| PATCH | `/override-role` | `admin` | Email-based Admin Role Override (`{ email, role, reason }`) logged in `roleHistory` |
| GET | `/` | `admin` | Lists users with tenure & review stats; `?scope=staff` returns only `trainee`, `guide`, and legacy `lead-guide` |

### 6.2 Tours & Staffing (`/api/v1/tours`)

| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| GET | `/` | Authenticated | Lists tours filtered by role visibility rules |
| GET | `/:id` | Authenticated | Gets single tour (enforces visibility rules) |
| POST | `/` | `admin` | Uploads a new tour (auto-initializes `spotsLeftPerDate`) |
| PATCH | `/:id` | `admin` | Updates tour fields or status (`draft` / `open` / `completed`) |
| DELETE | `/:id` | `admin` | Deletes a tour |
| POST | `/:id/opt-in` | `guide` | Opts in as guide (checks `maxGuides`, clears `needsGuideAlert`) |
| POST | `/:id/opt-out-request` | `guide` | Submits opt-out request with mandatory `reason` |
| PATCH | `/:id/opt-out-requests/:requestId` | `admin` | Approves or rejects opt-out; sets `needsGuideAlert` if sole guide leaves |
| POST | `/:id/trainee-apply` | `trainee` | Applies to shadow a staffed `open` tour |
| PATCH | `/:id/trainee-requests/:requestId` | `guide` (assigned), `admin` | Approves or rejects trainee shadow request |
| PATCH | `/:id/complete` | `guide` (assigned), `admin` | Marks tour `completed` |
| GET | `/:id/passengers` | `guide` (assigned), `admin` | Lists bookings and passenger manifest for the tour |
| POST | `/:tourId/createBooking` | Authenticated | Books an `open`, staffed tour |

### 6.3 Internal Reviews (`/api/v1/reviews`)

| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| POST | `/guide` | `user` | Submits internal `guide_rating` for a completed booked tour |
| POST | `/trainee` | `guide` | Submits internal `trainee_evaluation` for a completed assigned tour |
| GET | `/my-submitted` | Authenticated | Lists reviews submitted by the current user |
| GET | `/my-summary` | `guide` | Returns aggregate internal rating (`avgRating`, `count`) for the guide |
| GET | `/` | `admin` | Lists all internal reviews (filterable by `type`, `targetUser`, `tour`) |

---

## 7. Frontend Solution Design
- **Role Guards & Helpers**:
  - `src/store/apiRequest.js`: Shared `apiURL`, `authHeaders()`, `formatTenure()`, and `getHomeRouteForRole()`.
  - `src/store/slices/authSlice.js`: Added `refreshMe` thunk (`GET /api/v1/users/me`) to sync role and application status changes.
  - `src/components/RoleRoute.jsx`: Enforces `allowedRoles` per route and redirects unauthorized users to their role's home route (`/admin`, `/guide`, `/trainee`, `/tours`).
- **Navigation & Auth**:
  - `src/components/LoginForm.jsx`: Redirects post-login using `getHomeRouteForRole(user.role)`.
  - `src/components/Navbar.jsx`: Displays role badge (`admin`, `guide`, `trainee`, `user`) and role-specific links.
- **Role Dashboards & Pages**:
  - `src/components/AdminDashboard.jsx` (`/admin`): 5 tabs — Tours & Upload, Trainee Applications, Opt-Out Requests, **Staff & Promotions** (`?scope=staff`, All/Trainees/Guides filter, strict Promote/Revoke/Migrate buttons, and collapsible email-based **Admin Role Override** panel), and Internal Reviews.
  - `src/components/GuideDashboard.jsx` (`/guide`): Tenure & internal rating header + 3 tabs — Open Tours (Opt In), My Assigned Tours (passenger manifest, trainee request approvals, opt-out request form, mark completed), and Evaluate Trainees.
  - `src/components/TraineeDashboard.jsx` (`/trainee`): Tenure header, My Assigned Shadow Tours (with `needsGuideAlert` banner), and Available Staffed Tours to Shadow.
  - `src/components/BecomeGuide.jsx` (`/become-guide`): Trainee application form and live review status for `user`s.
  - `src/components/MyBookings.jsx`: Displays *"Guide reassignment in progress"* when `needsGuideAlert` is set and an inline internal guide rating form on `completed` tours.

---

## 8. Setup & Verification Notes
- **Bootstrap First Admin**: Since public signup is locked to `user`, create an account via `/signup` and promote it directly in MongoDB (`db.users.updateOne({ email: "..." }, { $set: { role: "admin" } })`).
- **Legacy Role Migration**: Existing `lead-guide` records appear in **Staff & Promotions** with a one-click **Migrate to Guide** button (or can be bulk-migrated in MongoDB).
- **Verification**:
  - Backend: Verified Express app, routers, and Mongoose schemas (`User`, `Tour`, `Review`) load cleanly in Node.
  - Frontend: Verified 0 ESLint errors/warnings across all new and updated files and a clean Vite production bundle build.

---

## 9. Phase 2 Roadmap
1. **Actual Tour Image Uploads**: Integrate `multer` + Cloudinary/S3 upload endpoints returning hosted URLs directly into the existing `imageCover` and `images[]` string fields—zero schema breaking changes.
2. **Per-Departure Staffing (`TourRun`)**: Split multi-date tours (`startDates[]`) into individual departure runs so guide/trainee opt-ins, schedule conflict checks, completion status, and reviews attach to a specific date rather than the whole tour.
3. **Tour Lifecycle & Checkpoints**: Expand tour status to `draft` → `open` → `ongoing` → `completed`, allowing assigned guides to check off itinerary milestones mapped to `locations[].day` during an active trip.
