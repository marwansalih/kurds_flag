// GIF encoding off the main thread (issue #5). The page renders each frame and sends its pixels here;
// this worker reduces colours and encodes. Messages: start {sample, delay}, frame {data, width, height}, finish.
import { GIFEncoder, quantize, applyPalette } from './gifenc.esm.js';

let enc, palette, delay;
onmessage = ({ data: m }) => {
  if (m.type === 'start') {
    palette = quantize(m.sample, 256);
    delay = m.delay;
    enc = GIFEncoder();
  } else if (m.type === 'frame') {
    enc.writeFrame(applyPalette(m.data, palette), m.width, m.height, { palette, delay, repeat: 0 });
    postMessage({ type: 'frame' });
  } else if (m.type === 'finish') {
    enc.finish();
    const bytes = enc.bytes();
    postMessage({ type: 'done', bytes }, [bytes.buffer]);
  }
};
