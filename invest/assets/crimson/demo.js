// Same-origin snapshot of the Crimson Lab photo model. Keep minho.js and
// spectra.js byte-identical to Informatics/lab when updating the example.
import {skinModel} from './minho.js';
import {createCube, colour} from './spectra.js';

export async function start(demo) {
  const image = demo.querySelector('img');
  await image.decode();
  if (!demo.isConnected) return;
  const canvas = demo.querySelector('canvas');
  const {width, height} = canvas;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, width, height);
  const frame = context.getImageData(0, 0, width, height);
  const cube = createCube(frame, skinModel, 1);
  const slider = demo.querySelector('input');
  const label = demo.querySelector('output');
  const paint = () => {
    const nm = slider.valueAsNumber;
    const band = cube.wavelengths.indexOf(nm);
    // One fixed intensity scale for all wavelengths in this portrait.
    for (let i = 0, k = band; i < frame.data.length; i += 4, k += cube.wavelengths.length) {
      const rgb = colour(cube.data[k]);
      frame.data[i] = rgb[0];
      frame.data[i + 1] = rgb[1];
      frame.data[i + 2] = rgb[2];
    }
    context.putImageData(frame, 0, 0);
    label.value = nm + ' nm';
    slider.setAttribute('aria-valuetext', nm + ' nanometres');
    canvas.setAttribute('aria-label', 'Crimson estimate at ' + nm + ' nm in false colour');
  };
  paint();
  slider.addEventListener('input', paint);
  slider.disabled = false;
}
