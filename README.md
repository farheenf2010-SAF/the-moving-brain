# The Moving Brain

An interactive 3D brain for high school students. Students can rotate and zoom the brain, click regions to learn what they do, see which ones control movement, and explore how brain–computer interfaces (BCIs) and AI decoders are helping people with paralysis.

## Features

- **Explore regions**: 13 regions (motor, premotor/SMA, somatosensory, prefrontal, posterior parietal, occipital, temporal, Broca's area, cerebellum, brainstem, basal ganglia, thalamus, spinal cord). Each card shows what the region does, its role in movement, its role in neural interfaces, a fact, and cited sources.
- **BCI map**: the brain is recoloured by how each area is used in neural interfaces, with markers for 8 real device types (Utah arrays, speech neuroprosthesis, artificial touch, parietal goal decoding, Stentrode, brain–spine interface, visual cortex prosthesis, deep brain stimulation).
- **Try a decoder**: a playable simulation. Students "imagine" a movement with a joystick or arrow keys, 32 simulated motor-cortex neurons fire with cosine tuning, and a population-vector decoder moves a robotic hand to targets. Signal quality, smoothing filter and touch feedback can be changed.
- **AI + hand**: train a simple AI classifier on simulated EEG or implant signals, then "think" Rest, Grip, Open or Pinch and watch a virtual prosthetic hand follow the AI's decision. Includes an EEG vs implant comparison and a section on prosthetics for people with limb loss.
- **Learn**: medical uses, benefits, limitations (accuracy, speed, reliability, accessibility, privacy), what comes next, and key words, all with cited sources.
- Labels toggle, "See inside" (x-ray) mode for deep structures, preset camera views, touch and keyboard support, light and dark themes, works on phones.

## Project structure

```
index.html              page layout
css/style.css           styles
js/data.js              all region and device text, plus sources (edit content here)
js/app.js               3D scene, interaction and decoder simulation
js/vendor/three.min.js  three.js r128 (MIT licence, bundled so it works offline / on school networks)
.nojekyll               tells GitHub Pages to serve files as-is
```

No build step and no dependencies to install.

## Run it locally

Open `index.html` in a browser. If your browser blocks local files, start a tiny server in this folder:

```
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Publish with GitHub Pages

1. Create a new repository on GitHub and upload these files (keep the folder structure).
2. In the repository go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute your site is live at `https://<your-username>.github.io/<repo-name>/`.

To embed it in another page of your educational site:

```html
<iframe src="https://<your-username>.github.io/<repo-name>/" width="100%" height="720" style="border:0" title="3D brain explorer"></iframe>
```

## Editing content

Region, device and source text lives in `js/data.js`. The AI + hand and Learn tabs are written directly in `index.html` (each `<div class="srcs" data-src="...">` lists source keys from `S`).

In `js/data.js`:

- `S` is the source list. Each entry is `[citation, url]`.
- `R` holds the regions. `m` is the movement role (0 core, 1 helps, 2 not a main motor area) and `b` is the BCI level (0 major target, 1 research, 2 therapy/stimulation, 3 not typical). `src` lists source keys.
- `DEV` holds the devices shown on the BCI map.

## Colour palette

sage, olive and dusty rose on warm white: an ivory page (`#f8f5ee`) with navy headings and buttons (`#1f3a68`) and soft teal accents (`#b8975a`), on a deep navy 3D stage. All text uses Times New Roman (with Tinos, a matching free font, for phones that lack it). The 3D brain uses shades of navy, from deep navy to pale ice blue, with neighbouring regions given contrasting shades so they are easy to tell apart, and pill text switches between dark and light automatically for contrast.

## Accuracy notes

- Facts come from NIH (NINDS, NIMH) pages and peer-reviewed studies (Nature, Science, NEJM, JCI and others). Every card lists its sources.
- The 3D model is simplified and not to scale; region borders are approximate.
- The decoder demo uses simulated neurons, not patient data. Its tuning model follows Georgopoulos et al. (1986).
- Most implanted BCIs are still experimental. Check for newer results before publishing, since this field changes quickly (content last reviewed December 2026).

## Credits

3D rendering by [three.js](https://threejs.org) (MIT licence, see `js/vendor/three-LICENSE.txt`).
