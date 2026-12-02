// Initial content, used until you save something in /admin (then KV takes over).
// This file is PUBLIC (it lives in the repo). Never put the real address,
// Wi-Fi password, door code or phone numbers here — enter those in /admin.

export const SEED = {
  public: {
    brand: { name: 'Coldham Manor', suffix: 'BnB' },
    listing: {
      title: 'The Coldham Manor BnB',
      type: 'Guest room',
      stars: 5,
      starsNote: 'self-awarded',
      areaLine: 'New High Street, Headington, Oxford · a few doors from the Shark 🦈',
      mapUrl: 'https://www.google.com/maps/search/?api=1&query=Headington+Shark%2C+New+High+Street%2C+Oxford',
      hostedBy: 'The Coldhams',
      hostBlurb: 'Superhosts since forever · Response time: usually within one cup of tea',
      demandLine: 'In high demand: 3 other relatives are looking at this room right now.',
      intro:
        'A cosy guest room in a family home in Headington, a short bus ride from the dreaming spires. ' +
        'Fresh sheets, good Wi-Fi, a garden view, a coffee machine downstairs and two small humans included at no extra charge.',
      priceWas: '£450',
      priceNow: '£0',
      priceUnit: 'per night',
      priceNote: 'Bring wine 🍷',
      perks: [
        'Free cancellation',
        'No prepayment needed',
      ],
      highlights: [
        { icon: '📶', text: 'Good Wi-Fi' },
        { icon: '🌳', text: 'Garden view' },
        { icon: '🔥', text: 'Heating' },
        { icon: '☕', text: 'Coffee machine' },
        { icon: '🍪', text: 'Biscuits' },
        { icon: '🚗', text: 'Parking on request' },
        { icon: '👶', text: 'Free cot' },
        { icon: '🦈', text: 'Shark view (nearby)' },
      ],
      funFact: {
        title: "Fun fact: you're staying next to a shark 🦈",
        text:
          'Since August 1986 a giant fibreglass shark has been nose-diving into the roof of 2 New High Street, a few doors down. ' +
          'It is officially called "Untitled 1986", the council spent years trying to get rid of it, and it turned 40 this year. ' +
          "Go and say hello. It doesn't bite.",
        linkText: 'Read the whole saga on Wikipedia',
        url: 'https://en.wikipedia.org/wiki/Headington_Shark',
      },
      photos: [
        { src: '/img/room-1.jpg', alt: 'The guest room: luggage racks, coat stand and a large wall clock' },
        { src: '/img/room-2.jpg', alt: 'The guest room: bed with a starry duvet, window onto the garden' },
        { src: '/img/coffee.jpg', alt: 'The self-serve bean-to-cup coffee machine in the kitchen' },
      ],
    },

    room: {
      name: 'Superior Room with Garden View',
      summary: 'Comfy bed · Shared bathroom · Garden view',
      features: [
        { icon: '🛏️', title: 'A comfy bed with fresh sheets', text: "Washed fresh for every guest, so you're the only one who's slept in them." },
        { icon: '🛁', title: 'Shared bathroom and toilet', text: 'Shared with our resident small humans. Expect bath toys, and lock the door.' },
        { icon: '🔥', title: 'Heating', text: "Fully working, and the radiator is yours to adjust. You'll want it (see Nitzan's review)." },
        { icon: '📶', title: 'Good Wi-Fi', text: 'Strong enough for work calls. Network and password are in the 🔒 Guest Details.' },
        { icon: '🪟', title: 'Curtains and a garden view', text: 'Wildlife sightings are free. Gerald the squirrel visits regularly.' },
        { icon: '🧳', title: 'Room for your stuff', text: 'Two luggage racks, a coat stand, a chest of drawers, a bedside lamp and a mirror.' },
        {
          icon: '🔊',
          title: 'Free 3am wake-up call',
          text:
            "A kid may occasionally scream through a nightmare. It isn't a ghost, it isn't an emergency, and you can go back to sleep. " +
            "Earplugs not provided. We don't have any either, and we've made our peace with that.",
        },
        { icon: '🍷', title: 'Always free', text: 'The accommodation is always free, but good wine is always appreciated.' },
      ],
      extras: [
        { icon: '👶', title: 'Baby cot on request', price: 'FREE' },
        { icon: '➕', title: 'Extra mattress if needed', price: 'FREE' },
        { icon: '🚗', title: 'Parking spot (arrange ahead)', price: 'FREE' },
      ],
    },

    houseInfo: [
      {
        icon: '🚌',
        title: 'Getting here',
        text:
          "From Oxford railway station a taxi takes about 15–20 minutes. Or head into the city centre and catch a bus up to Headington. " +
          'Buses run all day between the city centre and Headington shops on London Road. The 8 is the regular one, and the 400 Park & Ride also runs this way. ' +
          'Tap on with a contactless card, then walk round the corner to us.',
      },
      { icon: '🚗', title: 'Parking', text: 'A parking spot can be arranged ahead of time. Just say so when you request your dates.' },
      {
        icon: '🔑',
        title: 'Arriving',
        text: 'Tell us roughly when you will arrive. The full address and Wi-Fi details are in the 🔒 Guest Details box (you need the guest code we sent you).',
      },
      { icon: '👟', title: 'Shoes off at the door', text: 'The floors thank you, and so does the person who hoovers.' },
      {
        icon: '☕',
        title: 'Tea and coffee',
        text: "There's a self-serve coffee machine in the kitchen and a selection of teas and biscuits. Help yourself. This is England, and refusing a cuppa is a diplomatic incident. 🍪",
      },
      {
        icon: '🗑️',
        title: 'Bins',
        text:
          'Oxford takes its rubbish seriously. There are separate bins for general waste, recycling and food waste. ' +
          'Not sure what goes where? Ask us before you drop it in. Getting it wrong is the only way to lose your 10/10.',
      },
      {
        icon: '🛏️',
        title: 'Checkout',
        text: "Strip the bed (sheets in a pile is perfect) and leave the key behind. No fixed time, just tell us when you're heading off.",
      },
      { icon: '🧥', title: 'Packing tip', text: 'Bring a jumper. Oxford is colder than you think. Source: Nitzan.' },
    ],

    guide: {
      intro: 'A short list of the places we actually send people. For tailored recommendations, just ask us. We have opinions.',
      categories: [
        {
          name: 'On our doorstep',
          icon: '📍',
          items: [
            {
              name: 'The Britannia Inn',
              tag: 'Pub',
              distance: '2 min walk',
              text: 'Our local, and a genuinely lovely pub. Classic pub food, a beer garden, and a building that has been an inn since 1828.',
              url: 'https://www.emberinns.co.uk/nationalsearch/southeast/the-britannia-inn-headington/',
            },
            {
              name: 'Broche Coffee',
              tag: 'Coffee & pastries',
              distance: '2 min walk',
              text: 'Great coffee and pastries, up the road on London Road. Guests who come back from a morning walk carrying pastries for the hosts get a permanent 10/10 review. 🥐',
              url: '',
            },
            {
              name: 'Waitrose',
              tag: 'Supermarket',
              distance: 'Very close',
              text: 'Our supermarket of choice, because we are posh. Other supermarkets are available nearby for the less refined.',
              url: '',
            },
            { name: 'Boots', tag: 'Pharmacy', distance: 'Very close', text: "Just down the road, for anything you forgot to pack.", url: '' },
            {
              name: 'The Headington Shark',
              tag: 'Landmark',
              distance: 'A few doors down',
              text: 'A shark crashing into a house. Obligatory photo stop.',
              url: 'https://en.wikipedia.org/wiki/Headington_Shark',
            },
            {
              name: 'Bury Knowle Park',
              tag: 'Park',
              distance: 'Short walk',
              text: "Headington's park on London Road. Good for a stroll, a playground for the kids, and somewhere to eat your Broche pastry.",
              url: '',
            },
          ],
        },
        {
          name: 'First time in Oxford?',
          icon: '🎓',
          items: [
            {
              name: 'Take a guided walking tour',
              tag: 'Our top tip',
              distance: 'City centre',
              text: 'The best way into the colleges and the stories behind them. Book one for your first morning and the rest of the trip makes more sense.',
              url: 'https://www.experienceoxfordshire.org/',
            },
            {
              name: 'Radcliffe Camera and the Bodleian',
              tag: 'Sightseeing',
              distance: 'City centre',
              text: 'The postcard view. Library tours run inside the Bodleian. Book ahead, because they sell out.',
              url: 'https://visit.bodleian.ox.ac.uk/',
            },
            {
              name: 'Ashmolean Museum',
              tag: 'Museum · free',
              distance: 'City centre',
              text: "Britain's oldest public museum, free to enter. The rooftop café is a good way to finish.",
              url: 'https://www.ashmolean.org/',
            },
            {
              name: 'Pitt Rivers Museum',
              tag: 'Museum · free',
              distance: 'City centre',
              text: 'A wonderfully strange collection, accessed through the Natural History Museum (also free, and has dinosaurs).',
              url: 'https://www.prm.ox.ac.uk/',
            },
            {
              name: 'The Covered Market',
              tag: 'Food & shops',
              distance: 'City centre',
              text: 'Independent food stalls and shops off the High Street. Good for lunch and for presents to take home.',
              url: '',
            },
          ],
        },
        {
          name: 'Walks & green space',
          icon: '🌿',
          items: [
            {
              name: 'Port Meadow',
              tag: 'Walk',
              distance: 'North-west Oxford',
              text: 'Huge open meadow by the Thames with horses, cows and big skies. Walk up to the pubs along the river.',
              url: '',
            },
            {
              name: 'University Parks & Christ Church Meadow',
              tag: 'Walk',
              distance: 'City centre',
              text: 'Two classic green escapes in the middle of town. Christ Church Meadow runs down to the river.',
              url: '',
            },
          ],
        },
        {
          name: 'Practical tips',
          icon: '💡',
          items: [
            { name: 'Avoid Cornmarket at noon', tag: 'Survival', distance: '', text: 'Tour groups, shoppers and selfie sticks. Use the side streets.', url: '' },
            { name: 'Pay on the bus by card', tag: 'Transport', distance: '', text: 'Tap a contactless card or phone when you get on. No cash faff.', url: '' },
            {
              name: 'Check college opening times',
              tag: 'Sightseeing',
              distance: '',
              text: 'Colleges close to visitors without warning (exams, events, Tuesdays, vibes). Check online before you walk over.',
              url: '',
            },
          ],
        },
      ],
    },

    contact: {
      intro: 'WhatsApp is the fastest way to reach us. Our UK numbers are in the 🔒 Guest Details.',
      ctaTitle: 'For enquiries and bookings, WhatsApp us today!',
      ctaText: 'We reply faster than the Oxford Tube. No booking fees, no small print, no judgement.',
      hosts: [
        { name: 'Guy', whatsapp: '' },
        { name: 'Yael', whatsapp: '' },
      ],
      requestTemplate: "Hi Coldhams! 👋 I'd love to stay at Coldham Manor from {from} to {to} ({nights}). Is the room free? I'll bring wine 🍷",
      generalTemplate: "Hi Coldhams! 👋 I'd love to come and stay at Coldham Manor. Which dates work for you? 🍷",
      emergency: [
        { icon: '🚨', title: 'Emergency', text: 'Call 999 (police, fire, ambulance).' },
        { icon: '🩺', title: 'Urgent but not an emergency', text: 'NHS 111, by phone or at 111.nhs.uk.' },
        { icon: '🏥', title: 'Nearest A&E', text: 'John Radcliffe Hospital, Headley Way, Headington. Very close by.' },
      ],
    },
  },

  // Shown only after a guest enters the guest code. Fill these in via /admin.
  private: {
    address: '',
    wifiNetwork: '',
    wifiPassword: '',
    phones: [
      { name: 'Guy', number: '' },
      { name: 'Yael', number: '' },
    ],
    // Anything else for guests only, e.g. { label: 'Door code', value: '1234' }
    extras: [],
  },

  // date (YYYY-MM-DD) -> { status: 'booked' | 'unavailable', label }
  // Any date not listed is available.
  calendar: {
    '2026-12-08': { status: 'unavailable', label: 'Unavailable: Host recovering from bin day' },
  },

  reviews: {
    categories: [
      { label: 'Cleanliness', score: 9.5 },
      { label: 'Wi-Fi', score: 9.3 },
      { label: 'Hospitality', score: 9.8 },
      { label: 'Tea Quality', score: 9.6 },
      { label: 'Biscuit Supply', score: 9.1 },
      { label: 'Temperature (per Nitzan)', score: 4.1 },
    ],
    items: [
      {
        name: 'Nitzan',
        tag: 'Family',
        avatar: '👩',
        stay: '14 nights',
        score: 9.2,
        title: 'Exceptional, apart from the weather',
        liked:
          'Two lovely weeks hanging out with the kids, plus a private tour from Yael, whose student card got me into all the fancy places. I felt like a professor.',
        disliked:
          'It was cold. Toooo cold. I asked the hosts to move Oxford somewhere warmer for my next visit. They say this is "outside their control."',
      },
      {
        name: 'Gerald',
        tag: 'Garden squirrel',
        avatar: '🐿️',
        stay: 'Lifetime resident',
        score: 10,
        title: 'Great views, into the room',
        liked: "Lovely guests. The window gives a clear view of everyone's breakfast.",
        disliked: 'Never once invited in.',
      },
      {
        name: 'Anonymous business traveller',
        tag: 'Solo traveller',
        avatar: '🧑‍💼',
        stay: '1 night',
        score: 8.8,
        title: 'Punctual wake-up service',
        liked: 'The 3am wake-up call was more reliable than the Oxford Tube. Brilliant coffee machine.',
        disliked: 'I took my shoes off at the door and forgot them there the next morning. Got as far as the bus stop.',
      },
    ],
  },
};
