/**
 * The curated fashion vocabulary the query interpreter matches free-text
 * search terms against. Sourced from the same domains StyleSense AI already
 * tags media with (garmentType/style/fabric/color/occasion/season/pattern/
 * fashionCategory — see ai-image-analysis.model.ts) so a natural-language
 * query maps onto real, indexed fields rather than requiring a live AI call
 * or a vector index this stack doesn't have.
 *
 * Deliberately a curated list, not exhaustive — good enough to structure the
 * common case (garment + style + material + occasion + color + location) and
 * always falls back to a plain `$text` search over whatever it doesn't
 * recognize (see query-interpreter.ts's `remainingQuery`).
 */
export const GARMENT_TYPE_VOCAB = [
  'gown',
  'gowns',
  'dress',
  'dresses',
  'shirt',
  'shirts',
  'blouse',
  'blouses',
  'saree',
  'sarees',
  'lehenga',
  'lehengas',
  'suit',
  'suits',
  'jacket',
  'jackets',
  'coat',
  'coats',
  'skirt',
  'skirts',
  'trousers',
  'jeans',
  'kurta',
  'kurtas',
  'sherwani',
  'jumpsuit',
  'jumpsuits',
  'top',
  'tops',
  'blazer',
  'blazers',
];

export const STYLE_VOCAB = [
  'minimalist',
  'minimalism',
  'streetwear',
  'bohemian',
  'boho',
  'vintage',
  'contemporary',
  'classic',
  'edgy',
  'romantic',
  'avant-garde',
  'avantgarde',
  'sustainable',
  'couture',
  'chic',
  'elegant',
  'eclectic',
  'luxury',
];

export const FABRIC_VOCAB = [
  'linen',
  'cotton',
  'silk',
  'wool',
  'denim',
  'velvet',
  'chiffon',
  'satin',
  'leather',
  'polyester',
  'organza',
  'tulle',
  'khadi',
  'georgette',
];

export const COLOR_VOCAB = [
  'beige',
  'black',
  'white',
  'red',
  'blue',
  'green',
  'yellow',
  'pink',
  'purple',
  'gold',
  'silver',
  'ivory',
  'navy',
  'maroon',
  'pastel',
  'neutral',
  'earthy',
  'emerald',
  'burgundy',
];

export const OCCASION_VOCAB = [
  'bridal',
  'wedding',
  'festive',
  'casual',
  'formal',
  'party',
  'cocktail',
  'red carpet',
  'black tie',
  'everyday',
];

export const SEASON_VOCAB = ['spring', 'summer', 'autumn', 'fall', 'winter', 'resort', 'monsoon'];

export const PATTERN_VOCAB = [
  'embroidery',
  'embroidered',
  'floral',
  'striped',
  'stripes',
  'polka dot',
  'checkered',
  'printed',
  'solid',
  'embellished',
  'sequined',
  'lace',
];

export const FASHION_CATEGORY_VOCAB = [
  'bridal wear',
  'streetwear',
  'formal wear',
  'casualwear',
  'activewear',
  'eveningwear',
  'menswear',
  'womenswear',
  'kidswear',
];

/** Terms implying "the user is looking for people," not content — routes the search to the Designers category. */
export const DESIGNER_ROLE_VOCAB = [
  'designer',
  'designers',
  'illustrator',
  'illustrators',
  'stylist',
  'stylists',
  'tailor',
  'tailors',
  'pattern maker',
  'pattern makers',
];

/** A small city gazetteer for the "in <city>" location heuristic. Not exhaustive — falls through to remainingQuery if unrecognized. */
export const CITY_VOCAB = [
  'delhi',
  'new delhi',
  'mumbai',
  'bangalore',
  'bengaluru',
  'chennai',
  'kolkata',
  'hyderabad',
  'pune',
  'ahmedabad',
  'jaipur',
  'surat',
  'new york',
  'london',
  'paris',
  'milan',
  'tokyo',
];
