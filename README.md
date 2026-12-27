# Brew Board

A coffee poll: vote for your favourites and watch the counts and the Top 5 change without reloading.

**Live app:** https://coffee-rating-app-qf95.onrender.com

**Built for:** Workora Full Stack Development, Task 3 (Coffee Rating Application)

![Screenshot of the app](screenshot.png)

## What it does

- Twelve coffees with live vote counts
- One vote per coffee from each browser; a repeat vote is refused
- Votes show immediately and are confirmed by the server
- A Top 5 leaderboard where ties share a rank
- New counts every 10 seconds, without reloading

## Start it on your computer

1. Install Node.js 22 or newer.
2. In this folder, run `npm install`.
3. Run `npm run dev` and open http://localhost:3000.
4. To start again from the original counts, stop the server and run `npm run reset`.

## API

| Method | Address | What it does |
|---|---|---|
| GET | /api/coffees | Every coffee with its votes. |
| POST | /api/coffees/:id/vote | One vote. Send the `X-Voter-Id` header. |
| GET | /api/leaderboard?limit=5 | The most-voted coffees with their rank. |

Every error comes back as JSON.

## How I checked it

- `npm run check` runs check-api.mjs against the running server.
- I tested voting, repeat-vote prevention, vote count updates and the Top 5 leaderboard manually.

## What this project taught me

I learned how to connect a frontend to an Express backend using API requests. I also learned how to update vote counts dynamically and prevent duplicate votes. Building the leaderboard helped me understand how backend data can be displayed in a user-friendly way.