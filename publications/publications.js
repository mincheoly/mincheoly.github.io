const list = document.querySelector('.publication-list');
const source = document.querySelector('#publication-source');
const author = 'A5086586782';
const endpoint = new URL('https://api.openalex.org/works');
endpoint.search = new URLSearchParams({
  filter: 'author.id:' + author + ',type:article|review',
  sort: 'publication_date:desc',
  per_page: '100',
  select: 'display_name,publication_year,doi,primary_location,authorships',
});

function publicationAuthors(authorships) {
  if (!Array.isArray(authorships)) return null;
  const authors = authorships.map(({ author: person }) => person);
  const index = authors.findIndex((person) => person?.id?.endsWith('/' + author));
  if (index < 0) return null;

  const keep = Math.max(index + 1, 6);
  const shown = authors.length > 8 && authors.length - keep > 2
    ? [...authors.slice(0, keep), { display_name: '…' }, authors.at(-1)]
    : authors;
  const line = document.createElement('p');
  line.className = 'publication-authors';
  shown.forEach((person, position) => {
    if (position) line.append(', ');
    if (position === index) {
      const name = document.createElement('strong');
      name.textContent = 'Min Cheol Kim';
      line.append(name);
    } else {
      line.append(person.display_name);
    }
  });
  return line;
}

function addPublication(work) {
  const year = work.publication_year;
  const title = work.display_name;
  const venue = work.primary_location?.source?.display_name;
  const doi = work.doi;
  if (!Number.isInteger(year) || !title || !venue || !/^https:\/\/doi\.org\/10\./i.test(doi)) return;

  const key = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const rows = [...list.children];
  if (rows.some((row) => {
    const link = row.querySelector('h2 a');
    return link.href.toLowerCase() === doi.toLowerCase() || key(link.textContent) === key(title);
  })) return;

  const authors = publicationAuthors(work.authorships);
  if (!authors) return;

  const article = document.createElement('article');
  article.dataset.year = year;
  const time = document.createElement('time');
  time.dateTime = year;
  time.textContent = year;
  const details = document.createElement('div');
  const heading = document.createElement('h2');
  const link = document.createElement('a');
  link.href = doi;
  link.textContent = title;
  const journal = document.createElement('p');
  journal.textContent = venue;
  heading.append(link);
  details.append(heading, journal, authors);
  article.append(time, details);
  list.insertBefore(article, rows.find((row) => Number(row.dataset.year) < year) ?? null);
}

async function refreshPublications() {
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const data = await response.json();
    for (const work of data.results) addPublication(work);
    source.textContent = 'This bibliography is supplemented with records from OpenAlex.';
  } catch {
    // Keep the local bibliography available if the live feed is unreachable.
  }
}

refreshPublications();
