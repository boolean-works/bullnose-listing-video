import type { Listing, Photo, PhotoCredit, Room } from "@/engine/types"

/**
 * The sample listing. Ashdown & Pell Property, Imogen Varley and this home are fictional (names checked
 * 24 Dec 2026). The photos are real Pexels photos of a coastal villa whose location isn't given; each photo page
 * and credit was checked on 24 Dec 2026. They are shown as supplied: cropped and panned, never altered.
 */
const KEEGAN: Omit<PhotoCredit, "page"> = { name: "Keegan Checks", profile: "https://www.pexels.com/@keeganjchecks/" }
const RACHEL: Omit<PhotoCredit, "page"> = { name: "Rachel Claire", profile: "https://www.pexels.com/@rachel-claire/" }

function photo(id: string, room: Room, alt: string, size: [number, number], focus: [number, number], who: Omit<PhotoCredit, "page">, page: string): Photo {
  return {
    id,
    src: `/photos/${id}.jpg`,
    preview: `/photos/preview/${id}.jpg`,
    thumb: `/photos/thumb/${id}.jpg`,
    room,
    alt,
    width: size[0],
    height: size[1],
    focus: { x: focus[0], y: focus[1] },
    credit: { ...who, page },
  }
}

export const PHOTOS: Photo[] = [
  photo("pool-side", "exterior", "The house from the pool side, with the lawn", [2880, 1919], [0.42, 0.55], KEEGAN, "https://www.pexels.com/photo/white-concrete-house-near-green-trees-under-blue-sky-12715456/"),
  photo("living", "living", "Living room opening to the ocean", [2880, 1921], [0.42, 0.5], KEEGAN, "https://www.pexels.com/photo/interior-of-a-room-in-a-house-with-a-view-of-sea-12715501/"),
  photo("kitchen", "kitchen", "Kitchen with a timber island bench", [2880, 1920], [0.5, 0.55], KEEGAN, "https://www.pexels.com/photo/brown-wooden-tabletop-near-kitchen-sink-12715592/"),
  photo("dining", "dining", "Dining area beside the stairs", [2880, 1921], [0.6, 0.5], KEEGAN, "https://www.pexels.com/photo/dining-table-inside-a-modern-style-room-12715463/"),
  photo("main-bedroom", "bedroom", "Main bedroom", [2880, 1920], [0.35, 0.55], KEEGAN, "https://www.pexels.com/photo/wooden-carved-bed-with-white-canopy-and-rugs-in-a-bedroom-12715595/"),
  photo("second-bedroom", "bedroom", "Second bedroom with twin beds", [2592, 1728], [0.5, 0.6], RACHEL, "https://www.pexels.com/photo/separate-beds-in-bedroom-in-sunlight-4992487/"),
  photo("bathroom", "bathroom", "Bathroom with timber vanity", [1728, 2592], [0.5, 0.5], RACHEL, "https://www.pexels.com/photo/interior-of-modern-light-bathroom-4992466/"),
  photo("alfresco", "pool", "Infinity pool and terrace facing the ocean", [2880, 1921], [0.45, 0.5], KEEGAN, "https://www.pexels.com/photo/patio-of-a-house-with-a-swimming-pool-on-seashore-12715502/"),
  photo("verandah", "outdoor", "Covered verandah along the pool", [2880, 1921], [0.38, 0.5], KEEGAN, "https://www.pexels.com/photo/white-and-brown-wooden-house-near-swimming-pool-12715498/"),
]

export const SAMPLE: Listing = {
  id: "sample",
  sample: true,
  kind: "house",
  suburb: "City Beach",
  state: "WA",
  price: { kind: "offers-over", amount: 3450000 },
  beds: 4,
  baths: 3,
  cars: 2,
  land: 809,
  features: [
    { text: "700 m to the beach", room: "area" },
    { text: "Ocean views from the living room", room: "living" },
    { text: "Infinity-edge pool facing the ocean", room: "pool" },
    { text: "Kitchen with a timber island bench", room: "kitchen" },
    { text: "Main suite with ensuite and walk-in robe", room: "bedroom" },
    { text: "Covered verandah along the pool", room: "outdoor" },
    { text: "Ducted reverse-cycle air conditioning" },
  ],
  photos: PHOTOS,
  agent: { name: "Imogen Varley", phone: "0491 576 398", email: "imogen@example.com" },
  brand: { agency: "Ashdown & Pell Property", colour: "#1f4d3a", onColour: "#ffffff", accent: "#f2c14e" },
  inspection: "Sat 9 Jan, 11:00 to 11:30",
}
