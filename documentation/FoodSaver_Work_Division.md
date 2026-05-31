# FoodSaver - Team Work Division Document

**Project:** FoodSaver - Surplus Food Rescue Website  
**Team Members:** Karan, Arya, Usman  
**Roles & Area Breakdown:** Full-Stack development divided by Frontend development, Database/Backend setup, and Integration/QA testing.

---

## 1. Summary of Roles

| Member | Primary Focus | Main Responsibilities |
| :--- | :--- | :--- |
| **Karan** | Frontend Lead & UX Designer | Frontend architecture (Vite/React), responsive UI (Vanilla CSS), user navigation, customer marketplace dashboard, and state management. |
| **Arya** | Backend Lead & Database Administrator | Database schema design (MySQL), PDO connection implementation, secure authentication system (PHP Sessions), and listings API endpoints. |
| **Usman** | Feature Integrator & QA Lead | Simulated payment & checkout panel, listing-level hygiene SOP records, admin portal logic, review/reporting system, and technical documentation. |

---

## 2. Detailed Contribution Breakdown

### 🧑‍💻 Karan (Frontend Lead & UX Designer)
*   **Frontend Shell and Routing:**
    *   Created the core React application structure in `frontend/src/main.jsx`.
    *   Implemented state-based client-side page routing (`home`, `browse`, `login`, `register`, `customer`, `restaurant`, `sop`, `admin`, `contact`).
*   **Design System & Responsive Layout:**
    *   Designed the color scheme, responsive typography, and glassmorphic micro-animations in `frontend/src/style.css`.
    *   Optimized UI for mobile (responsive hamburger-style feel and card reflows) and desktop viewports.
*   **Marketplace Interface & Interaction:**
    *   Developed the search query mechanism (by name, cuisine, category, and suburb) and the marketplace categories filter row.
    *   Designed the frontend components for the marketplace listings, customer favourites toggling, and review display lists.
*   **Project Environment Portability:**
    *   Configured Vite proxy options and standard local client configs via `.env.local` to enable porting the frontend across systems.

### 🧑‍💻 Arya (Backend Lead & Database Administrator)
*   **Database Architecture & Scripting:**
    *   Designed the MySQL table layouts (12 tables including `users`, `restaurants`, `food_listings`, `reservations`, and `hygiene_sops`) and relational integrity constraints in `database/foodsaver.sql`.
    *   Created seeded mock data for users, restaurants, active food listings, and hygiene profiles.
*   **Secure API Authentication:**
    *   Wrote `backend/api/auth.php` mapping login, registration, and logout states.
    *   Implemented password security using `password_hash()` and `password_verify()`.
    *   Managed secure PHP session variables for client authorization checks.
*   **Database Utility Services:**
    *   Developed `backend/config/db.php` containing secure PDO configuration handles.
    *   Coded `backend/api/helpers.php` containing helper routines for dynamic database schema integrity checks (`ensure_advanced_schema`), CORS headers, and fields validation.
*   **Listings REST Services:**
    *   Wrote the API to retrieve active listings based on query parameters, and handle photo upload URL mappings (`backend/api/listings.php`).

### 🧑‍💻 Usman (Feature Integrator & QA Lead)
*   **Transactions & Simulated Checkout:**
    *   Engineered the checkout drawer frontend interface and backend receipt processing (`backend/api/payment.php`).
    *   Implemented simulated card validation policies (e.g. testing decline flags on mock card patterns).
*   **Hygiene SOP & Compliance Monitoring:**
    *   Coded the restaurant SOP checklist submission panel and backend status validation algorithms in `backend/api/sop.php`.
    *   Programmed the Admin portal dashboard data endpoints (`backend/api/admin.php`) for monitoring compliance records and flagged hygiene reports.
*   **Reviews & Support Modules:**
    *   Created the feedback submittals API (`backend/api/reviews.php`) and support inquiry contact routes (`backend/api/contact.php`).
*   **Documentation & Verification:**
    *   Compiled the system user manual, installation guide, troubleshooting matrices, and testing verification logs in `documentation/FoodSaver_Submission_Documentation.md`.
    *   Executed QA verification checklists for responsive viewports and API connectivity.

---

## 3. Weekly Task Timeline & Contributions

### Weeks 1 - 2: Planning, Schema and Baseline
*   **Arya:** Drafted the MySQL database schema and wrote the database creation scripts.
*   **Karan:** Initialized the Vite project, set up directories, and created the responsive navbar and page routing shell.
*   **Usman:** Documented system requirements, roles, and safety guidelines.

### Weeks 3 - 4: Authentication and Marketplace
*   **Arya:** Coded the registration and login APIs with secure password hashing.
*   **Karan:** Built the registration/login views and linked search/category filters to the marketplace browse page.
*   **Usman:** Created initial support ticket and contact form models.

### Weeks 5 - 6: Portals, Checkout, and SOPs
*   **Usman:** Coded the simulated credit card payment panel and checkout verification workflow. Developed the hygiene checklist SOP submittals.
*   **Karan:** Designed and refined the customer portal, restaurant dashboard list, and reviews interface.
*   **Arya:** Implemented backend reservations, slots creation, and listings updates.

### Weeks 7 - 8: Integration, Compliance, and Testing
*   **Usman:** Programmed the admin dashboard tracking reports and finalized the documentation.
*   **Karan:** Conducted frontend compilation builds (`npm run build`) and viewport responsiveness checks.
*   **Arya:** Fixed DB integration ports configuration and double-checked prepared statement safety constraints.
