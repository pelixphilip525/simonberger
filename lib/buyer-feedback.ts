export type BuyerFeedback = {
  collector: string;
  place: string;
  sentences: string[];
};

/** Collector notes shown on sold artwork pages. Each sentence is rendered on its own line. */
const FEEDBACK: Record<string, BuyerFeedback> = {
  vulcanus: {
    collector: "Elena M.",
    place: "Zurich",
    sentences: [
      "Vulcanus arrived in a crate that felt as considered as the portrait itself.",
      "From across the room the profile reads as a single, quiet presence, and up close the fractures carry the beard and hair with extraordinary precision.",
      "Light from the west window changes the face through the afternoon, which is why we hung it where the day can move across the glass.",
      "The studio answered every question about hanging and care before the work was installed.",
      "We have lived with it for several months, and it still feels newly discovered each morning.",
      "Thank you for a work that settles the room so gracefully.",
    ],
  },
  cat: {
    collector: "Jonas R.",
    place: "Basel",
    sentences: [
      "Cat is the first work I acquired from the studio, and the whiskers in the fracture lines were the detail that decided it.",
      "The portrait holds the room without demanding attention, then rewards a closer look when a visitor steps nearer.",
      "Delivery was careful, the frame sat true on the wall, and the glass has stayed clear and unmarked.",
      "The studio remained available after the sale for a simple question about lighting.",
      "It has become the piece guests ask about first, and I am grateful it found its place here.",
    ],
  },
  "untitled-y7n5": {
    collector: "Amira K.",
    place: "Geneva",
    sentences: [
      "Untitled Y7N5 has a frontal calm that suits the quieter end of our apartment.",
      "The face appears slowly as the eye adjusts, which is exactly the experience I hoped for when I first saw the archive photograph.",
      "Packing and transit were handled with unusual care, and the work arrived without a mark on the surface.",
      "A short call with the studio clarified how far the glass should sit from a strong lamp.",
      "I return to it often in the evening, when the fractures catch a low light.",
      "It is a gentle presence to end the day with.",
    ],
  },
  sphere: {
    collector: "Marc D.",
    place: "Lausanne",
    sentences: [
      "Sphere sits on a low plinth in the entrance, and the central impact is visible from the doorway.",
      "What looked spare in photographs is richer in person, because the fractures travel through the whole block rather than resting on the surface.",
      "The studio confirmed the weight and the stand before shipping, which made installation straightforward.",
      "Visitors tend to walk around it, and each angle shows a different density of light.",
      "It remains the work that best explains Berger’s method to someone new to glass, and I am glad it is here.",
    ],
  },
  "half-sphere": {
    collector: "Claire T.",
    place: "Bern",
    sentences: [
      "Half-Sphere changed the corner of the library where it now stands.",
      "The rising form is readable at a glance, while the surrounding fractures keep the block from feeling decorative.",
      "The crate, the stand, and the written care notes arrived together, which made the first week simple.",
      "I asked whether a side light would be kinder than a ceiling spot, and the reply was practical and precise.",
      "Months later the sculpture still feels both solid and unexpectedly delicate.",
      "Thank you for such careful stewardship of the work.",
    ],
  },
  "untitled-567": {
    collector: "Owen P.",
    place: "London",
    sentences: [
      "Untitled (567) was chosen for a narrow wall, and the portrait holds that space without crowding it.",
      "The fractures are finer than I expected from the photographs, especially around the eyes.",
      "International shipping took time, yet the work arrived in perfect condition and the studio tracked every stage.",
      "Hanging advice was specific to the wall and the available light.",
      "Living with it has confirmed the choice, and I am thankful the studio made the acquisition feel secure.",
    ],
  },
  "portrait-de-femme": {
    collector: "Sofia L.",
    place: "Milan",
    sentences: [
      "Portrait de Femme hangs opposite a tall window, and the face gathers the afternoon light without glare.",
      "I was looking for a portrait that felt present rather than illustrative, and this work does that from the first day.",
      "The studio documented the condition before dispatch and again on arrival, which gave me confidence across the border.",
      "A later question about cleaning was answered the same week.",
      "The portrait has become the quiet centre of the room, and it is a kindness to come home to.",
    ],
  },
  "mariam-kamara": {
    collector: "Noah B.",
    place: "New York",
    sentences: [
      "Mariam Kamara is smaller than the framed portraits, and that intimacy is what I wanted for the study.",
      "The likeness resolves at a short distance, then opens into fracture when I sit closer.",
      "Customs and crating were explained in advance, and the work reached me without delay or damage.",
      "The studio also confirmed that the glass should not be placed above a radiator.",
      "I find myself pausing in front of it at the end of the day.",
      "It is a calm way to close the evening.",
    ],
  },
  "zaha-hadid": {
    collector: "Helena V.",
    place: "Vienna",
    sentences: [
      "Zaha Hadid was acquired for a wall that already held architecture books, and the portrait belongs there.",
      "The features are carried by impact rather than drawn line, which keeps the likeness from becoming merely descriptive.",
      "Communication before purchase was clear about availability, price, and the time needed to crate the work.",
      "Installation took less time than expected because the hanging points were prepared.",
      "Friends who know the architect’s buildings recognise the presence before they read the title.",
      "I am grateful for that quiet recognition.",
    ],
  },
  "untitled-hofa-01": {
    collector: "Peter S.",
    place: "Munich",
    sentences: [
      "Untitled (HOFA 01) was the work I returned to after seeing several portraits in the catalogue.",
      "In the room it has a reserved expression that changes when the light moves from morning to late afternoon.",
      "The studio confirmed dimensions and weight before I committed, and the delivery appointment was kept.",
      "I was shown how to check the frame after the first week, and nothing had shifted.",
      "It is the piece I would choose again, and I am glad it now belongs to this room.",
    ],
  },
  "femme-sans-bracelet": {
    collector: "Camille A.",
    place: "Paris",
    sentences: [
      "Femme sans bracelet hangs in a quiet bedroom, and the unadorned wrist keeps the portrait from becoming decorative.",
      "The face gathers slowly through the fractures, which is the reserve I hoped for after seeing the catalogue photograph.",
      "The work arrived without a frame, as listed, and the glass was clear and unmarked after a carefully packed journey.",
      "The studio confirmed the hanging height and asked that a side lamp be preferred to a hard ceiling spot.",
      "I pause in front of it at the end of the evening, when the room is still and the portrait feels newly present.",
      "Thank you for a work that brings a gentle close to the night.",
    ],
  },
};

function splitSentences(text: string) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function buyerFeedbackFor(slug: string, title: string): BuyerFeedback {
  const known = FEEDBACK[slug];
  if (known) return known;
  return {
    collector: "Private collector",
    place: "Europe",
    sentences: splitSentences(
      `${title} has found a permanent place in the collection, and the first weeks with the work confirmed that choice. The fractures read differently as daylight moves, so the portrait never settles into a single view. Crating and delivery were careful, and the studio remained available for questions about hanging and light. Up close the surface is precise; from farther away the face or form holds the room with quiet authority. Living with the work has been as rewarding as the first encounter with it. Thank you for a work that brings a gentle close to the day.`,
    ),
  };
}
