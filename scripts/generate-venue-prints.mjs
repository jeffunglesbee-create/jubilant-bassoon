import { GoogleGenAI } from "@google/genai";
import fs from "node:fs";
import path from "node:path";

// Batch-generate 3:2 editorial stadium art prints for 21 venues in field-tonight/src/Venues.fs.
// Usage:
//   GEMINI_API_KEY=... node scripts/generate-prints.mjs
//   GEMINI_API_KEY=... node scripts/generate-prints.mjs --only=fenway_park_interior

const MODEL = process.env.NANO_BANANA_MODEL || "gemini-2.5-flash-image";
const OUT_DIR = path.resolve("out/prints");

const VENUES = [
  {
    slug: "capital_one_arena_exterior",
    name: "Capital One Arena",
    sport: "NBA / NHL",
    roofType: "Dome",
    coordKey: "indoor",
    prompt:
      "Editorial sports art print, 3:2 landscape, modern curved glass and limestone urban indoor arena exterior in downtown Washington DC at twilight, wide brick sidewalk, subtle red and navy lighting, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "madison_square_garden_interior",
    name: "Madison Square Garden",
    sport: "NBA / NHL",
    roofType: "Dome",
    coordKey: "indoor",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Madison Square Garden New York before tipoff, iconic spoked cable-suspension ceiling with warm spotlights beaming onto the steep lower bowl, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "td_garden_exterior",
    name: "TD Garden",
    sport: "NBA / NHL",
    roofType: "Dome",
    coordKey: "indoor",
    prompt:
      "Editorial sports art print, 3:2 landscape, TD Garden Boston exterior on Causeway Street at twilight, brick-and-steel facade rising above the street, warm amber streetlamps and cool evening sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "gainbridge_fieldhouse_interior",
    name: "Gainbridge Fieldhouse",
    sport: "CBB / NBA",
    roofType: "Dome",
    coordKey: "indoor",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Gainbridge Fieldhouse Indianapolis, classic arched steel roof trusses and tall sunlit atrium windows overlooking the hardwood court, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "lambeau_field_exterior",
    name: "Lambeau Field",
    sport: "NFL",
    roofType: "OpenAir",
    coordKey: "44.501_-88.062",
    prompt:
      "Editorial sports art print, 3:2 landscape, Lambeau Field Green Bay exterior on a crisp dry autumn afternoon, classic brick and steel bowl silhouette under pale northern sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "arrowhead_stadium_interior",
    name: "Arrowhead Stadium",
    sport: "NFL",
    roofType: "OpenAir",
    coordKey: "39.049_-94.484",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Arrowhead Stadium Kansas City, sweeping curved upper-deck concrete rim and red stadium seating under clear late-afternoon sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "sofi_stadium_exterior",
    name: "SoFi Stadium",
    sport: "NFL",
    roofType: "Dome",
    coordKey: "33.952_-118.339",
    prompt:
      "Editorial sports art print, 3:2 landscape, SoFi Stadium Inglewood exterior at golden hour, sweeping translucent white ETFE canopy curving over open-air plazas and palm silhouettes, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "michigan_stadium_interior",
    name: "Michigan Stadium",
    sport: "CFB",
    roofType: "OpenAir",
    coordKey: "42.266_-83.748",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Michigan Stadium Ann Arbor on a crisp dry autumn afternoon, massive continuous sunken bowl with classic brick press box rim, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "memorial_stadium_lincoln_exterior",
    name: "Memorial Stadium (Lincoln, NE)",
    sport: "CFB",
    roofType: "OpenAir",
    coordKey: "40.821_-96.705",
    prompt:
      "Editorial sports art print, 3:2 landscape, Memorial Stadium Lincoln Nebraska exterior on a dry late afternoon, classic limestone facade arches and towering east and west grandstands, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "dkr_texas_memorial_interior",
    name: "DKR-Texas Memorial Stadium",
    sport: "CFB",
    roofType: "OpenAir",
    coordKey: "30.284_-97.733",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Darrell K Royal Texas Memorial Stadium Austin at late afternoon, towering double-decked limestone horseshoe under warm Texas sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "fenway_park_interior",
    name: "Fenway Park",
    sport: "MLB",
    roofType: "OpenAir",
    coordKey: "42.347_-71.097",
    prompt:
      "Editorial sports art print, 3:2 landscape, asymmetric view from behind first base inside Fenway Park Boston at late afternoon, the deep-green left-field wall angled in the left third of the frame with steel light towers above, opening to deep centerfield bleachers and distant city skyline on the right, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "wrigley_field_exterior",
    name: "Wrigley Field",
    sport: "MLB",
    roofType: "OpenAir",
    coordKey: "41.948_-87.655",
    prompt:
      "Editorial sports art print, 3:2 landscape, Wrigley Field Chicago corner exterior on a dry afternoon, classic red brick facade, steel trusses and neighborhood rooftop bleachers, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "oracle_park_interior",
    name: "Oracle Park",
    sport: "MLB",
    roofType: "OpenAir",
    coordKey: "37.779_-122.389",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Oracle Park San Francisco looking past the brick right-field arcade onto the calm bay water at late afternoon, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "t_mobile_park_exterior",
    name: "T-Mobile Park",
    sport: "MLB",
    roofType: "Retractable",
    coordKey: "47.591_-122.333",
    prompt:
      "Editorial sports art print, 3:2 landscape, T-Mobile Park Seattle exterior beside the rail corridor at twilight, monumental steel-truss retractable roof umbrella silhouette and brick facade, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "villa_park_exterior",
    name: "Villa Park",
    sport: "EPL",
    roofType: "OpenAir",
    coordKey: "52.509_-1.885",
    prompt:
      "Editorial sports art print, 3:2 landscape, Villa Park Birmingham exterior on a dry crisp October afternoon, iconic red-brick Victorian facade beside steep claret and sky-blue stadium stands, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "craven_cottage_interior",
    name: "Craven Cottage",
    sport: "EPL",
    roofType: "OpenAir",
    coordKey: "51.475_-0.222",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Craven Cottage London on a dry afternoon, historic red-brick gable cottage pavilion in the corner of the stands beside the River Thames, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "kenilworth_road_exterior",
    name: "Kenilworth Road",
    sport: "EFL",
    roofType: "OpenAir",
    coordKey: "51.884_-0.432",
    prompt:
      "Editorial sports art print, 3:2 landscape, Kenilworth Road Luton exterior on a dry British afternoon, tight Victorian terraced-house brick street entrance leading directly into the stadium stand, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "allianz_arena_exterior",
    name: "Allianz Arena",
    sport: "Bundesliga",
    roofType: "OpenAir",
    coordKey: "48.219_11.625",
    prompt:
      "Editorial sports art print, 3:2 landscape, Allianz Arena Munich exterior at twilight, luminous diamond-quilted translucent facade glowing softly against deep evening sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "san_siro_exterior",
    name: "San Siro",
    sport: "Serie A",
    roofType: "OpenAir",
    coordKey: "45.478_9.124",
    prompt:
      "Editorial sports art print, 3:2 landscape, San Siro Milan exterior at dusk, iconic cylindrical concrete spiral ramp towers and towering red steel lattice roof girders, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "allianz_field_exterior",
    name: "Allianz Field",
    sport: "MLS",
    roofType: "OpenAir",
    coordKey: "44.953_-93.166",
    prompt:
      "Editorial sports art print, 3:2 landscape, Allianz Field Saint Paul Minnesota exterior at twilight, sleek curved translucent PTFE ring glowing cool blue against clear northern sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "mcg_interior",
    name: "Melbourne Cricket Ground",
    sport: "AFL",
    roofType: "OpenAir",
    coordKey: "-37.820_144.983",
    prompt:
      "Editorial sports art print, 3:2 landscape, inside Melbourne Cricket Ground Australia at late afternoon, massive circular multi-tier oval stadium and six iconic tall steel light towers, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "anfield_interior",
    name: "Anfield",
    sport: "EPL",
    roofType: "OpenAir",
    coordKey: "53.431_-2.961",
    prompt:
      "Editorial sports art print, 3:2 landscape, asymmetric view inside Anfield Liverpool on a dry crisp December afternoon at 3 PM, massive steep single-tier red Kop end stand in the left third with cantilevered steel roof trusses, dry green pitch, soft winter overcast sky, crisp architectural linework, no text, no words, no logos.",
  },
  {
    slug: "etihad_stadium_exterior",
    name: "Etihad Stadium",
    sport: "EPL",
    roofType: "OpenAir",
    coordKey: "53.483_-2.200",
    prompt:
      "Editorial sports art print, 3:2 landscape, Etihad Stadium Manchester exterior at 5:30 PM December twilight, iconic tensioned cable-net roof masts and sweeping spiral pedestrian ramps glowing softly in cool sky-blue light against deep evening sky, dry plaza, crisp architectural linework, no text, no words, no logos.",
  },
];

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY environment variable.");
    process.exit(1);
  }

  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const onlySlugs = onlyArg
    ? onlyArg.slice("--only=".length).split(",").map((s) => s.trim()).filter(Boolean)
    : null;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const ai = new GoogleGenAI({ apiKey });

  const targets = onlySlugs
    ? VENUES.filter((v) => onlySlugs.includes(v.slug))
    : VENUES;
  if (!targets.length) {
    console.error(`No venue matched --only=${onlySlugs?.join(",")}`);
    process.exit(1);
  }

  for (const v of targets) {
    const outFile = path.join(OUT_DIR, `${v.slug}.png`);
    if (fs.existsSync(outFile) && !onlySlugs) {
      console.log(`SKIP ${v.slug} (already exists)`);
      continue;
    }
    console.log(`GEN  ${v.slug} (${v.name})...`);
    const res = await ai.models.generateContent({
      model: MODEL,
      contents: v.prompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: "3:2" },
      },
    });

    const parts = res.candidates?.[0]?.content?.parts ?? [];
    const imgPart = parts.find((p) => p.inlineData?.data);
    if (!imgPart) {
      console.error(`WARN ${v.slug}: no image returned`);
      continue;
    }

    fs.writeFileSync(outFile, Buffer.from(imgPart.inlineData.data, "base64"));
    console.log(`OK   ${outFile}`);
  }

  const manifest = VENUES.map((v) => ({
    slug: v.slug,
    name: v.name,
    sport: v.sport,
    roofType: v.roofType,
    coordKey: v.coordKey,
    file: `out/prints/${v.slug}.png`,
  }));
  fs.writeFileSync(
    path.join(OUT_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2)
  );
  console.log(`Wrote ${path.join(OUT_DIR, "manifest.json")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
