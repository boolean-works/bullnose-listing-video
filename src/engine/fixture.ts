import type { Listing, Photo, Room } from "./types"

/** A listing for tests only. */
const photo = (id: string, room: Room): Photo => ({ id, room, src: `/p/${id}.jpg`, alt: id, width: 2000, height: 1333, focus: { x: 0.5, y: 0.5 } })

export const FIXTURE: Listing = {
  id: "t",
  kind: "house",
  suburb: "Testville",
  state: "WA",
  price: { kind: "offers-over", amount: 1150000 },
  beds: 4,
  baths: 2,
  cars: 2,
  land: 612,
  features: [
    { text: "900 m to the beach" },
    { text: "Stone island bench and butler's pantry" },
    { text: "Below-ground pool with glass fencing" },
    { text: "Main suite with walk-in robe" },
    { text: "Ducted reverse-cycle air" },
    { text: "Alfresco with ceiling fans" },
    { text: "Solar panels, 6.6 kW" },
  ],
  photos: [photo("ext", "exterior"), photo("liv", "living"), photo("kit", "kitchen"), photo("bed", "bedroom"), photo("pool", "pool"), photo("alf", "outdoor"), photo("bath", "bathroom")],
  agent: { name: "Sam Example", phone: "0491 570 006", email: "sam@example.com" },
  brand: { agency: "Example Property", colour: "#123456", onColour: "#ffffff", accent: "#f4c95d" },
  inspection: "Sat 9 Jan, 10:00 to 10:30",
}

