const G=(name,cat,mode,url,desc)=>({name,cat,mode,url,desc});
const games=[
G('GTA: Vice City Webport','Action / Open World','embed','https://wowdevco.itch.io/grand-theft-auto-vice-city-webport','Play the Vice City webport inside YAQUB.'),
G('Snake','Arcade','hosted','games/snake.html','Our own snake game. Use arrow keys or buttons.'),
G('Lichess Puzzle','Strategy','embed','https://lichess.org/training/frame?bg=dark','Daily chess puzzle from the official Lichess embed.'),
G('Lichess TV','Strategy','embed','https://lichess.org/tv/frame?bg=dark','Watch a live chess game.'),
...[['2048','Puzzle','https://play2048.co','Slide and merge tiles.'],['Wordle','Puzzle','https://www.nytimes.com/games/wordle','Guess the daily word.'],['Lichess','Strategy','https://lichess.org','Free online chess.'],['TETR.IO','Arcade','https://tetr.io','Fast block stacking.'],['Slither.io','Multiplayer','https://slither.io','Grow your snake.'],['Skribbl','Multiplayer','https://skribbl.io','Draw and guess.'],['HexGL','Racing','https://hexgl.bkcore.com','Futuristic racing.'],['Neal.fun','Casual','https://neal.fun','Playful web experiments.']].map(([n,c,u,d])=>G(n,c,'external',u,d))];
const apps=[['YouTube','Entertainment','youtube.com','Watch videos. Video links can play in the YAQUB player.'],['Poki','Gaming','poki.com','Play browser games on the official Poki website.'],['Spotify','Entertainment','open.spotify.com','Music and podcasts.'],['Reddit','Social','reddit.com','Communities.'],['Discord','Social','discord.com/app','Chat with friends.'],['Google Docs','Productivity','docs.google.com','Write together.'],['Khan Academy','Education','khanacademy.org','Free lessons.'],['Wikipedia','Education','wikipedia.org','Encyclopedia.'],['Desmos','Utilities','desmos.com/calculator','Graphing calculator.'],['Photopea','Creative','photopea.com','Image editor.']].map(([n,c,u,d])=>G(n,c,'external','https://'+u,d));

games.push(...`Chess.com|Strategy|chess.com/play
Minesweeper|Puzzle|minesweeper.online
Sudoku|Puzzle|sudoku.com
Little Alchemy 2|Puzzle|littlealchemy2.com
Hextris|Arcade|hextris.io
Tetris|Arcade|tetris.com/play-tetris
Cookie Clicker|Casual|orteil.dashnet.org/cookieclicker/
Universal Paperclips|Casual|decisionproblem.com/paperclips/
Sandspiel|Casual|sandspiel.club
The Powder Toy|Casual|powdertoy.co.uk
A Dark Room|Adventure|adarkroom.doublespeakgames.com
Slow Roads|Racing|slowroads.io
Smash Karts|Racing|smashkarts.io
TypeRacer|Racing|play.typeracer.com
Monkeytype|Skill|monkeytype.com
GeoGuessr|Skill|geoguessr.com
Quick, Draw!|Casual|quickdraw.withgoogle.com
Semantle|Word|semantle.com
Contexto|Word|contexto.me
Codenames|Multiplayer|codenames.game
Gartic Phone|Multiplayer|garticphone.com
Agar.io|Multiplayer|agar.io
Diep.io|Multiplayer|diep.io
Paper.io|Multiplayer|paper-io.com
Krunker|Action|krunker.io
Shell Shockers|Action|shellshock.io
ZombsRoyale|Action|zombsroyale.io
Venge|Action|venge.io`.split('\n').map(l=>{const[n,c,u]=l.split('|');return G(n,c,'external','https://'+u,'Opens the game’s own website.')}));
