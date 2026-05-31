# FoodSaver System Documentation and Submission Evidence

**Project:** FoodSaver - Surplus Food Rescue Website  
**Technology:** React (Vite), PHP REST-style API, MySQL/MariaDB  
**Document date:** 25 May 2026  
**Submission status:** Frontend build and responsive UI evidence verified locally. Full-stack acceptance testing and GitHub URL evidence must be completed on a computer with Apache/PHP/MySQL and Git access before submission.

## 1. Project Overview

FoodSaver is a web system designed to reduce restaurant food waste by connecting customers with discounted or donated surplus food. Customers can browse available food, choose pickup slots, reserve items, complete a simulated payment and provide feedback. Restaurant users can create listings, manage order progress and maintain hygiene standard operating procedure (SOP) records. An administrator can review system and hygiene compliance information.

### Main Roles and Functions

| Role | Main functions |
| --- | --- |
| Customer | Register/login, search listings, favourite food, reserve a pickup slot, use demo checkout, view order status, submit reviews and hygiene concerns |
| Restaurant | Register/login, add/edit listings, set availability, review reservations, update order progress, maintain SOP checks and certificates |
| Administrator | Monitor system records, hygiene status and concerns |

### Included Source Code

| Area | Location | Purpose |
| --- | --- | --- |
| Frontend | `frontend/src/` | React interface, role portals, checkout and UI styling |
| Backend | `backend/api/` | PHP API endpoints for authentication, listings, reservations, payments, reviews and SOP functions |
| Database | `database/foodsaver.sql` | Tables and seeded demonstration data |
| Setup notes | `README.txt` | Concise run instructions and version-control commands |

## 2. Installation Manual

### 2.1 Hardware and Software Requirements

Use a Windows computer with:

1. WAMPServer or XAMPP providing Apache, PHP 8 or later, and MySQL/MariaDB.
2. Node.js 18 or later and npm.
3. A current browser such as Chrome or Edge.
4. Git and a GitHub account for compulsory version-control evidence.

### 2.2 Install the Application

1. Extract the submitted ZIP archive.
2. Copy `FoodSaver1` into the Apache web root.

| Local stack | Destination folder |
| --- | --- |
| WAMPServer | `C:/wamp64/www/FoodSaver1` |
| XAMPP | `C:/xampp/htdocs/FoodSaver1` |

3. Start Apache and MySQL in WAMPServer/XAMPP.
4. Open `http://localhost/phpmyadmin`.
5. Import `FoodSaver1/database/foodsaver.sql`. The script creates `foodsaver_db`, tables and sample records.
6. Open `backend/config/db.php` and confirm its connection settings match the installed MySQL server. The supplied defaults are database `foodsaver_db`, user `root`, blank password and host `localhost`.
7. Open a terminal in `FoodSaver1/frontend`.
8. Run `npm install`.
9. Copy `frontend/.env.example` to `frontend/.env.local`.
10. Use the default API value when Apache is on its standard port and the folder name is `FoodSaver1`:

```env
VITE_API_URL=http://localhost/FoodSaver1/backend/api
```

11. If Apache runs on another port or folder name, change the setting, for example:

```env
VITE_API_URL=http://localhost:8080/FoodSaver1/backend/api
```

12. Start the frontend:

```bash
npm run dev
```

13. Open the address shown by Vite, normally `http://localhost:5173`.

### 2.3 Installation Acceptance Check

Complete these checks on the installation computer before submission:

| Check | Expected result | Evidence to retain |
| --- | --- | --- |
| Open home page | Branded FoodSaver page displays without layout errors | Screenshot |
| Open Browse | Seeded listings appear from the database | Screenshot |
| Create or log in to customer account | Customer portal is visible | Screenshot or test result |
| Log in to restaurant account | Restaurant portal and listing/SOP functions display | Screenshot or test result |
| Run `npm run build` | Vite finishes with no errors | Terminal screenshot |

### 2.4 Troubleshooting

| Problem | Likely cause | Resolution |
| --- | --- | --- |
| Home opens but Browse is empty | API URL, Apache, MySQL or imported database is incorrect | Check `.env.local`, restart Vite, start Apache/MySQL and re-import SQL |
| API request fails on another port | API URL still uses default Apache port | Set `VITE_API_URL` to the correct backend URL |
| Database connection failed | MySQL credentials differ from supplied defaults | Edit `backend/config/db.php` to match local credentials |
| `npm` command unavailable | Node.js not installed or terminal not restarted | Install current Node.js LTS and reopen terminal |

## 3. User Manual

### 3.1 Common Navigation

The top navigation provides `Browse`, `Contact` and `Login`. Authenticated users see the portal that matches their role. The homepage contains a food search field, quick actions and sustainability impact cards.

### 3.2 Customer Instructions

1. Select `Create Account`, choose `Customer`, enter details and register.
2. Select `Login`, enter customer credentials and continue to the customer portal.
3. Select `Browse` to find surplus food.
4. Use search and category filters to narrow results.
5. Choose a pickup time and quantity, optionally save the item as a favourite, then select `Reserve`.
6. Record the generated pickup code.
7. In the customer portal, locate the reservation and select `Pay` for a paid listing.
8. Complete the simulated checkout. The application indicates that no real card is charged.
9. Monitor the order status until it is ready for pickup.
10. After collection, submit a rating/review if required. A hygiene concern can be sent from a listing when logged in.

### 3.3 Restaurant Instructions

1. Register with role `Restaurant` and enter restaurant information, then log in.
2. In the restaurant portal, create a food listing with title, category, quantity, pricing, pickup times and expiry date.
3. Supply the required hygiene/SOP checks for the listed item, and optionally attach an approved image/certificate.
4. Use the availability setting to show whether reservations can be accepted.
5. Review incoming reservations and move each order through the appropriate status stages.
6. Review customer feedback and hygiene reports, and maintain SOP information when a listing changes.

### 3.4 Administrator Instructions

1. Log in using an authorised administrator account.
2. Use the Admin portal to view platform and hygiene information.
3. Review hygiene concerns and compliance records.
4. Use the displayed records to follow up with restaurants where a concern is flagged.

### 3.5 Safe Demonstration Notes

The checkout interface is a demonstration flow only and states that no real card is charged. Do not enter real card information in assessment demonstrations. Food safety declarations are supplied by restaurants and must be reviewed as part of realistic operational use.

## 4. Screenshots

### Figure 1. Homepage - desktop layout

This verified live frontend screenshot demonstrates navigation, core purpose, search entry point, role summaries and sustainability panel layout.

![FoodSaver homepage on desktop](screenshots/01-home-desktop.png)

### Figure 2. Homepage - responsive mobile layout

This verified live frontend screenshot demonstrates that primary actions and summary cards reflow on a narrow mobile-style screen.

![FoodSaver homepage on mobile](screenshots/02-home-mobile.png)

### Screenshot Evidence Still Required After Full-Stack Installation

Before final submission, add screenshots of:

1. Browse results showing seeded MySQL listings.
2. Customer portal containing a reservation and pickup code.
3. Restaurant portal showing a listing and linked SOP controls.
4. Admin portal showing compliance monitoring.
5. GitHub repository page and commit history.

The current screenshots were captured from the compiled/running frontend in this workspace. PHP/MySQL was not available in this environment, so database-backed screens were not falsely represented.

## 5. Testing Table

### 5.1 Completed Verification in This Workspace

| Test ID | Area | Test procedure | Expected result | Actual result | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T01 | Portability | Inspect frontend API configuration and replace machine-only backend URL with configurable `VITE_API_URL` | Another computer can configure its Apache API URL without source edits | `.env.example` added and client reads `VITE_API_URL` with standard localhost default | Pass | `frontend/src/api/client.js`, `frontend/.env.example` |
| T02 | Build | Run `npm.cmd run build` in `frontend` | React frontend compiles without errors | Vite v8.0.14 built successfully; 1,738 modules transformed | Pass | Build run on 25 May 2026 |
| T03 | Desktop UI | Run the Vite frontend and load home page at desktop viewport | Homepage displays primary content clearly | Clean desktop screenshot captured and inspected | Pass | Figure 1 |
| T04 | Responsive UI | Load home page at narrow/mobile viewport | Layout reflows without clipped main controls | Mobile screenshot captured and inspected | Pass | Figure 2 |
| T05 | Service availability | Check ability to run PHP/MySQL-backed workflow tests in this workspace | Backend runtime and database services available | PHP/MySQL executables were not detected here | Blocked | Must run T06-T15 on installation computer |
| T06 | Version control | Check Git availability in this workspace | Git can initialise/push repository | `git` command was not detected here | Blocked | Complete GitHub steps before submission |

### 5.2 Full-Stack Acceptance Tests To Execute Before Submission

| Test ID | Role/area | Procedure | Expected result | Result/date/evidence |
| --- | --- | --- | --- | --- |
| T07 | Installation | Install on a separate computer using Section 2 and import SQL | Site opens and Browse returns seeded listings | To be completed |
| T08 | Registration/login | Register a new customer and log in | Customer portal loads for the new account | To be completed |
| T09 | Search/filter | Search for a food or category in Browse | Matching visible listings are displayed | To be completed |
| T10 | Reservation | As customer, select listing, quantity and pickup slot | Reservation is saved and pickup code shown | To be completed |
| T11 | Demo payment | Open checkout and use demonstration inputs only | Payment confirmation/receipt displays and order changes state | To be completed |
| T12 | Restaurant listing | As restaurant, create a surplus listing with required SOP checks | Listing and associated SOP are stored/displayed | To be completed |
| T13 | Order workflow | As restaurant, update reservation progress | Customer sees changed order status/notification | To be completed |
| T14 | Review/report | As customer, submit review and hygiene concern | Feedback and concern become available for review | To be completed |
| T15 | Admin | Log in as admin and inspect compliance monitoring | Admin can view relevant safety records | To be completed |
| T16 | GitHub | Commit changes and push repository; open commit history page | Public/accessible repository shows meaningful commits | To be completed; paste URL and screenshot |

## 6. Weekly Implementation Plan

This plan can be adjusted to match the actual teaching period. Retain commit IDs, screenshots and test sheets as evidence for each completed week.

| Week | Focus | Planned deliverables | Evidence for marking | Status at documentation date |
| --- | --- | --- | --- | --- |
| 1 | Problem definition and requirements | Purpose, roles, functional and safety requirements | Requirements notes and first Git commit | Record existing evidence |
| 2 | Data and architecture | Database schema, API structure and React navigation plan | ERD/schema SQL and architecture notes | SQL/code present |
| 3 | Authentication and base interface | Register/login and role navigation | Commit and UI screenshots | Code present; retest required |
| 4 | Marketplace and reservations | Listings, filters, pickup slots and reservation codes | Functional test evidence | Code present; retest required |
| 5 | Restaurant and hygiene workflow | Listing maintenance and SOP/compliance controls | SOP test cases and screenshots | Code present; retest required |
| 6 | Payment, reviews and admin | Demo checkout, review/report flows and admin monitoring | End-to-end test records | Code present; retest required |
| 7 | Quality and portability | Responsive review, configurable API path, second-computer installation | Build output, screenshots and installation test | Part completed: build/screens verified |
| 8 | Submission and version control | User manual, testing table, final ZIP, GitHub history and Word report | DOCX, ZIP, repository URL and commit screenshot | Documentation prepared; GitHub evidence pending |

## 7. GitHub and Version-Control Evidence

GitHub/version control is compulsory and cannot be replaced by including only a ZIP archive. Git was not installed or accessible in this workspace on 25 May 2026, so repository evidence must be completed on a Git-enabled computer before the final hand-in.

### 7.1 Suggested Commit Workflow

From the directory containing `FoodSaver1`, run:

```bash
git init
git add .gitignore FoodSaver1
git commit -m "Create FoodSaver application submission baseline"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/FoodSaver.git
git push -u origin main
```

After completing acceptance tests and inserting final screenshots:

```bash
git add FoodSaver1
git commit -m "Add manuals, testing evidence and final screenshots"
git push
```

### 7.2 Evidence To Paste Into the Final Document

| Required evidence | Student completion field |
| --- | --- |
| GitHub repository URL | `https://github.com/________________________________/FoodSaver` |
| Main branch name | `main` |
| Initial code commit ID | `________________________________` |
| Documentation/testing commit ID | `________________________________` |
| Repository/commit-history screenshot inserted | `Yes / No` |

Never commit `frontend/node_modules`, environment credential files, uploaded private files or database passwords. A project `.gitignore` has been supplied for these items.

## 8. Submission Checklist

| Item | Included/prepared now | Final action required before uploading |
| --- | --- | --- |
| Full application source code | Yes | Retain all folders in ZIP |
| Database SQL script | Yes | Confirm import on second computer |
| Portable frontend API configuration | Yes | Set correct `.env.local` only on test computer |
| Installation manual | Yes | Add any institution-specific cover details |
| User manual | Yes | Check instructions during full-stack testing |
| Screenshots | Desktop/mobile UI included | Add database-backed and GitHub evidence screenshots |
| Testing table | Yes, with honest current status | Fill results for T07-T16 |
| Weekly implementation plan | Yes | Adjust week dates/evidence to actual project record |
| GitHub/version control | Instructions supplied | Push repository and insert URL/commit screenshot |
| Word documentation | Prepared from this content | Submit final reviewed DOCX |
| Full ZIP package | Prepared in workspace | Replace/update after final test evidence is inserted |

## 9. Verification Statement

On 25 May 2026, the frontend configuration was made portable through an environment-configurable backend URL, the React frontend successfully completed a production Vite build, and desktop/mobile homepage screenshots were captured from a running local frontend and visually checked. Live PHP/MySQL workflows and GitHub history were not available in this workspace and are explicitly listed as required pre-submission validation rather than recorded as completed.
