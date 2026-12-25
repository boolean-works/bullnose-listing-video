/** Everything the video is made from. Pure data: the same types run in the browser, on the server and in tests. */

export type Room = "exterior" | "living" | "kitchen" | "dining" | "bedroom" | "bathroom" | "outdoor" | "pool" | "area" | "other"

export interface PhotoCredit {
  /** Photographer's name as shown on the photo page. */
  name: string
  /** Photographer's profile. */
  profile: string
  /** The photo's own page, where the licence and credit were checked. */
  page: string
}

export interface Photo {
  id: string
  /** Full size, used for rendering. */
  src: string
  /** Smaller copies for the live preview and thumbnails. Fall back to `src`. */
  preview?: string
  thumb?: string
  room: Room
  alt: string
  width: number
  height: number
  /** Where the interest is, 0..1 from the top-left. The pan drifts towards it and crops keep it in frame. */
  focus: { x: number; y: number }
  credit?: PhotoCredit
}

export type Price =
  | { kind: "offers-over"; amount: number }
  | { kind: "fixed"; amount: number }
  | { kind: "range"; amount: number; to: number }
  | { kind: "auction"; label: string }
  | { kind: "contact" }

export interface Feature {
  /** A short fact, written the way it would appear on screen. */
  text: string
  /** The room it belongs to, so the scene can show the right photo. */
  room?: Room
}

export interface Agent {
  name: string
  phone: string
  email: string
}

export interface Brand {
  agency: string
  /** Main colour: end card and caption accents. */
  colour: string
  /** Text colour on top of `colour`. */
  onColour: string
  /** Second colour for price and spec chips. */
  accent: string
}

export interface Listing {
  id: string
  kind: "house" | "apartment" | "townhouse"
  suburb: string
  state: string
  price: Price
  beds: number
  baths: number
  cars: number
  /** Block size in square metres, if it has one. */
  land?: number
  features: Feature[]
  photos: Photo[]
  agent: Agent
  brand: Brand
  /** e.g. "Sat 9 Jan, 10:00 to 10:30". Shown as written. */
  inspection?: string
  /** True for the built-in sample: the end card then says the agency and home are fictional. */
  sample?: boolean
}

export type SceneKind = "hook" | "feature" | "photo" | "specs" | "price" | "inspect"

export interface Scene {
  kind: SceneKind
  photoId: string
  caption: string
  seconds: number
}

export interface Script {
  scenes: Scene[]
  /** How long the end card stays up. */
  endSeconds: number
  source: "template" | "claude"
}

export type Aspect = "9:16" | "1:1" | "16:9"
