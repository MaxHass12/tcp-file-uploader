const net = require('node:net');
const fs = require('node:fs/promises');
const path = require('node:path');

const PORT = 3099;
const HOST = '::1';
const STORAGE_DIR = './storage';
const DELIMITER = Buffer.from('____');

const server = net.createServer((socket) => {
  console.log('New connection');

  let headerBuffer = Buffer.alloc(0);
  let headerParsed = false;

  let fileHandle = null;
  let writeStream = null;

  socket.on('data', async (chunk) => {
    // -------- PHASE 1: parse header --------
    if (!headerParsed) {
      headerBuffer = Buffer.concat([headerBuffer, chunk]);

      const idx = headerBuffer.indexOf(DELIMITER);
      if (idx === -1) return; // header not complete yet

      const fileName = headerBuffer.slice(0, idx).toString();
      const safeName = path.basename(fileName); // prevent path traversal

      fileHandle = await fs.open(path.join(STORAGE_DIR, safeName), 'w');
      writeStream = fileHandle.createWriteStream();

      headerParsed = true;

      // Write remaining bytes (part of file data already received)
      const remaining = headerBuffer.slice(idx + DELIMITER.length);
      if (remaining.length) writeStream.write(remaining);

      // 🔥 CRITICAL: hand off to pipe() for backpressure safety
      socket.pipe(writeStream);

      headerBuffer = Buffer.alloc(0);
      return;
    }
  });

  socket.on('end', async () => {
    if (!writeStream) return;

    writeStream.end();
    await fileHandle.close();
    console.log('Upload complete');
  });

  socket.on('error', async (err) => {
    console.error('Socket error:', err);
    writeStream?.destroy();
    await fileHandle?.close();
  });

  writeStream?.on('error', async (err) => {
    console.error('File write error:', err);
    socket.destroy();
    await fileHandle?.close();
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Uploader server listening on ${HOST}:${PORT}`);
});
