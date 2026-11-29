import {createApp} from './app.mjs';

const PORT = +process.env.PORT || 8080;
const server = await createApp({dataDir: process.env.DATA_DIR || './data'});
server.listen(PORT, '0.0.0.0', () => console.log('keypr listening on', PORT));
