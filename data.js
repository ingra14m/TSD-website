/* Page content. Edit scene lists, prompts and captions here; app.js renders them.
   Captions: describe only what is visible in the clip. */
window.TSD_DATA = {
  /* These clips live in teaser + gallery, each once. Every other clip may repeat.
     Wall at the top: our clips, 3K checkpoint. First entry is the large tile. */
  teaser: [
    { scene: '14_red_dress_wheat_field', method: 'TSD-D', prompt: "Camera tracking behind a woman in a flowing red dress as she walks through a vast field of golden wheat toward the setting sun, the wheat swaying around her." },
    { scene: '15_reindeer_sunset', method: 'TSD-D', prompt: "A cinematic closeup and detailed portrait of a reindeer standing in a snowy forest at sunset. The lighting is gorgeous and soft, with a golden backlight creating a warm and dreamy effect. Soft bokeh and lens flares add a magical touch, enhancing the cinematic quality of the image. The reindeer has a gentle expression, its fur glistening in the fading light. The background features a serene snowy landscape with tall trees silhouetted against the orange and pink hues of the setting sun. The color grade is rich and magical, capturing the essence of a winter wonderland at twilight. A close-up shot from a slightly elevated angle." },
    { scene: '12_furry_dance', method: 'TSD-D', prompt: "A miniature 3D render in an octane engine style depicting adorable wool and felt monsters dancing together in a dreamy, bokeh-filled setting. These soft, cuddly creatures, with big expressive eyes and fluffy bodies, are illuminated by gentle, diffused lighting that casts a warm, ethereal glow. The background features a soft, hazy backdrop with a dreamy bokeh effect, adding a cinematic quality to the scene. The monsters are shown from various angles, capturing their playful movements and expressions, creating a charming and enchanting atmosphere. A medium shot with a dynamic camera angle, highlighting the natural and joyful dance of these woolen monsters." },
    { scene: '11_coastal_hiker', method: 'TSD-D', prompt: "In early spring on a cold coastal road, a man in a thick jacket fills the foreground in HDR 4K. He adjusts backpack straps with two quick pulls, walks with strong arm swings, then raises both hands to shade his eyes as sunlight flashes off the sea. The camera stays close on fabric seams, then widens to cliffs and waves breaking far below." },
    { scene: '13_lake_bouquet', method: 'TSD-D', prompt: "In spring on a hillside above a bright lake, a woman in a light yellow dress and straw hat dominates the frame in cinematic 4K. She picks wildflowers, then lifts the bouquet toward the lens as the camera glides closer to her joyful expression. Behind her, water shimmers, small boats drift, and mountains soften into blue haze. Sharp textures, true tones, and gentle film grain create a warm, uplifting beauty." },
  ],

  /* gallery: more of our clips */
  gallery: [
    { scene: '16_desert_carnival', method: 'TSD-D', prompt: "At midsummer in a glowing desert carnival, a man in a white linen shirt and bright patterned sash dominates the frame in cinematic UHD. He flips a coin through his fingers, then raises a sparkling drink as fireworks haze drifts above striped tents. The camera arcs around his shoulders, catching heat shimmer, dust motes, and gold jewelry highlights. Behind him, lanterns float over sand dunes and a violet sunset deepens the horizon. Sharp textures and true color science make the spectacle feel vivid and real." },
    { scene: '17_snowy_forest', method: 'TSD-D', prompt: "A man in a blue jacket walking from left to right through a snowy forest, side view, static camera." },
    { scene: '18_pushup', method: 'TSD-D', prompt: "a person doing push-ups on a gym floor" },
    { scene: '19_car', method: 'TSD-D', prompt: "A red sports car driving down a straight desert highway, the camera following from behind." },
  ],

  /* hero decomposition: assets/decomp/<key>_{mean.jpg,dev.mp4} */
  hero: [
    { key: 'fireworks', label: 'Fireworks', method: 'TSD-D, 3K', video: 'assets/videos/04_fireworks_exploding_over_city_at_night/d_3k.mp4', poster: 'assets/posters/04_fireworks_exploding_over_city_at_night/d_3k.jpg', prompt: 'fireworks exploding over a city at night' },
  ],

  /* vanilla DMD, 1K vs 3K (paper Fig. 2 prompts) */
  dmdPairs: [
    { scene: '08_snow_leopard_leaping_between_ledges', prompt: "A snow leopard leaping between rocky ledges on a Himalayan cliff, snow scattering, cold blue light, cinematic wildlife shot.", label: 'Snow leopard', cap1k: 'Keeps stepping forward on the rock', cap3k: 'Finer fur, but the body stalls and the head leaves the frame' },
    { scene: '00_dog_running_happily', prompt: "a dog running happily", label: 'Dog', cap1k: 'Runs toward the camera, then out of frame', cap3k: 'Finer fur, but the run turns into a drifting head close-up' },
  ],

  /* the three collapse types; bad = baseline at 3K, good = ours at 3K, same prompt */
  types: [
    {
      title: '<span class="bad">Nearly static</span>',
      desc: 'Frames sharpen but stop changing. The subject holds a pose while only the camera or the background drifts.',
      scene: '05_old_fisherman_casting_net_at_dawn', badMethod: 'DMD', goodMethod: 'TSD-B',
      badCap: 'Fisherman barely moves; slow camera pan', goodCap: 'Works the net over the bow; ripples spread',
      prompt: 'An old fisherman casting a net from a wooden boat at dawn on a calm river, mist over the water, warm pastel sky, documentary realism.',
    },
    {
      title: '<span class="bad">Discontinuity</span>',
      desc: 'Content does not persist: subjects change identity mid-clip, pop, or slide out of the frame.',
      scene: '09_jellyfish_drifting_deep_blue_water', badMethod: 'DMD', goodMethod: 'TSD-D',
      badCap: 'A fish grows under the bell', goodCap: 'Stays a jellyfish; no fish appears',
      prompt: 'A jellyfish drifting through deep blue water with its translucent bell pulsing, bioluminescent tendrils trailing behind, underwater macro cinematography.',
    },
    {
      title: '<span class="bad">Implausible interaction</span>',
      desc: 'Things move, but not together. Objects detach from the hands holding them, bodies merge, limbs disagree.',
      scene: '06_cyberpunk_street_in_heavy_rain', badMethod: 'DMD', goodMethod: 'TSD-D',
      badCap: 'Umbrella floats unheld and changes colour', goodCap: 'Umbrella stays in her hand throughout',
      prompt: 'A cyberpunk street at night in heavy rain, neon signs reflecting on wet pavement, a woman in a glowing jacket walking toward the camera with an umbrella.',
    },
  ],

  /* explorer; captions per method and checkpoint */
  scenes: [
    {
      id: '04_fireworks_exploding_over_city_at_night', title: 'Fireworks', kind: 'Short prompt', iters: ['1k', '3k'],
      prompt: 'fireworks exploding over a city at night',
      headline: 'At 3K, AVD loses the fireworks to a skyline for part of the clip, and DMD bursts thin out and slide off the right edge. TSD keeps new shells bursting.',
      clips: {
        '1k': { 'DMD': 'Steady bursts over the waterfront', 'AVD': 'Busy show over river barges', 'TSD-B': 'Continuous multicolour bursts', 'TSD-D': 'Dense barrage over the waterfront' },
        '3k': { 'DMD': 'Few new bursts; they slide off the right edge', 'AVD': 'Bare skyline for about 2 s, then one late burst', 'TSD-B': 'Sustained bursts, heavy red saturation', 'TSD-D': 'Bursts keep coming; scene stays consistent' },
      },
    },
    {
      id: '10_boxer_heavy_bag', title: 'Boxer', kind: 'Short prompt', iters: ['3k'], left: ['DMD'], right: ['TSD-D'],
      prompt: "a boxer punching a heavy bag in a gym",
      headline: "The DMD boxer shifts his guard without hitting the bag. TSD-D's punches land and dent it.",
      clips: { '3k': { 'DMD': 'Shifts his guard beside the bag without hitting it', 'TSD-D': 'Punches land at the start and the end, denting the bag' } },
    },
    {
      id: '03_dancer_spinning_on_stage', title: 'Dancer', kind: 'Short prompt', iters: ['3k'],
      prompt: "a dancer spinning on a stage",
      headline: "DMD spins, but the hair turns blond, and AVD loses the dancer. TSD-D keeps the same dancer, though her feet leave the frame.",
      clips: { '3k': { 'DMD': "Turns on the spot; brown hair becomes blond", 'AVD': "Dancer leaves the frame; only backdrop remains", 'TSD-B': "Slow half turn; slides partly out at right", 'TSD-D': "Arms and pose keep changing; feet get cropped" } },
    },
    {
      id: '06_cyberpunk_street_in_heavy_rain', title: 'Umbrella', kind: 'Long prompt', iters: ['3k'],
      prompt: "A cyberpunk street at night in heavy rain, neon signs reflecting on wet pavement, a woman in a glowing jacket walking toward the camera with an umbrella.",
      headline: "In the DMD clip the umbrella floats on its own. TSD keeps it in her hand.",
      clips: { '3k': { 'DMD': "Umbrella floats unheld and changes colour", 'AVD': "Umbrella changes colour; a beam of light sprays from her hand", 'TSD-B': "Umbrella stays in her hand", 'TSD-D': "Umbrella stays in her hand throughout" } },
    },
    {
      id: '01_motorcycle_cruising_coastal_highway', title: 'Motorcycle', kind: 'Short prompt', iters: ['3k'],
      prompt: "a motorcycle cruising along a coastal highway",
      headline: "DMD lets the rider slide out of the frame. TSD keeps the rider in the shot.",
      clips: { '3k': { 'DMD': "Rider slides out of the right edge", 'AVD': "Rider stays; a pole ends up standing on the road", 'TSD-B': "Rider stays sharp, drifting right", 'TSD-D': "Rider stays in full view" } },
    },
    {
      id: '08_snow_leopard_leaping_between_ledges', title: 'Leopard', kind: 'Long prompt', iters: ['3k'],
      prompt: "A snow leopard leaping between rocky ledges on a Himalayan cliff, snow scattering, cold blue light, cinematic wildlife shot.",
      headline: 'The head slides out of frame in the DMD clip and AVD loses the leopard. TSD-D keeps its face in view; TSD-B only partly.',
      clips: {
        '3k': { 'DMD': 'Body stalls and the head leaves the frame', 'AVD': 'Leopard leaves the frame and does not return', 'TSD-B': 'Tail swings; face part-hidden, then cut at the edge', 'TSD-D': 'Stays against the rock; head and paw move' },
      },
    },
    {
      id: '09_jellyfish_drifting_deep_blue_water', title: 'Jellyfish', kind: 'Long prompt', iters: ['3k'],
      prompt: "A jellyfish drifting through deep blue water with its translucent bell pulsing, bioluminescent tendrils trailing behind, underwater macro cinematography.",
      headline: "In the DMD clip a fish grows under the bell. TSD-D keeps it a jellyfish, though an arm breaks off.",
      clips: { '3k': { 'DMD': "A fish forms under the bell", 'AVD': "Arms grow into coral-like branches", 'TSD-B': "Rises until the top of the bell leaves the frame", 'TSD-D': "Stays a jellyfish; the bell flattens and an arm breaks off" } },
    },
    {
      id: '00_dog_running_happily', title: 'Dog', kind: 'Short prompt', iters: ['3k'],
      prompt: "a dog running happily",
      headline: "DMD ends on a head in profile at the edge. TSD-D keeps the dog facing the camera.",
      clips: { '3k': { 'DMD': "Turns away until only the head is in frame", 'AVD': "Swings to profile, then back to face the camera", 'TSD-B': "Faces the camera; face drifts partly out of frame", 'TSD-D': "Faces the camera, ears flapping; stays in frame" } },
    },
    {
      id: '07_elderly_man_smiling_from_book', title: 'Reader', kind: 'Long prompt', iters: ['3k'],
      prompt: "A close-up of an elderly man's face as he smiles and looks up from a book, wrinkles and gray beard in detail, warm library lighting, gentle camera push-in.",
      headline: 'A subtle one. DMD slides half the face out of frame and AVD blurs it. TSD-D keeps the face in view.',
      clips: { '3k': { 'DMD': 'Face slides half out of frame', 'AVD': 'Shelves gradually morph; face blurs and is cropped', 'TSD-B': 'Looks up and smiles; right edge crops his face', 'TSD-D': 'Looks up and smiles; whole face stays in frame' } },
    },
    {
      id: '05_old_fisherman_casting_net_at_dawn', title: 'Fisherman', kind: 'Long prompt', iters: ['3k'],
      prompt: "An old fisherman casting a net from a wooden boat at dawn on a calm river, mist over the water, warm pastel sky, documentary realism.",
      headline: 'In the DMD clip the fisherman barely moves, and the AVD boat warps. TSD keeps him working the net.',
      clips: { '3k': { 'DMD': 'Fisherman barely moves; slow camera pan', 'AVD': 'Boat tips up and warps', 'TSD-B': 'Works the net over the bow; ripples spread', 'TSD-D': 'Handles a landing net over the bow' } },
    },
  ],
};
