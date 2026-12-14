# Making the House

All runtime assets are already included. The optional production tools below use Blender, Python 3 with NumPy, SciPy and Pillow, a C++17 compiler and Node.js. Run them from the project root. Each process can write to a separate working directory so you can inspect the results before replacing assets. Keep any hand-edited Blender files separately.

## Sculpture

The masters in **tools/marble/** use parametric surfaces, splines and local implicit modelling for faces, hands, drapery, wings, horns and animal anatomy. Blender reduces the dense constructions to two mesh resolutions. A C++ ray tracer measures the exposure of the surface to light, including dark creases under feathers, fingers and folds. The browser reads the packed normals, indices, positions and ambient occlusion with **src/load.js**. Real-time shading adds marble, directional light and moving reflections.

The main gallery contains 26 sculptural groups. Five additional carvings in the Journal studies collection are visible in the new Blender file beyond the gallery. Six small studies of the dead are in a separate hidden collection. In Three.js, the two base Minotaurs yield eight related poses and the Horned Giants are mirrored. Several figures appear more than once. The wall panels use 24 reliefs made by projecting the actual sculpture geometry. Their coarse displacement, surface normals and visibility give depth to the niches.

Here is a single-figure build and an independent gallery render. The gallery reads the current meshes in **assets/**. The older **tools/sculpt.py** builds a previous generation of the models and will overwrite files there.

```sh
work=$(mktemp -d)
export BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
GALLERY_DETAIL=1 HOUSE_THREADS=4 RAYS=3072 python3 tools/marble/edition.py "$work/models" faun
STUDIO_DIR="$work/gallery" STUDIO_WIDTH=4624 STUDIO_SAMPLES=208 \
  "$BLENDER" -b -t 4 --factory-startup -P tools/studio.py
```

To substitute a hand-edited sculpture, export a static, single-subject glTF binary to **assets/overrides/NAME.glb**. Match the name of its packed mesh. Face Blender −Y, use the usual glTF axis conversion, keep the base horizontal and include a greyscale vertex colour for occlusion if available. The loader fits custom meshes to the shared height and origin. An object with the extra property `houseOrigin` set to true keeps its own placement. Only the close mesh changes. Rebuild the standalone HTML to include new overrides. The development entry loads the angel override by default.

The following commands recreate a Blender glTF round trip of the existing angel and the relief atlas in scratch space.

```sh
"$BLENDER" -b --factory-startup -P tools/marble/gltf.py -- assets/angel.gz "$work/angel.glb"
python3 tools/marble/arcade.py "$work/plates" 512 512
```

## The engraved frontispiece and the figures on foot

The title plate is an original architectural capriccio. The reference is Giovanni Battista Piranesi’s [Imaginary Prisons at The Met](https://www.metmuseum.org/art/collection/search/362671). Run `node tools/copperplate.mjs` to recut the arch rings, hatch patterns, hanging chains, steps and figures. The paper grain is a separate tile. The offline builder embeds both SVGs.

Run `python3 tools/marble/travellers.py` to bake the two painted heads. Clothing, jewellery, repaired spectacles and articulated parts are built by **src/travellers.js**. The character controller in **src/expedition.js** drives limb timing, water contacts and sound. The repeated ripples originate at the last five contacts and travel in world space. For a headless shoulder view use `SURVEY_PLAY=1 SURVEY_CAST='[{}]' node tools/survey/capture.mjs "$work/steps" Walking Wall PebbleWalk`.

To save an updated Blender master without spending time on a Cycles still, pass `STUDIO_EDITABLE_ONLY=1` and a fresh `STUDIO_DIR` to the studio command above. It writes Sculptures.blend in that directory. The second master in this workspace is named Journal Sculptures.blend to preserve the earlier file.

## Light, water and sky

The lighting tools export structural geometry from representative halls. A diffuse path tracer stores sky and reflected sunlight separately on a 64 × 64 × 64 grid for each of 12 hall types. The browser combines these estimates with a directional shadow map, local contact shadows and haze. The solver approximates architectural light transport. It omits small ornament and moving objects, and rooms of the same type share a field.

The tidal wave field is a periodic spectrum. Each layer records displacement, analytic slopes and refracted sunlight. Two further channels in **shimmer.gz** track light reflected back up onto the stone. Broad incoming crests and foam are animated in **src/sea.js**. The camera sees a second, reflected view of the halls where the water is visible. The sky combines a distant cloud panorama with an illuminated volume of moving cloud inside the galleries. The moon is a synthetic disc with procedural craters and darker plains.

Recomputing these assets can occupy the CPU for hours. The sample counts can be lowered for drafts. The outputs of the following commands stay in the work directory.

```sh
HOUSE_THREADS=4 bash tools/light/bake.sh "$work/rooms" 4096
python3 tools/light/assemble.py "$work/rooms" "$work/irradiance.gz"
HOUSE_THREADS=4 bash tools/light/banks.sh "$work/weather" 2048
python3 tools/light/swell.py "$work/swell.gz" 7 4
python3 tools/light/shimmer.py "$work/shimmer.gz" 7 4
python3 tools/light/luna.py "$work/luna.jpg"
```

The yellow leaf in the Fourth Western Hall has a curved blade and a network of raised veins. The vertex shader samples the water height separately at each vertex, so even the fine ribs follow the swell. For a close-up, render the `Leaf` study without `SURVEY_PLATES` or choose **A yellow leaf** in the atlas.

## The First Vestibule

Two different spaces occupy opposite corners of the hall. The shell vault in **src/shelter.js** fits under the western stair. The curved end of the recess is a fluted mesh with a stone bench beneath it. A warm and a cool lobe of light approximate transmission through the white stone. Its light appears again in the water.

Between the two south-eastern Minotaurs, **betweenGuardians** in **src/light.js** projects the eye ray into a much longer, imagined corridor. The arches and small moving lights shift in perspective as you walk. Near the wall the illusion fades, leaving the carved niches. The flight of four pieces of foil is easiest to spot close to the ground at low tide.

## Living details

The living birds, fish, lobsters, plants, nests, shells, nets and other small objects are built in **src/**. The pair of albatrosses in **src/seabirds.js** has overlapping flight feathers, distinct markings and a timed greeting. The chick is a separate atlas view with individual tufts of down. The wind pulls at exposed blades of seaweed in **src/wrack.js** and **src/light.js**. As water returns, the blades rise from the pavement.

In **src/sparrows.js**, a sweep across the Ninth Vestibule follows the tide clock. Eight sparrows settle on the Gardener for half a minute and move up to the Woman with the hive for a minute. Head movements, calls and wing beats continue if the tide is paused. **src/flight.js** uses a shared mesh for 692 small birds in a climbing spiral. The column rises with the tide and can be seen through the southern door of the adjoining hall.

In winter, **src/winter.js** samples each sculpture from above and below. The upper surface supports snow and the exposed lower edges carry icicles. Wind drives the falling snow. The season is optional and set independently of the tide.

## Pictures and motion

The gallery and live camera share **src/plates.js**. Each entry records a title and a camera pose, tide, optional animation time, hatching and winter settings. Rebuild the gallery index with `npm run build`. To render a replacement set in scratch space, use the ANGLE setup described in [the build notes](README.md).

```sh
work=$(mktemp -d)
SURVEY_PLATES=1 SURVEY_WIDTH=3840 SURVEY_OUTPUT_WIDTH=1920 SURVEY_QUALITY=91 \
  node tools/survey/capture.mjs "$work/views"
```

The film uses the guided camera path in **src/walk.js**, the offscreen renderer in **tools/survey/** and a separate stereo soundscape synthesized by **tools/survey/echoes.py**. The full sequence can take hours. The frame renderer skips existing frames, so choose a fresh work directory for a changed scene. Encoding requires FFmpeg with libx264 and ffprobe. The script checks the sequence for gaps, reports large frame changes, encodes to a new file and decodes it again to check for errors.

```sh
SURVEY_FPS=24 SURVEY_WIDTH=2496 SURVEY_OUTPUT_WIDTH=1920 SURVEY_QUALITY=95 \
  node tools/survey/walk.mjs "$work/frames"
python3 tools/survey/echoes.py "$work/walk.wav"
bash tools/survey/film.sh "$work/frames" "$work/walk.wav" "$work/Walk.mp4"
```

## Image texture provenance

Image generation supplied the following original source textures. The sky and weathered stone remain in use. The earlier **relief.jpg** is retained for reference and excluded from the build. The new wall panels use **niches.jpg** and **panels.gz** from the geometry pipeline above.

## assets/sky.jpg

Create a wide 2:1 full equirectangular spherical 360 degree sky texture, a sublime photorealistic view of luminous sunlit cumulus cloud towers from inside the clouds at 3000 metres altitude, only sky and clouds, in the style of a romantic English oil painting but with very realistic light and detail. Rich dusty cerulean blue upper sky, huge soft warm ivory and golden white billowing clouds around horizon on all sides, with cool blue-grey shadows. Bright glowing late afternoon sun behind thin cloud near 65 percent of the width and 38% of the height, bloom. Entire bottom half is a soft hazy low cloud deck fading into pale blue mist, no land, no sea, no objects, no text. Zenith is blue with delicate high vapor. Seamless panoramic environment map.

## assets/marble.jpg

Square seamless tileable albedo material texture for 3d rendering, straight-on evenly illuminated photograph of a slab of very weathered, aged light warm grey ivory Italian travertine marble with fine, faint branching streaks and subtle golden mineral stains, worn pores, beautiful grain, salt pitting, subtle cracks. Single continuous surface, no joints or tiles, no borders, no lighting gradients, no text. Delicate variation at all scales.

## assets/relief.jpg

Square, game environment diffuse texture map, orthographic straight-on, no perspective, edge-to-edge perfectly symmetrical grid of four columns and FOUR rows of full length antique classical Greco-Roman marble statues in individual identical arched deep wall niches. 16 different evenly spaced standing marble statues wearing dramatic flowing drapes, each one fills one cell of the grid. The entire square is filled, absolutely NO margin. Meticulously detailed ornate carved ivory marble, finely fluted pilasters, acanthus leaf capitals, dark deep shadow behind each white figure, each stands on a slim plinth. Antique Victorian etching mood with photographic realism, warm greyscale, white to dark charcoal. Ancient pantheon of poets, muses, sages, angels, animals and philosophers, each pose and gesture unique. No text, no borders. Repeatable symmetrical tile.

## Drawing an impression in motion

The supplied prints suggest several different kinds of mark. In the warm architectural plate I found repetitions every 2.3 pixels under an arch and roughly 2.5 to 3.8 along a shaft at the supplied 1200-pixel width. In the 782-pixel ruin, a patch of still water had a dominant tangent near 177° with a 3.5-pixel pitch. A run of falling water was near 88° with a 4-pixel pitch. The broken whites around the impact had much less directional agreement. These are local observations from reproductions. They inform a hand-built approximation of printed lines. No model was trained.

**src/etching.js** uses the projected width of a pixel in a coordinate on the carving. If the desired spacing is p pixels and the footprint is f, take k = −log₂(fp). Blend rulings at rates 2^floor(k) and twice that rate. Every second line of the finer family shares the coarser origin. Each cut integrates its coverage over the pixel and subtracts the average coverage so the stone keeps its tone as the eye moves. The grain of the stone, direction of the surface, darkness and local relief control which families of marks appear. A depth comparison darkens selected boundaries. The alpha channel of the view holds the mark separately from the light used for reflections. The sky stays in colour.

**src/carvings.js** builds reusable reliefs, festoons, scroll supports and inset bays on the curved undersides of arches. In **src/house.js** the hall determines which dies are used. **tools/light/stone.py** makes four periodic fields for fracture, light, patina and texture. In a broken hall, a cut across a real fractured edge can read at a greater distance than a scratch on the surface.

**tools/light/drift.py** derives the horizontal orbits of water particles from the same Fourier modes as the gravity waves. The determinant of the horizontal displacement gradient plus the identity gives the local change in area. Compression seeds white water. Backtracing through the velocity field carries the foam between frames, with a 0.54-second decay time. The 128 × 128 × 96 volume wraps every 9.6 seconds. On screen, broken horizontal cuts drift with the particles. Spillways use falling strokes. The bore, the moving tide plane and the last five disturbances made by the walker act on longer and shorter scales. This is a surface model. There is no simulation of water volume passing through doors.

## Contact and movement

**src/motion.js** solves the arm or leg as a triangle. In the plane selected by the elbow or knee, the length projected along the reach is (a² + d² − b²) / (2d). A hand targets the raised border of a course in the climbing face. Reversing direction retraces the same path. The shoes roll from heel to toe with a shorter stance when running. A closed curve in shoulder coordinates drives each swim stroke, offset by half a cycle. The chest samples the same long wave as the water shader.

**src/contacts.js** excites several damped resonances with seeded noise. The foot has a low body near 91 Hz, a softer second impact and a delayed roll. Ten takes per surface are cached as needed. **src/sound.js** changes pitch, position, level and echo on playback. Sound starts only after the listener opts in.

To rebuild the textures or inspect the moving sequences, use an empty working directory for the output. The survey needs the same ANGLE installation as the other camera studies.

```sh
work=$(mktemp -d)
python3 tools/light/drift.py "$work/drift.gz"
python3 tools/light/stone.py "$work/wear.gz"
SURVEY_BATCH=10 SURVEY_FOLIO=1 SURVEY_WIDTH=1376 SURVEY_QUALITY=90 node tools/survey/capture.mjs "$work/folio"
node tools/survey/impressions.mjs "$work/frames"
SURVEY_WIDTH=928 node tools/survey/movement.mjs "$work/motion"
ffmpeg -framerate 24 -i "$work/motion/%04d.jpg" -f f32le -ar 48000 -ac 1 -i "$work/motion/steps.f32" -af volume=12dB -c:v libx264 -crf 15 -pix_fmt yuv420p -c:a aac "$work/Movement.mp4"
```

The movement study isolates contacts and boosts them by 12 dB for comparison. The game mixes quieter contacts with hall reverberation, wind, birds and the sea.

## Broken masonry and waves at the doors

**src/rubble.js** projects transformed triangles of fallen masonry onto a grid with twelve samples per metre. The walker samples the highest face beneath each shoe. A short sweep prevents skipping a block while sprinting. The landing search checks the width of the next ledge and the height of each intervening sample. There is a single solid height per sample, so a gap beneath a loose slab cannot be crawled through. Suspended arches stay outside this grid.

**src/wells.js** cuts a circular opening into the slab. Wedge-shaped treads descend eight metres in 48 steps. The walking path and the steps share the same radius, angular origin and pitch. On the lower flights the camera adapts to the light on nearby stone.

**src/breaker.js** measures distance from a doorway segment, giving a straight central crest that curves around the jambs. The front has a narrow leading face, a wider back and a decaying wake. The shader tests for the nearest crossing even when a ray ends on dry stone behind the wave. Blue pigment gathers in the engraved lines, and the strongest foam returns to the colour of the paper. The same front controls the swimmer’s height, foot contacts and the direction of the surf sound. This is an animated surface model. It does not solve for water moving around individual obstacles.

Render the three arrivals at 24 frames per second with `SURVEY_BREAKERS=1 SURVEY_WIDTH=960 node tools/survey/impressions.mjs "$work/arrivals"`. The local motion study uses 48 frames for each arrival.
