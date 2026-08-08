/**
 * The "Choose a cover" gallery in `CoverImageModal` — LinkedIn's cover
 * picker, but with a curated fashion-platform set instead of generic stock
 * photography. Every id below was checked live (HTTP 200) against the
 * Unsplash CDN and visually reviewed for theme fit before inclusion — this
 * is a deliberately short, curated list, not an arbitrary API pull.
 */
export type CoverGalleryTheme =
  | 'Fashion'
  | 'Floral'
  | 'Neutral textures'
  | 'Minimal'
  | 'Editorial'
  | 'Luxury fabrics'
  | 'Creative workspace'
  | 'Modern abstract';

export interface CoverGalleryImage {
  id: string;
  theme: CoverGalleryTheme;
  alt: string;
}

export const COVER_GALLERY_IMAGES: CoverGalleryImage[] = [
  // Fashion
  { id: '1509631179647-0177331693ae', theme: 'Fashion', alt: 'Model in a striped skirt with a red bag' },
  { id: '1503342217505-b0a15ec3261c', theme: 'Fashion', alt: 'Streetwear look against a pink wall' },
  { id: '1544441893-675973e31985', theme: 'Fashion', alt: 'Flat lay of jeans and white sneakers' },
  { id: '1550246140-29f40b909e5a', theme: 'Fashion', alt: 'Street style portrait against an orange wall' },
  // Floral
  { id: '1490750967868-88aa4486c946', theme: 'Floral', alt: 'Yellow wildflowers against a blue sky' },
  { id: '1487530811176-3780de880c2d', theme: 'Floral', alt: 'Close-up of an elegant floral bouquet' },
  // Neutral textures
  { id: '1550684376-efcbd6e3f031', theme: 'Neutral textures', alt: 'Dark textured paper surface' },
  { id: '1618221469555-7f3ad97540d6', theme: 'Neutral textures', alt: 'Neutral-toned living room interior' },
  // Minimal
  { id: '1518895949257-7621c3c786d7', theme: 'Minimal', alt: 'Single plant against a dusty pink wall' },
  { id: '1533090161767-e6ffed986c88', theme: 'Minimal', alt: 'Minimal wall clock beside a plant' },
  { id: '1523381210434-271e8be1f52b', theme: 'Minimal', alt: 'Sage green shirts on hangers' },
  // Editorial
  { id: '1560243563-062bfc001d68', theme: 'Editorial', alt: 'Denim jeans on a retail display rack' },
  { id: '1596755094514-f87e34085b2c', theme: 'Editorial', alt: 'Denim shirt flat lay on grey' },
  // Luxury fabrics
  { id: '1585487000160-6ebcfceb0d03', theme: 'Luxury fabrics', alt: 'Burgundy corduroy fabric close-up' },
  { id: '1621786030484-4c855eed6974', theme: 'Luxury fabrics', alt: 'Soft pink textured fabric close-up' },
  { id: '1567016432779-094069958ea5', theme: 'Luxury fabrics', alt: 'Terracotta velvet sofa with a knit throw' },
  // Creative workspace
  { id: '1524758631624-e2822e304c36', theme: 'Creative workspace', alt: 'Bright studio lounge with soft seating' },
  { id: '1493106641515-6b5631de4bb9', theme: 'Creative workspace', alt: 'Hands shaping clay on a pottery wheel' },
  // Modern abstract
  { id: '1465101162946-4377e57745c3', theme: 'Modern abstract', alt: 'Abstract night sky and stars' },
  { id: '1620641788421-7a1c342ea42e', theme: 'Modern abstract', alt: 'Abstract purple and pink gradient wave' },
];

/** Wide banner crop for the gallery's full-resolution source (matches the editor's own 3:1 frame). */
export function coverGalleryFullUrl(id: string): string {
  return `https://images.unsplash.com/photo-${id}?w=1600&h=533&fit=crop&q=80&auto=format`;
}

/** Small crop for the picker grid — same 3:1 framing at thumbnail size. */
export function coverGalleryThumbUrl(id: string): string {
  return `https://images.unsplash.com/photo-${id}?w=400&h=133&fit=crop&q=70&auto=format`;
}
