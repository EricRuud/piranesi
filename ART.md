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

The local portraits use fitted face and hand geometry from the installed Unreal Engine 5.8 MetaHuman archetypes. To rebuild **assets/travellers.gz**, set `UE_ENGINE` to the Engine folder containing the MetaHuman Core Tech and Animator plugins, then run `python3 tools/marble/travellers.py` with NumPy, SciPy and a C++17 compiler. The default path is `/Users/Shared/Epic Games/UE_5.8/Engine`. The reader in **tools/marble/metahuman.py** expects DNA 2.5. **tools/marble/anatomy.py** fits the eyes, lids, teeth and skin together, then grows hair along the fitted surfaces. Local ray tracing bakes contact shading into the vertex pigments. The game uses the resulting geometry with its own shaders and movement rig. Playing it requires neither Unreal nor Blender.

Run `node tools/marble/sittings.mjs` to generate the editable **Travellers.blend** with both fitted costumes, armatures and four expression shapes. Set `BLENDER` to the executable path on other systems. An optional absolute JPEG path adds a Cycles portrait render. Regeneration replaces the scene, so save hand edits under another name. Blender edits do not sync back automatically.

Negative U coordinates distinguish the two portraits (−3 and −4) and the separate curls (−5), skin (−6) and accessories (−7) from woven cloth. On the portraits the V coordinate labels the skin, eyes, hair and mouth. The shader follows the reading pose with the eyes, blinks the lids and lays finer marks across the cheeks. Clothing, jewellery, repaired spectacles and articulated parts are built by **src/travellers.js**. The character controller in **src/expedition.js** drives limb timing, water contacts and sound. The repeated ripples originate at the last five contacts and travel in world space. For a headless shoulder view use `SURVEY_PLAY=1 SURVEY_CAST='[{}]' node tools/survey/capture.mjs "$work/steps" Walking Wall PebbleWalk`.

To save an updated Blender master without spending time on a Cycles still, pass `STUDIO_EDITABLE_ONLY=1` and a fresh `STUDIO_DIR` to the studio command above. It writes Sculptures.blend in that directory. The second master in this workspace is named Journal Sculptures.blend to preserve the earlier file.

## Above the Nineteenth Eastern Hall

The new figures in **tools/marble/gash.py** share the anatomical studies used at the doors. The reclining torso lies along the local Z axis. Each wrist turns independently to present the palm to the sky. To bake the two resolutions, run `GALLERY_DETAIL=1 HOUSE_THREADS=4 RAYS=1536 python3 tools/marble/edition.py "$work/models" trampled centaur`. Copy the two resulting gzip files to **assets/** before rebuilding.

The arrangement of the gallery is an interpretation. **src/gash.js** lays out the surviving slabs 30.55 metres above the freshwater lake. Simplified collision shapes follow the chipped edge and the cupped palms. The other figures come from the existing sculpture collection. The weather condenses a night in the cloud into a 52-second cycle. The first gust opens the bank from the east. The ripples far below catch the light again as the wind carries the cloud west.

## Light, water and sky

The lighting tools export structural geometry from representative halls. A diffuse path tracer stores sky and reflected sunlight separately on a 64 × 64 × 64 grid for each of 12 hall types. The browser combines these estimates with a directional shadow map, local contact shadows and haze. The solver approximates architectural light transport. It omits small ornament and moving objects, and rooms of the same type share a field.

The tidal wave field is a periodic spectrum. Each layer records displacement, analytic slopes and refracted sunlight. Two further channels in **shimmer.gz** track light reflected back up onto the stone. Broad incoming crests and foam are animated in **src/sea.js**. The camera sees a second, reflected view of the halls where the water is visible. The sky combines a distant cloud panorama with an illuminated volume of moving cloud inside the galleries. The moon is a synthetic disc with procedural craters and darker plains.

In the living sea, two scales of short ripples travel with the same drift that carries the engraved lines. A facet flashes when its normal bisects the directions to the eye and a light source. The sun and moon share their directions with the sky shader. Daylight from the next arch uses an approximate opening in each bay, with its strength guided by the reflected image and cloud cover. The highlights broaden and dim as a pixel covers more water, and fade out in foam.

The pencil follows the light before the atmosphere is added. The plane of a cheek facing the opening receives sky light, while direct sunlight also depends on the shadow map and moving clouds. Bright marble gets a gentler response so the turning planes retain fine cuts. Outside the shadow map, baked sky visibility estimates how much daylight reaches the stone. The second ring of halls uses simplified figures on the plinths.

In **src/sea.js**, each sightline crosses up to twelve eight-metre intervals of drifting mist. The last interval ends at the visible surface, so the near side of a pillar can stay sharp as the arch behind it fades. The same moving bank dims the sun on the water and stone. The lake keeps its own cloud cycle.

**src/vapour.js** projects an animated cloud shadow along the sun direction. The stone, the water and the shaft of light share that projection. **src/sea.js** samples the shadow map along the visible ray up to the first surface, including a moving wave. Low wisps gather near the water. A shaped mask breaks up the light through the breach in the lake ceiling. Underwater shafts and the caustic pattern on the submerged stone follow the refracted sun direction. The view through the ripples still uses a screen-space approximation.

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

**src/motion.js** solves the arm or leg as a triangle. In the plane selected by the elbow or knee, the length projected along the reach is (a² + d² − b²) / (2d). A hand targets the raised border of a course in the climbing face. Reversing direction retraces the same path. The running stride has a shorter stance and a flight phase, a folded trailing leg and a counter-swing of the arms. Two thigh rotations blend into the pelvis along a shared seam. The two hands work together in breaststroke. The legs recover, turn and whip back during the glide. Holding Shift while moving offsets the arms by half a cycle for the crawl. At rest an alternating eggbeater kick supports an upright trunk while the hands scull in paired arcs.

**src/brine.js** measures the local water height at 16 positions on the animated body. At each crossing of a wrist or boot it interpolates the intersection time and velocity to cast droplets. Water retained by the garment follows its joints, drying faster at the skin. The loose curls at the knot integrate damped angular motion. The pendulums settle faster after immersion.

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

**src/basin.js** projects the room onto a 128 × 128 grid covering 56 metres. Vertical samples intersect the placed stone, arch rings, stairs and reduced triangle meshes of the standing and fallen statues. The intersections are stored as height intervals so an arm can overhang open water. Small details below the 44 cm cell spacing can be missed.

**src/shallow.js** evolves the departure from the tide chart at 32 Hz. Height is stored at cell centres and horizontal flux on shared faces. A blocked face stops normal flow. The water piles up, reflects and slips along the surface. The shallow sheet that crosses a low lip uses a separate weir flux. Compression, wall impacts and overturning fronts entrain air. The calculation interpolates to the display rate, and a worker reconstructs long chart jumps. Run `node tools/survey/hydraulics.mjs` to check the full tide in each applicable hall.

**src/sea.js** traces the first surface crossing up to scene depth, samples refraction, and draws the planar reflection with simpler versions of the sculptures. Local velocity and its gradient carry the foam around obstructions. **src/breakwater.js** extends the single-valued surface with curling sheets and ballistic spray. **src/breaker.js** samples the same field for buoyancy, impact direction and the shoulder camera. A resting swimmer drifts without an artificial forward stroke. A sharp moving front can break the walker's balance. Height alone cannot.

The astronomical tide is prescribed. Two independently simulated rooms overlap at an open doorway. Currents are depth-averaged, and the surface cannot enclose a pocket of air. The optical ripples, foam filaments and spray supply fine detail below the grid size.

Render the three arrivals at 24 frames per second with `SURVEY_BREAKERS=1 SURVEY_WIDTH=960 node tools/survey/impressions.mjs "$work/arrivals"`. The local motion study uses 48 frames for each arrival.
