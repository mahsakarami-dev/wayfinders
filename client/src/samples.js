const SAMPLES = [
  {
    label: "St. Petersburg → Appleton, 3 days, 1 person, $1,200 (easy)",
    query: "Please devise a travel plan that starts from St. Petersburg and heads to Appleton, taking place across 3 days from March 19th to March 21st, 2022. This itinerary is for an individual, with a budget allocated at $1,200.",
    origin: "St. Petersburg",
    destination: "Appleton",
    startDate: "2022-03-19",
    days: 3,
    people: 1,
    budget: 1200
  },
  {
    label: "Denver → Appleton, 3 days, 1 person, $1,800 (easy)",
    query: "Could you arrange a travel plan for me starting from Denver and going to Appleton for 3 days, specifically from March 4th to March 6th, 2022? I'm traveling alone and I have a budget of $1,800 for this trip.",
    origin: "Denver",
    destination: "Appleton",
    startDate: "2022-03-04",
    days: 3,
    people: 1,
    budget: 1800
  },
  {
    label: "St. Louis → Washington, 3 days, 1 person, $1,500 (easy)",
    query: "Can you help draft a 3-day travel plan, starting on March 1st, 2022 and ending on March 3rd, 2022, for one person departing from St. Louis and heading to Washington with a budget of $1,500?",
    origin: "St. Louis",
    destination: "Washington",
    startDate: "2022-03-01",
    days: 3,
    people: 1,
    budget: 1500
  },
  {
    label: "Providence → Orlando, 3 days, 1 person, $1,800 (easy)",
    query: "Could you assist with a 3-day travel itinerary starting from Providence to Orlando, with a visit planned to only one city? The travel dates are from March 24th to March 26th, 2022, and the budget for the trip should not exceed $1,800.",
    origin: "Providence",
    destination: "Orlando",
    startDate: "2022-03-24",
    days: 3,
    people: 1,
    budget: 1800
  },
  {
    label: "New York → Reno, 3 days, 4 people, $11,300 (medium)",
    query: "Could you construct a 3-day travel plan, starting in New York and ending in Reno, for 4 people, including children under 10, from March 14th to March 16th, 2022? Our budget for this trip is set at $11,300. We require accommodations suitable for children under 10.",
    origin: "New York",
    destination: "Reno",
    startDate: "2022-03-14",
    days: 3,
    people: 4,
    budget: 11300,
    constraints: {
      houseRule: "children under 10"
    }
  },
  {
    label: "Salt Lake City → Twin Falls, 3 days, 2 people, $1,600 (medium)",
    query: "Can you help me put together a 3-day travel plan for 2 people, departing from Salt Lake City and heading to Twin Falls, taking place from March 25th to March 27th, 2022? Our budget is $1,600. Regarding dining options, we are interested in enjoying both Chinese and Mexican meals.",
    origin: "Salt Lake City",
    destination: "Twin Falls",
    startDate: "2022-03-25",
    days: 3,
    people: 2,
    budget: 1600,
    constraints: {
      cuisines: [
        "Chinese",
        "Mexican"
      ]
    }
  },
  {
    label: "Atlanta → Chicago, 3 days, 2 people, $1,900 (medium)",
    query: "I need assistance with organizing a 3-day trip for two people from Atlanta to Chicago, visiting just one city at the destination. The journey starts on March 24th and ends on March 26th, 2022. The revised budget for this trip is $1,900. We require accommodations that will provide us with entire rooms for our stay. Could you please help with this?",
    origin: "Atlanta",
    destination: "Chicago",
    startDate: "2022-03-24",
    days: 3,
    people: 2,
    budget: 1900,
    constraints: {
      roomType: "entire room"
    }
  },
  {
    label: "Nashville → Detroit, 3 days, 2 people, $2,200 (hard)",
    query: "Could you assist in creating a 3-day travel plan for a duo, starting from Nashville and going to Detroit from March 15th to March 17th, 2022? Our budget is set at $2,200. We require accommodations that permit smoking and are looking for rooms that are not shared. We would prefer not to drive ourselves during this trip.",
    origin: "Nashville",
    destination: "Detroit",
    startDate: "2022-03-15",
    days: 3,
    people: 2,
    budget: 2200,
    constraints: {
      houseRule: "smoking",
      roomType: "not shared room",
      transportation: "no self-driving"
    }
  },
  {
    label: "Houston → Pensacola, 3 days, 2 people, $1,100 (hard)",
    query: "Consider a travel plan departing from Houston to Pensacola for a period of 3 days, from March 12th to 14th, 2022. The plan should cater to 2 people with a maximum budget of $1,100. Please ensure that our accommodations permit smoking and offer non-shared rooms. Our preferred mode of transportation is not flight-based.",
    origin: "Houston",
    destination: "Pensacola",
    startDate: "2022-03-12",
    days: 3,
    people: 2,
    budget: 1100,
    constraints: {
      houseRule: "smoking",
      roomType: "not shared room",
      transportation: "no flight"
    }
  },
  {
    label: "Elmira → Detroit, 3 days, 2 people, $2,200 (hard)",
    query: "Can you assist in creating a 3-day travel itinerary for two people, beginning in Elmira and ending in Detroit from March 25th to March 27th, 2022? We have a budget of $2,200. For our stay, we would like to have entire rooms and they need to be pet-friendly. Regarding food, we would love to experience French, Mexican, American, and Mediterranean cuisines during our trip.",
    origin: "Elmira",
    destination: "Detroit",
    startDate: "2022-03-25",
    days: 3,
    people: 2,
    budget: 2200,
    constraints: {
      houseRule: "pets",
      cuisines: [
        "French",
        "Mexican",
        "American",
        "Mediterranean"
      ],
      roomType: "entire room"
    }
  }
]

export default SAMPLES
