// Brew Board in the browser: draws the coffees, sends votes without reloading and keeps the
// counts and the leaderboard fresh.

const grid = document.querySelector('#grid');
const board = document.querySelector('#board');
const statusLine = document.querySelector('#status');
const REFRESH_MS = 10000;                  // ask for fresh counts every 10 seconds

// A random id for this browser, kept in localStorage so it survives reloads. The server uses it to
// allow one vote per coffee. (It is easy to fake, which is fine for a practice app: the guide
// explains what real apps do.)
let voterId = localStorage.getItem('voterId');
if (!voterId) {
  voterId = crypto.randomUUID();
  localStorage.setItem('voterId', voterId);
}

let coffees = [];                          // the latest list from the server

function showStatus(text) {
  statusLine.textContent = text;
}

// Load every coffee with its count (done).
async function loadCoffees() {
  try {
    const res = await fetch('/api/coffees', { headers: { 'X-Voter-Id': voterId } });
    if (!res.ok) throw new Error(`The server answered ${res.status}`);
    coffees = await res.json();
    renderGrid();
    showStatus(`Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
  } catch {
    showStatus('Could not load the coffees. Retrying soon...');
  }
}

// Draw every card from the coffees array (done). Call it again after any change.
function renderGrid() {
  grid.replaceChildren(...coffees.map((c) => {
    const li = document.createElement('li');
    li.className = `coffee roast-${c.roast.toLowerCase()}`;

    const roast = document.createElement('span');
    roast.className = 'roast';
    roast.textContent = `${c.roast} roast`;
    const name = document.createElement('h3');
    name.textContent = c.name;
    const origin = document.createElement('p');
    origin.className = 'origin';
    origin.textContent = c.origin;
    const notes = document.createElement('p');
    notes.className = 'notes';
    notes.textContent = c.notes;

    const foot = document.createElement('div');
    foot.className = 'coffee-foot';
    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = `₹${c.priceInr} / 250 g`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vote';
    button.dataset.id = c.id;
    button.disabled = c.myVote;
    button.setAttribute('aria-pressed', String(c.myVote));
    button.setAttribute('aria-label', c.myVote ? `You voted for ${c.name}` : `Vote for ${c.name}`);
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.setAttribute('aria-hidden', 'true');
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = c.votes;
    button.append(arrow, count);
    foot.append(price, button);

    li.append(roast, name, origin, notes, foot);
    return li;
  }));
}

// TODO 4: load the leaderboard and draw it.
//   fetch('/api/leaderboard'), then fill the <ol id="board"> with one <li> per coffee showing its
//   rank, name and votes (createElement + textContent, as in renderGrid). If it fails, leave the
//   old list and say so in #board-note.

async function loadLeaderboard() {
  try {
    const res = await fetch('/api/leaderboard?limit=5');

    if (!res.ok) {
      throw new Error('Could not load leaderboard');
    }

    const leaders = await res.json();

    board.replaceChildren(
      ...leaders.map((coffee) => {
        const li = document.createElement('li');

        const rank = document.createElement('span');
        rank.className = 'rank';
        rank.textContent = coffee.rank;

        const name = document.createElement('span');
        name.className = 'board-name';
        name.textContent = coffee.name;

        const votes = document.createElement('span');
        votes.className = 'board-votes';
        votes.textContent = `${coffee.votes} votes`;

        li.append(rank, name, votes);
        return li;
      })
    );

    const note = document.querySelector('#board-note');
    if (note) note.textContent = '';

  } catch (error) {
    const note = document.querySelector('#board-note');
    if (note) note.textContent = 'Could not load the leaderboard.';
    console.error(error);
  }
}



grid.addEventListener('click', async (event) => {
  const button = event.target.closest('button.vote');
  if (!button || button.disabled) return;

  const coffee = coffees.find((c) => c.id === Number(button.dataset.id));
  if (!coffee) return;

  // Save the old values in case voting fails.
  const oldVotes = coffee.votes;
  const oldMyVote = coffee.myVote;

  // Update the page immediately.
  coffee.votes += 1;
  coffee.myVote = true;
  renderGrid();
  showStatus('Submitting your vote...');

  try {
    const res = await fetch(`/api/coffees/${coffee.id}/vote`, {
      method: 'POST',
      headers: {
        'X-Voter-Id': voterId
      }
    });

    if (res.status === 409) {
      await loadCoffees();
      showStatus('You have already voted for this coffee.');
      return;
    }

    if (!res.ok) {
      throw new Error(`Server error: ${res.status}`);
    }

    const data = await res.json();
    coffee.votes = data.votes;
    renderGrid();
    showStatus('Your vote was submitted successfully!');

    await loadLeaderboard();

  } catch (error) {
    // Undo the temporary update if voting fails.
    coffee.votes = oldVotes;
    coffee.myVote = oldMyVote;
    renderGrid();
    showStatus('Vote failed. Please try again.');
    console.error(error);
  }
});


// Keep the counts fresh: every few seconds, and as soon as the tab is visible again (done).
setInterval(() => {
  if (!document.hidden) {
    loadCoffees();
    loadLeaderboard();
  }
}, REFRESH_MS);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    loadCoffees();
    loadLeaderboard();
  }
});

loadCoffees();
loadLeaderboard();
