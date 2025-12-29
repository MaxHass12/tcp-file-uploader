const fs = require('node:fs/promises');
const { once } = require('node:events');
const LARGE_FILE = './large_file.txt';
const MAX = 1_000_000;

const main = async () => {
  const fileHandle = await fs.open(LARGE_FILE, 'w');
  const ws = fileHandle.createWriteStream();

  for (let i = 1; i <= MAX; i++) {
    const hasSpace = ws.write(`${i}\n`);

    if (!hasSpace) {
      await once(ws, 'drain');
    }
  }

  ws.end();
  await once(ws, 'finish');
};

main();
