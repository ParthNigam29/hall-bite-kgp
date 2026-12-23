# HallBite - Smart Mess Experience and Food Management Platform

A web platform for SNVH Hall, IIT Kharagpur, built for the KodeinKGP Tech Team JET task. Students can check the mess menu, search for dishes, rate food, vote in polls and send anonymous feedback. Mess admins manage the menu, feedback and polls from a separate dashboard.

**Live site:** https://hall-bite-kgp-nn56.netlify.app
**Repository:** https://github.com/ParthNigam29/hall-bite-kgp

## Features

### Student portal
- **Home:** today's special, top-rated dishes and ongoing polls.
- **Mess Menu:** day-wise weekly menu split into Breakfast, Lunch, Snacks and Dinner, with veg/non-veg/dessert marks and special-dish badges.
- **Smart search:** search any dish across the whole week and see its day and meal slot, with filters for meal and food type.
- **Food-O-Meter:** clickable 1-5 star ratings, average rating per dish, a top-rated highlight and most/least popular indicators.
- **Community and Feedback:** polls with progress bars (one vote per user) and an anonymous feedback board with Pending, Reviewed and Resolved labels.
- **Dark mode**, saved in the browser.
- Fully responsive layout with a sticky navigation bar.

### Admin dashboard
- Live statistics: dishes, average rating, feedback counts by status, poll participation and the most popular dish.
- Menu management: add, edit and delete dishes, with image, description, meal, day and Special flag.
- Feedback management: view categories and messages, update status, and see trends by category.
- Poll management: create polls and add or rename options.
- Restricted to admin accounts.

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | HTML, CSS and plain JavaScript (ES modules), no framework |
| Backend | Supabase (PostgreSQL, Auth, Row Level Security) |
| Hosting | Netlify, deployed from the `main` branch |

## Data storage

| Feature | Where it lives |
|---|---|
| Menu (dishes) | Supabase `dishes` table |
| Login, registration, roles | Supabase Auth plus `profiles` table |
| Admin menu add, edit, delete | Supabase, admin-only |
| Ratings | `localStorage` (moving to Supabase) |
| Polls and votes | `localStorage` (moving to Supabase) |
| Feedback | `localStorage` (moving to Supabase) |
| Dark mode preference | `localStorage` |

## Security
- Passwords are handled by Supabase Auth and are never stored by this app.
- User roles (`student` or `admin`) are stored in the database and cannot be changed from the browser.
- **Row Level Security** is enabled on every table. Anyone can read the menu, but only admins can add, edit or delete dishes, and this is enforced by the database, not just the page.
- The Supabase *publishable* key in `js/app.js` is designed to be public. The secret key is never used in this project.

## Run locally
1. Clone the repository.
2. Open the folder in VS Code and start it with the **Live Server** extension, which serves it at `http://127.0.0.1:5500`. Opening the HTML files directly from disk will not work, because the script is an ES module.
3. To use your own Supabase project, create one and run the SQL files in the `SQL` folder (`schema.sql`) in the Supabase SQL Editor. Then put your project URL and publishable key at the top of `js/app.js`.

## Admin access
Anyone can register as a student on the Login page. Admins are promoted manually in the Supabase SQL Editor:

```sql
update profiles set role = 'admin' where email = 'admin-email@example.com';
```

## Project structure
```
hallbite/
├── index.html           Home
├── menu.html            Mess Menu
├── food-o-meter.html    Ratings
├── community.html       Polls and feedback
├── login.html           Login and register
├── admin.html           Admin dashboard
├── css/style.css
├── js/app.js
├── images/
└── SQL/schema.sql       Database setup
```

## Roadmap
- Move ratings, polls and feedback to Supabase tables.
- Favourite dishes, meal countdown reminders, weekly "Mess Wrapped" charts and menu download as PDF.

## Author
Built by Parth Nigam for the KodeinKGP Tech Team JET task.
