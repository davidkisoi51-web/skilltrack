# SkillTrack

SkillTrack is a lightweight goal tracker with a responsive HTML/CSS/JavaScript
dashboard and an Express API backed by PostgreSQL.

## Features

- Create, edit, complete, filter, search, and delete goals
- View progress statistics and a canvas-rendered progress illustration
- Store goals durably in PostgreSQL
- Initialize the database schema automatically when the server starts

## Run locally

Requirements: Node.js and a PostgreSQL database.

Install the backend dependencies:

```sh
npm --prefix server ci
```

Set `DATABASE_URL` to a PostgreSQL connection string for a database the app can
create tables in, then start the app:

```sh
export DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/skilltrack'
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Set `PORT` to use a
different port.

For a production build:

```sh
npm run build
npm start
```

Do not commit database credentials. `.env` files are ignored by Git.

## API

All goal endpoints are under `/api/goals`:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/goals` | List goals |
| `POST` | `/api/goals` | Create a goal |
| `GET` | `/api/goals/:id` | Read a goal |
| `PATCH` | `/api/goals/:id` | Update a goal |
| `DELETE` | `/api/goals/:id` | Delete a goal |

Goal fields are `name`, `category`, `targetDate` (`YYYY-MM-DD` or `null`), and
`completed`. `name` is required when creating a goal; other fields have defaults.
`GET /api/health` checks the database connection.

## Deploy to Render

The root [`render.yaml`](./render.yaml) is a Render Blueprint for the web app
and its PostgreSQL database. Connect the GitHub repository in Render and create
a Blueprint from this file. Render supplies `DATABASE_URL` to the web service
using the database's private connection.

The web service and database use Render's Free plan. Free PostgreSQL databases
expire 30 days after creation. They become inaccessible at expiration and are
deleted after a further 14-day grace period unless upgraded. Upgrade the database
to a paid plan before expiration if you need to keep its data.
