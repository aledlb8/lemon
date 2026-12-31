export const POSTCARDS = [
  {
    id: "06569",
    title: "Cliffs of Sorrento",
    alt: "Small boats below the ochre cliffs at Sorrento",
  },
  { id: "06475", title: "Lemon grove", alt: "A sunlit path through rows of lemon trees" },
  { id: "06432", title: "Marina Grande", alt: "Fishing boats moored beside the houses of Capri" },
  {
    id: "06435",
    title: "Blue Grotto",
    alt: "A rowboat near the illuminated entrance of a sea cave",
  },
  { id: "06431", title: "Across the bay", alt: "A pine overlooking the bay and a distant volcano" },
  {
    id: "06479",
    title: "Lake at dusk",
    alt: "Pink light over the mountains reflected in a still lake",
  },
] as const

export type Postcard = (typeof POSTCARDS)[number]

export function postcardSrc(id: Postcard["id"]) {
  return `/postcards/${id}.webp`
}
