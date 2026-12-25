"""Build the multiplayer page served by the game server."""
from pathlib import Path
from build_game import build_game_page

ROOT=Path(__file__).resolve().parents[1]
page=build_game_page()
css=(ROOT/'src'/'multiplayer.css').read_text(encoding='utf8')
js=(ROOT/'src'/'multiplayer-client.js').read_text(encoding='utf8').replace('</script','<\\/script')
page=page.replace('</head>','<style>'+css+'</style>\n</head>')
page=page.replace('</body>','<script>'+js+'</script>\n</body>')
(ROOT/'multiplayer.html').write_text(page,encoding='utf8')
print('Created multiplayer.html')
