(async () => {
  const list = document.getElementById('games');
  const count = document.getElementById('game-count');
  try {
    const response = await fetch('games.json');
    if (!response.ok) throw new Error('Could not load games');
    const games = await response.json();
    const make = (tag, cls, text) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text) node.textContent = text;
      return node;
    };
    list.replaceChildren(...games.map(game => {
      const card = make('article', 'card');
      const link = make('a');
      link.href = game.path;
      const image = make('img', 'cover');
      image.src = game.cover; image.alt = game.title + ' cover artwork';
      image.loading = 'lazy'; image.width = 640; image.height = 360;
      const info = make('div', 'content');
      info.append(make('span', 'genre', game.genre), make('h3', '', game.title),
        make('p', '', game.description), make('span', 'play', 'Play game'));
      link.append(image, info); card.append(link);
      return card;
    }));
    count.textContent = games.length + (games.length === 1 ? ' game' : ' games');
  } catch (error) { document.getElementById('error').hidden = false; count.textContent = ''; }
})();
