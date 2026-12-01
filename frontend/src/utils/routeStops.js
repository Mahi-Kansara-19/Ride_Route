const ROUTE_HALTS_MAP = {
  'ahmedabad->mumbai': [
    { location: 'Vadodara Expressway Halt', offsetMinutes: 115, duration: '15 mins Tea & Washroom Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    { location: 'Bharuch FoodMall Highway Oasis', offsetMinutes: 225, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms', 'Baby Care Room'] },
    { location: 'Vapi Highway Food Plaza', offsetMinutes: 375, duration: '15 mins Refreshment Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
  ],
  'mumbai->ahmedabad': [
    { location: 'Vapi Highway Food Plaza', offsetMinutes: 165, duration: '15 mins Refreshment & Washroom Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    { location: 'Surat (Kamrej) FoodMall Oasis', offsetMinutes: 270, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms', 'Baby Care Room'] },
    { location: 'Vadodara Expressway Halt', offsetMinutes: 405, duration: '15 mins Morning Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
  ],
  'ahmedabad->surat': [
    { location: 'Vadodara Expressway Food Court', offsetMinutes: 110, duration: '15 mins Tea & Snacks Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    { location: 'Bharuch Highway Plaza', offsetMinutes: 185, duration: '20 mins Refreshment Break', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
  ],
  'surat->ahmedabad': [
    { location: 'Bharuch Highway Plaza', offsetMinutes: 85, duration: '20 mins Refreshment Break', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    { location: 'Vadodara Expressway Food Court', offsetMinutes: 165, duration: '15 mins Tea & Snacks Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
  ],
  'ahmedabad->pune': [
    { location: 'Bharuch FoodMall Highway Oasis', offsetMinutes: 215, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    { location: 'Vapi Highway Food Plaza', offsetMinutes: 365, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 555, duration: '20 mins Morning Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
  ],
  'pune->ahmedabad': [
    { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 110, duration: '25 mins Dinner & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    { location: 'Vapi Highway Food Plaza', offsetMinutes: 300, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    { location: 'Vadodara Expressway Halt', offsetMinutes: 540, duration: '15 mins Morning Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
  ],
  'mumbai->pune': [
    { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 90, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    { location: 'Lonavala Highway Halt', offsetMinutes: 135, duration: '10 mins Pickup & Snacks Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
  ],
  'pune->mumbai': [
    { location: 'Lonavala Highway Halt', offsetMinutes: 75, duration: '10 mins Pickup & Snacks Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
    { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 120, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
  ],
  'delhi->jaipur': [
    { location: 'Manesar Highway Plaza', offsetMinutes: 75, duration: '10 mins Pickup & Tea Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    { location: 'Behror Midway Highway Plaza', offsetMinutes: 165, duration: '25 mins Breakfast & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
  ],
  'jaipur->delhi': [
    { location: 'Behror Midway Highway Plaza', offsetMinutes: 150, duration: '25 mins Snacks & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    { location: 'Manesar Highway Plaza', offsetMinutes: 240, duration: '10 mins Dropoff & Tea Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
  ],
  'bengaluru->hyderabad': [
    { location: 'Anantapur Highway Plaza', offsetMinutes: 210, duration: '20 mins Dinner & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    { location: 'Kurnool Highway Oasis', offsetMinutes: 330, duration: '25 mins Refreshment & Washroom Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks', 'Baby Care Room'] },
  ],
  'hyderabad->bengaluru': [
    { location: 'Kurnool Highway Oasis', offsetMinutes: 200, duration: '25 mins Dinner & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms', 'Baby Care Room'] },
    { location: 'Anantapur Highway Plaza', offsetMinutes: 330, duration: '20 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
  ],
};

export function getRouteHalts(bus) {
  if (!bus) return [];
  const rawHalts =
    Array.isArray(bus.halts) && bus.halts.length > 0
      ? bus.halts
      : ROUTE_HALTS_MAP[`${(bus.source || '').trim().toLowerCase()}->${(bus.destination || '').trim().toLowerCase()}`] || [
          {
            location: `${bus.source || 'Origin'} - ${bus.destination || 'Destination'} Highway Food Plaza`,
            offsetMinutes: 210,
            duration: '25 mins Meal & Washroom Halt',
            hygiene: '4.8 ★ Hygiene Rated',
            amenities: ['Pure Veg Dining', 'Clean Washrooms', '24/7 Chai & Snacks'],
          },
        ];

  const depTime = bus.departureTime ? new Date(bus.departureTime) : new Date();
  const now = Date.now();

  return rawHalts.map((h) => {
    const stopDate = new Date(depTime.getTime() + (h.offsetMinutes || 180) * 60 * 1000);
    const timeStr = stopDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isPassed = stopDate.getTime() < now && depTime.getTime() < now;
    return {
      ...h,
      scheduledTime: timeStr,
      statusLabel: isPassed ? 'Departed' : 'Scheduled Halt',
    };
  });
}
