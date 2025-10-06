const addBtn = document.getElementById('addBtn');
const filterBtn = document.getElementById('filterBtn');
const addSection = document.getElementById('add-section');
const filterSection = document.getElementById('filterForm');
const addForm = document.getElementById('addForm');
const favoritesGrid = document.getElementById('favoritesGrid');
const emptyState = document.getElementById('emptyState');
const applyFilterBtn = document.getElementById('applyFilterBtn');
const filterCategory = document.getElementById('filterCategory');

let books = [];

function levenshtein(a, b) {
  const an = a.length, bn = b.length;
  if (an === 0) return bn;
  if (bn === 0) return an;

  const matrix = Array.from({ length: bn + 1 }, (_, i) => [i]);
  for (let j = 1; j <= an; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= bn; i++) {
    for (let j = 1; j <= an; j++) {
      if (b[i - 1] === a[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[bn][an];
}

function similarity(a, b) {
  if (!a.length && !b.length) return 100;
  const distance = levenshtein(a.toLowerCase(), b.toLowerCase());
  return ((1 - distance / Math.max(a.length, b.length)) * 100).toFixed(2);
}

function renderFavorites() {
  const container = document.getElementById("favoritesGrid");
  const emptyState = document.getElementById("emptyState");

  if (!favorites.length) {
    container.innerHTML = "";
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  container.innerHTML = favorites
    .map(item => `
      <div class="favorite-item book-card" data-id="${item.id}" style="background-image: url('${item.image}')">
        <div class="book-overlay">
          <div class="book-title">${item.name}</div>
          <div class="book-meta">
            <span class="book-person">By ${item.person}</span>
            <span class="book-rating">⭐ ${item.rating}</span>
          </div>
          <div class="book-actions">
            <button onclick="likeItem(${item.id})">👍 ${item.likes}</button>
            <button onclick="dislikeItem(${item.id})">👎 ${item.dislikes}</button>
            <button onclick="readItem(${item.id})">📖 Read</button>
          </div>
        </div>
        <div class="book-description">${item.description}</div>
        <button class="delete-btn" onclick="deleteFavorite(${item.id})">&times;</button>
      </div>
    `).join('');
}

async function loadBooks() {
  try {
    const res = await fetch('http://localhost:3000/books');
    books = await res.json();

    books = books.map(b => ({
      id: b.id,
      name: b.title || b.name,
      category: b.category,
      image: b.imageUrl || b.image,
      person: b.author || b.person,
      description: b.description,
      rating: b.rating || 0,
      likes: b.likes || 0,
      dislikes: b.dislikes || 0
    }));

    favorites = [...books];
    renderFavorites();

  } catch (error) {
    console.error('Failed to load books:', error);
  }
}

addForm.addEventListener('submit', async function (e) {
  e.preventDefault();

  const name = document.getElementById('itemName').value.trim();
  const category = document.getElementById('itemCategory').value;
  const image = document.getElementById('itemImageUrl').value.trim();
  const person = document.getElementById('itemPerson').value.trim();
  const description = document.getElementById('itemDescription').value.trim();

  for (let book of books) {
    const nameSim = similarity(name, book.name);
    const descSim = similarity(description, book.description);

    if (nameSim > 80) {
      alert(`This book name is too similar to "${book.name}" (${nameSim}%)`);
      return;
    }
    if (descSim > 80) {
      alert(`This book description is too similar to "${book.name}" (${descSim}%)`);
      return;
    }
  }

  const newId = books.length ? Math.max(...books.map(b => +b.id)) + 1 : 1;
  const newBook = { id: newId, name, category, image, person, description };

  try {
    const res = await fetch('http://localhost:3000/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newBook.id,
        title: newBook.name,
        category: newBook.category,
        imageUrl: newBook.image,
        author: newBook.person,
        description: newBook.description
      })
    });

    if (!res.ok) throw new Error('Failed to add');

    books.push(newBook);
    renderBooks(books);
    addForm.reset();
    addSection.classList.add('hidden');
  } catch (error) {
    alert('An error occurred while adding.');
    console.error(error);
  }
});

applyFilterBtn.addEventListener('click', (e) => {
  e.preventDefault();
  const selected = filterCategory.value;
  const filtered = selected ? books.filter(b => b.category === selected) : books;
  renderBooks(filtered);
  filterSection.classList.add('hidden');
});

addBtn.addEventListener('click', () => {
  addSection.classList.toggle('hidden');
  filterSection.classList.add('hidden');
});

filterBtn.addEventListener('click', () => {
  filterSection.classList.toggle('hidden');
  addSection.classList.add('hidden');
});

loadBooks();
