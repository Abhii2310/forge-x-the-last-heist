import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/ibm-plex-sans-condensed/latin-500';
import '@fontsource/ibm-plex-sans-condensed/latin-600';
import '@fontsource/ibm-plex-mono/latin-500';
import './styles/main.css';

// The shell paints first; Phaser and the game arrive as a separate chunk.
// Fonts must be ready before art is baked, because posters and signs use them.
Promise.all([
  import('./game.js'),
  document.fonts.load('800 20px "Big Shoulders Display"'),
  document.fonts.load('500 12px "IBM Plex Mono"'),
  document.fonts.load('500 12px "IBM Plex Sans Condensed"'),
])
  .then(([{ start }]) => start())
  .catch((err) => {
    console.error(err);
    document.querySelector('#loading p').textContent = 'The game couldn’t load. Check your connection and refresh.';
  });
