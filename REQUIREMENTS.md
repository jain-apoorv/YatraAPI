# YatraAPI — Role-Based Access, Tour Upload & Guide/Trainee Requirements

## 1. Roles & Permissions
YatraAPI supports four roles: `user`, `trainee`, `guide`, and `admin`.

| Role | Tour Visibility | Core Actions | Approvals & Reviews |
| :--- | :--- | :--- | :--- |
| **User** | Open tours with ≥ 1 assigned `guide` | Browse/book tours, manage own bookings, apply to become a `trainee` | Submit internal rating for `guide`s after completing a booked tour |
| **Trainee** | Open tours with ≥ 1 assigned `guide` (plus own assigned tours) | Apply to shadow staffed tours; view assigned tour details | Evaluated internally by the tour's `guide`; promoted to `guide` (or revoked to `user`) by `admin` only |
| **Guide** | All non-draft tours (`open` and `completed`) | Opt in to open tours; submit opt-out request (Admin-approved); view passenger list; mark assigned tour completed | Approve/reject `trainee` applications on their own tours; submit internal readiness reviews for `trainee`s |
| **Admin** | All tours (`draft`, `open`, `completed`) | Full tour CRUD (image URLs in Phase 1); view staff roster, bookings, and internal reviews | Approve `user` → `trainee` applications, promote `trainee` → `guide`, revoke `trainee`/`guide` → `user`, apply audited email-based role overrides, approve/reject guide opt-out requests |

## 2. Authentication, Authorization & Role Lifecycle
- **Single Login Endpoint**: `POST /api/v1/users/login` returns `user.role`; the frontend routes each role to its default dashboard (`/tours`, `/trainee`, `/guide`, `/admin`).
- **Locked-Down Signup**: `POST /api/v1/users/signup` always assigns `role: 'user'` and ignores any client-supplied role.
- **Route Guards**: All tour mutations, role actions, and dashboards are guarded on both backend (`protect` + `restrictTo`) and frontend (`RoleRoute`).
- **Role Lifecycle & Tenure**: `User.roleHistory` stores `{ role, startedAt, endedAt, changedBy, reason }` entries so active/total tenure as `trainee` or `guide` is tracked alongside an audit trail.

## 3. Onboarding, Strict Transitions & Admin Override
- **Staff & Promotions View**: The Admin Dashboard only lists active staff (`trainee`, `guide`, and legacy `lead-guide`) in **Staff & Promotions**—regular travelers who never applied do not clutter the roster.
- **Allowed Standard Transitions**:
  - `user` → `trainee`: Only via Admin approving a submitted trainee application (`PATCH /api/v1/users/:id/review-application`).
  - `trainee` → `guide`: Admin promotion (informed by tenure and internal `guide` evaluations).
  - `trainee` → `user`: Admin revokes trainee status.
  - `guide` → `user`: Admin revokes guide status (automatically detaches the guide from `open` tours and sets `needsGuideAlert` if a tour drops to `0` guides with active bookings/trainees). *Demoting `guide` → `trainee` is disallowed.*
  - `lead-guide` *(legacy)* → `guide`: One-time Admin migration.
- **Admin Role Override**: Intentional escape hatch via email lookup (`PATCH /api/v1/users/override-role`) requiring a mandatory `reason` (logged as `[ADMIN OVERRIDE] <reason>` in `roleHistory`), e.g., for direct-hiring an experienced external guide.

## 4. Tour Upload & Visibility Rules
- **Admin CRUD**: Admins upload/edit/delete tours using string URLs for `imageCover` and `images[]` (Phase 1).
- **Staffed-Tour Gate**: `user`s and `trainee`s only see `open` tours with at least one assigned `guide`. Bookings require `status === 'open'` and `guides.length >= 1`.
- **Guide Opt-Out Safeguard**: Guides cannot silently drop a committed tour; they submit an opt-out request with a reason for `admin` approval. If the sole guide leaves while bookings or trainees exist, `needsGuideAlert` is set so existing bookings display *"Guide reassignment in progress"* and new bookings/trainee applications pause until another guide opts in.

## 5. Internal Reviews (Completed Tours Only)
- **Traveler → Guide (`guide_rating`)**: Only users with a booking on a `completed` tour can rate its assigned guide(s) (1–5 + comment). Visible internally to `admin` (with aggregate score shown to the `guide`).
- **Guide → Trainee (`trainee_evaluation`)**: Only an assigned `guide` on a `completed` tour can evaluate shadowing `trainee`s (1–5, comment, `recommendedForPromotion`). Visible internally to `admin`.

## 6. Out of Scope & Phase 2
- **Out of Scope (External HR)**: Background checks, ID verification, contracts, payroll, and leave management.
- **Phase 2 (Planned)**:
  - Actual image file uploads (`multer` + Cloudinary/S3) populating the existing `imageCover` and `images` URL fields.
  - Live tour lifecycle & itinerary checkpoints (`upcoming` → `ongoing` → `completed`, with guides checking off `locations[].day` milestones).
