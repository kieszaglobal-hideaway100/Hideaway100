// A hundred cities at the same moment, and what the clock says in each: 13:00 UTC on Sunday 11 April 2027, which is nine in the morning in Brooklyn.
// One city in each country, and nowhere earlier than seven in the morning or later than nine at night. If the hour changes, every line here changes with it.
// [hour of the day, on the clock, minutes, in words, cities from west to east]
export const HOURS = [
  [7.0, 7, "00", "in the morning", ["Calgary", "Mexico City", "Guatemala City", "San Salvador", "San José"]],
  [8.0, 8, "00", "in the morning", ["Panama City", "Quito", "Lima", "Kingston", "Bogotá"]],
  [9.0, 9, "00", "in the morning", ["Nassau", "Brooklyn", "Santiago", "Santo Domingo", "La Paz", "Port of Spain", "Bridgetown", "Georgetown"]],
  [10.0, 10, "00", "in the morning", ["Buenos Aires", "Asunción", "Montevideo", "Paramaribo", "São Paulo"]],
  [12.0, 12, "00", "midday", ["Praia"]],
  [13.0, 1, "00", "in the afternoon", ["Reykjavík", "Dakar", "Banjul", "Freetown", "Casablanca", "Abidjan", "Accra", "Lomé"]],
  [14.0, 2, "00", "in the afternoon", ["Lisbon", "Dublin", "London", "Cotonou", "Lagos", "Douala", "Tunis", "Luanda"]],
  [15.0, 3, "00", "in the afternoon", ["Barcelona", "Paris", "Brussels", "Amsterdam", "Zurich", "Oslo", "Copenhagen", "Berlin", "Naples", "Prague", "Zagreb", "Vienna", "Windhoek", "Stockholm", "Budapest", "Belgrade", "Warsaw", "Gaborone", "Johannesburg", "Lusaka", "Kigali", "Harare", "Cairo", "Maputo"]],
  [16.0, 4, "00", "in the afternoon", ["Sofia", "Athens", "Riga", "Tallinn", "Helsinki", "Bucharest", "Istanbul", "Nairobi", "Addis Ababa", "Dar es Salaam", "Antananarivo"]],
  [17.0, 5, "00", "in the afternoon", ["Yerevan", "Tbilisi", "Victoria", "Port Louis"]],
  [18.0, 6, "00", "in the evening", ["Samarkand", "Karachi", "Malé", "Almaty"]],
  [18.5, 6, "30", "in the evening", ["Mumbai", "Colombo"]],
  [18.75, 6, "45", "in the evening", ["Kathmandu"]],
  [19.0, 7, "00", "in the evening", ["Bishkek", "Thimphu", "Dhaka"]],
  [20.0, 8, "00", "in the evening", ["Bangkok", "Vientiane", "Phnom Penh", "Hanoi", "Jakarta"]],
  [21.0, 9, "00", "at night", ["Kuala Lumpur", "Singapore", "Ulaanbaatar", "Perth", "Manila", "Shanghai"]],
];
