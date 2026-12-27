
const path = require('node:path');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;

const coffees = createStore(
  path.join(__dirname, 'data', 'coffees.json'),
  require('./data/coffees.seed.json')
);

const votes = createStore(
  path.join(__dirname, 'data', 'votes.json'),
  []
);

const VOTER_ID = /^[A-Za-z0-9-]{8,64}$/;

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function voterOf(req) {
  const id = req.get('X-Voter-Id') || '';
  return VOTER_ID.test(id) ? id : null;
}

// Get all coffees and their vote information.
app.get('/api/coffees', (req, res) => {
  const voter = voterOf(req);

  const mine = new Set(
    votes.all()
      .filter((v) => v.voterId === voter)
      .map((v) => v.coffeeId)
  );

  res.json(
    coffees.all().map((c) => ({
      ...c,
      myVote: mine.has(c.id)
    }))
  );
});

// Submit a vote.
app.post('/api/coffees/:id/vote', (req, res) => {
  const voter = voterOf(req);

  if (!voter) {
    return res.status(400).json({
      error: 'Missing or invalid X-Voter-Id header.'
    });
  }

  const coffeeId = Number(req.params.id);
  const allCoffees = coffees.all();

  const coffee = allCoffees.find((c) => c.id === coffeeId);

  if (!coffee) {
    return res.status(404).json({ error: 'Coffee not found.' });
  }

  const allVotes = votes.all();

  const alreadyVoted = allVotes.some(
    (v) => v.coffeeId === coffeeId && v.voterId === voter
  );

  if (alreadyVoted) {
    return res.status(409).json({
      error: 'You have already voted for this coffee.'
    });
  }

  coffee.votes += 1;

  coffees.save(allCoffees);

  allVotes.push({
    coffeeId,
    voterId: voter,
    at: new Date().toISOString()
  });

  votes.save(allVotes);

  return res.status(200).json({
    id: coffeeId,
    votes: coffee.votes,
    myVote: true
  });
});

// Get the top 5 leaderboard.
app.get('/api/leaderboard', (req, res) => {
  const rawLimit = req.query.limit ?? '5';

  if (!/^\d+$/.test(String(rawLimit))) {
    return res.status(400).json({
      error: 'Invalid leaderboard limit.'
    });
  }

  const limit = Number(rawLimit);

  if (limit < 1 || limit > 12) {
    return res.status(400).json({
      error: 'Limit must be between 1 and 12.'
    });
  }

  const sorted = coffees.all().slice().sort((a, b) => {
    return b.votes - a.votes || a.name.localeCompare(b.name);
  });

  let rank = 0;
  let previousVotes = null;

  const leaderboard = sorted.slice(0, limit).map((coffee, index) => {
    if (coffee.votes !== previousVotes) {
      rank = index + 1;
      previousVotes = coffee.votes;
    }

    return {
      rank,
      id: coffee.id,
      name: coffee.name,
      votes: coffee.votes
    };
  });

  res.json(leaderboard);
});

// Handle unknown API routes.
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'There is no API route at this address.'
  });
});

// Handle server errors.
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500
      ? 'Something went wrong on the server.'
      : err.message
  });
});

app.listen(PORT, () => {
  console.log(`Brew Board is running at http://localhost:${PORT}`);
});
