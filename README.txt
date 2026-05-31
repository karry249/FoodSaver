FoodSaver Full Website
======================

FoodSaver is a full working React + PHP + MySQL website for reducing restaurant food waste.
It has two main portals:

1. Customer Portal
   - Register/login as a customer
   - Browse discounted surplus food
   - Search and filter listings
   - Reserve food with quantity
   - Receive pickup code
   - Complete demo payment
   - Track payment and pickup status
   - Post star ratings and written feedback

2. Restaurant Portal
   - Register/login as a restaurant
   - Add surplus food listings
   - Complete a linked hygiene SOP for every listing
   - Upload an optional hygiene certificate image
   - Manage listing status
   - View incoming reservations
   - Update pickup status
   - Submit hygiene SOP checklist
   - View recent SOP records
   - View average rating and customer comments
   - Manage listing-level SOP history and hygiene warnings

Extra features:
- Admin dashboard
- Contact support form
- Customer review and feedback system
- Listing-level hygiene SOP system
- Customer hygiene concern reporting
- Admin hygiene compliance monitoring
- Role-based access
- Password hashing
- PDO prepared SQL statements
- Responsive style.css
- Vite React frontend
- PHP REST-style backend

How To Run On Another Computer (WAMP or XAMPP)
-----------------------------------------------
Prerequisites:
- Windows with WAMPServer or XAMPP (Apache, PHP 8+ and MySQL/MariaDB)
- Node.js 18 or later with npm
- A current web browser

1. Copy the FoodSaver1 folder into the Apache document root:
   WAMP:  C:/wamp64/www/FoodSaver1
   XAMPP: C:/xampp/htdocs/FoodSaver1
2. Start Apache and MySQL.
3. Open phpMyAdmin:
   http://localhost/phpmyadmin
4. Import the database script:
   FoodSaver1/database/foodsaver.sql
   This creates foodsaver_db and supplies demonstration listings.
5. Check backend/config/db.php. The supplied configuration assumes:
   host localhost, database foodsaver_db, username root, blank password.
   Change it only if the local MySQL login is different.
6. Open a terminal in FoodSaver1/frontend and run:
   npm install
7. Copy .env.example to .env.local. If Apache uses a non-default port or
   the project folder was renamed, edit VITE_API_URL, for example:
   VITE_API_URL=http://localhost:8080/FoodSaver1/backend/api
8. Run:
   npm run dev
9. Open the Vite address shown in the terminal, normally:
   http://localhost:5173
10. Confirm that Browse displays seeded food listings. If the home page opens
    but listings do not load, check the API URL, Apache, MySQL and database
    import before testing workflows.

Backend API Path
----------------
The frontend API path is in:
frontend/src/api/client.js

Default:
http://localhost/FoodSaver1/backend/api

To configure another Apache URL, copy frontend/.env.example to
frontend/.env.local and edit the value:
VITE_API_URL=http://localhost:8080/YourFolderName/backend/api

Restart npm run dev after changing an environment value.

Database Config
---------------
The database connection is in:
backend/config/db.php

Default WAMP/XAMPP settings:
- database: foodsaver_db
- username: root
- password: empty

Project Structure
-----------------
FoodSaver1/
  backend/
    api/
      admin.php
      auth.php
      contact.php
      helpers.php
      listings.php
      payment.php
      reservations.php
      reviews.php
      sop.php
    config/
      db.php
  database/
    foodsaver.sql
  frontend/
    src/
      api/client.js
      main.jsx
      style.css
    index.html
    package.json

Assignment Summary
------------------
This system lets restaurants safely sell discounted surplus food instead of wasting it.
Customers reserve food, pay through a demo payment flow, and collect orders using a pickup code.
Restaurants control their listings, reservation workflow and hygiene SOP records.
The backend uses PHP sessions, role checks, prepared statements and password hashing.

Production Build Check
----------------------
From FoodSaver1/frontend run:
  npm run build

The generated dist folder confirms the frontend compiles for deployment. PHP
and MySQL still need to be provided by the target web server.

Version Control / GitHub Submission
-----------------------------------
Version control is part of the assessment evidence. On a computer with Git:
1. Open a terminal in the folder that contains FoodSaver1.
2. Run:
   git init
   git add FoodSaver1
   git commit -m "Initial FoodSaver submission"
3. Create a GitHub repository and connect it:
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/FoodSaver.git
   git push -u origin main
4. Make additional commits for documentation/testing changes when applicable.
5. In the submitted Word document, insert the GitHub repository URL and a
   screenshot of the repository/commit history before final submission.
