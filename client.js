const net = require('node:net');
const fs = require('node:fs/promises');
const readline = require('node:readline');

const FILE_TO_UPLOAD = './large_file.txt';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const socket = net.createConnection({ host: '::1', port: 3099 }, async () => {
  const fileName = process.argv[2];

  socket.write(`${fileName}____`);

  const fileHandle = await fs.open(fileName, 'r');
  const rs = fileHandle.createReadStream();

  const fileSize = (await fileHandle.stat()).size;
  let uploadedPercentage = 0;
  let bytesUploaded = 0;

  const updatePercentage = () => {
    const newPercentage = Math.floor((bytesUploaded * 100) / fileSize);
    if (newPercentage !== uploadedPercentage) {
      uploadedPercentage = newPercentage;
      readline.moveCursor(process.stdout, 0, -1);
      readline.clearLine(process.stdout, 0);
      readline.cursorTo(process.stdout, 0);
      console.log(`Uploading ... ${uploadedPercentage}%`);
    }
  };
  console.log(`Uploading ... ${0}%`);

  rs.on('data', (data) => {
    if (!socket.write(data)) {
      rs.pause();
    }

    bytesUploaded += data.length;
    updatePercentage();
  });

  socket.on('drain', () => {
    rs.resume();
  });

  // rs.pipe(socket);

  rs.on('end', async () => {
    await fileHandle.close();
    socket.end();
    console.log('File uploaded successfully');
    rl.close();
  });
});
