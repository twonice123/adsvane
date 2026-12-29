// Popular starter hashtags, shown when few people on Goozio have used a tag yet.
// These show no numbers: only tags really used on Goozio show a post count.
export const POPULAR_TAGS = [
  "fyp", "viral", "trending", "explore", "foryou", "smallbusiness", "supportlocal",
  "shoplocal", "beforeandafter", "newwork", "booknow", "transformation", "satisfying", "tutorial",
];

export const CATEGORY_TAGS: Record<string, string[]> = {
  "Hair braiding": ["braids", "knotlessbraids", "boxbraids", "braider", "protectivestyles", "cornrows", "locs", "naturalhair"],
  "Hair salon": ["hair", "hairstylist", "haircolor", "balayage", "silkpress", "hairtransformation", "naturalhair", "wigs"],
  Barber: ["barber", "haircut", "fade", "barbershop", "lineup", "taper", "freshcut", "beard"],
  "Nail salon": ["nails", "nailart", "acrylicnails", "gelnails", "naildesign", "manicure", "pedicure", "nailtech"],
  "Beauty & spa": ["spa", "skincare", "facial", "selfcare", "massage", "glowingskin", "beauty", "relax"],
  Restaurant: ["food", "foodie", "restaurant", "dinner", "yummy", "chef", "foodlover", "eatlocal"],
  "Grocery & market": ["grocery", "freshproduce", "market", "shoplocal", "organic", "foodshopping"],
  "Moving & hauling": ["moving", "movers", "movingday", "hauling", "junkremoval", "relocation"],
  "Tree service": ["treeservice", "treetrimming", "treeremoval", "arborist", "stumpgrinding", "landscaping"],
  Cleaning: ["cleaning", "cleaningservice", "deepclean", "cleantok", "housecleaning", "satisfyingclean"],
  "Auto repair": ["autorepair", "mechanic", "carrepair", "cars", "carmaintenance", "autobody"],
  "Content creator": ["contentcreator", "creator", "ugc", "brandcollab", "influencer", "behindthescenes"],
  Videographer: ["videographer", "videography", "filmmaker", "cinematic", "musicvideo", "weddingvideo"],
  Photographer: ["photography", "photographer", "photoshoot", "portrait", "weddingphotography", "headshots"],
  "Makeup artist": ["makeup", "makeupartist", "mua", "glam", "bridalmakeup", "makeuplook", "beauty"],
  "Lashes & brows": ["lashes", "lashextensions", "brows", "microblading", "lashtech", "browlamination"],
  "Tattoo & piercing": ["tattoo", "tattooartist", "ink", "tattoodesign", "piercing", "finelinetattoo"],
  "Fitness trainer": ["fitness", "workout", "personaltrainer", "gym", "fitnessmotivation", "weightloss"],
  "DJ & music": ["dj", "music", "party", "eventdj", "livemusic", "newmusic"],
  "Event planner": ["eventplanner", "events", "partyplanning", "weddingplanner", "eventdecor", "balloons"],
  Catering: ["catering", "caterer", "eventfood", "foodie", "partyfood", "chef"],
  "Bakery & cakes": ["cake", "bakery", "cakes", "birthdaycake", "baking", "cupcakes", "dessert"],
  Plumber: ["plumber", "plumbing", "plumbingservices", "waterheater", "draincleaning", "homerepair"],
  Electrician: ["electrician", "electrical", "electricalwork", "wiring", "lighting", "homeimprovement"],
  Handyman: ["handyman", "homerepair", "homeimprovement", "renovation", "diy", "fixit"],
  "Lawn care": ["lawncare", "landscaping", "lawnmowing", "yardwork", "gardening", "curbappeal"],
  Painting: ["painting", "painter", "interiorpainting", "homeimprovement", "renovation", "beforeandafter"],
  Roofing: ["roofing", "roofer", "roofrepair", "newroof", "construction", "homeimprovement"],
  "Heating & AC": ["hvac", "airconditioning", "heating", "acrepair", "hvactech", "homecomfort"],
  Medical: ["health", "wellness", "healthcare", "medical", "healthylifestyle", "selfcare"],
  Marketing: ["marketing", "digitalmarketing", "socialmedia", "branding", "smallbusiness", "entrepreneur"],
  "Real estate": ["realestate", "realtor", "justlisted", "dreamhome", "househunting", "newhome"],
  "Tax & accounting": ["taxes", "accounting", "taxseason", "bookkeeping", "smallbusiness", "finance"],
  Tutoring: ["tutoring", "tutor", "education", "studytips", "learning", "homework"],
  "Child care": ["childcare", "daycare", "kids", "parenting", "earlylearning", "babysitter"],
  "Pet care": ["pets", "doglovers", "petgrooming", "dogwalker", "petsitter", "cats"],
  "Tailor & fashion": ["fashion", "tailor", "style", "ootd", "custommade", "alterations"],
};

// The tag being typed at the cursor, if any: "#bra|" gives { start, q: "bra" }.
export function tagAtCursor(text: string, pos: number): { start: number; q: string } | null {
  const m = /(^|[^\p{L}\p{N}_#])#([\p{L}\p{N}_]{0,40})$/u.exec(text.slice(0, pos));
  if (!m) return null;
  return { start: pos - m[2].length - 1, q: m[2].toLowerCase() };
}
