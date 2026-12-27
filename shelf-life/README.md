# Shelf Life

About 500 famous books and the people who wrote them. No build step for the page itself: open `index.html` (it loads `app.js`, `data.json` and, for the map, `geo.json`).

## Views
- **Browse:** every book as a spine on one long shelf (by year, genre, rating or most read), the daily mystery book, a featured book and Netflix-style shelves. Covers and summaries load live from each book's Wikipedia article; every book also has a drawn cover, used wherever Wikipedia can't be reached.
- **All books:** every book, filtered by genre, era, prizes, film or school, with quick "want to read" and "read" marks and active sort metadata on each card.
- **My shelf:** your marks, Goodreads CSV import, JSON backup export/import, shareable summary, progress through the school and critics' lists, and suggestions. Kept in this browser (`localStorage`, key `shelf-mine`, by the book's address).
- **Authors:** all-time best-selling fiction authors, most yearly best-sellers, and every author with a career timeline.
- **Best-sellers:** Publishers Weekly's yearly US top 10 fiction, 1900–2024, with a year slider, personal shelf highlight, who ruled each decade, and a strip of the 20 biggest best-seller authors.
- **Critics vs. readers:** a critics' score from major lists and prizes against Goodreads ratings, with a toggle to highlight your own marked books.
- **High school shelf:** books most assigned in US high schools and how readers rate them against the site-wide average, with personal shelf highlights.
- **Book vs. movie:** each side ranked against the others on its own site (Goodreads vs. IMDb or Letterboxd).
- **Map:** where each story is set, by year in the story, with a toggle to highlight places from your shelf.
- **Games:** Mystery book (one a day, same for everyone on that date, six guesses, plus practice), Higher or Lower (copies sold, Goodreads, year) and Timeline (year published, copies sold), all with shareable results.

Header controls include a **Classic covers** toggle (unified Penguin-style typographic covers) and a **Dark mode** toggle. Search (the button, or `/`) covers books, authors, movies, places and the yearly best-seller lists. Every book and author has its own address, such as `#book/dune` and `#author/frank-herbert`; these come from the title or name, so renaming one in the data breaks old links and marks.

## Data
Compiled from public sources as known to late 2025 (`build/data/*.txt`, format in each file's fields: title | author | year | genre | sold | goodreads | ratings (K) | lists | high school | setting | film | wiki). Ratings and sales are approximate. `sales-wiki.txt` (Wikipedia's List of best-selling books) overrides compiled sales. `bestsellers.txt` is from Wikipedia's Publishers Weekly pages. Rebuild with `python3 build/build.py` (writes `../site/data.json` relative to the build folder; copy it next to `index.html`). Country outlines in `geo.json` are the same file as Prime Time's.
