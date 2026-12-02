/**
 * Calculates a suggested fare based on bus seat occupancy and travel demand.
 */
function calculateDynamicFare(bus) {
  const baseFare = Number(bus.fare) || 500;
  const totalSeats = Number(bus.totalSeats) || 28;
  const seatsAvailable = Array.isArray(bus.availableSeats)
    ? bus.availableSeats.length
    : Number(bus.seatsAvailable ?? totalSeats);

  const bookedCount = Math.max(0, totalSeats - seatsAvailable);
  const occupancyPercent = totalSeats > 0 ? Math.round((bookedCount / totalSeats) * 100) : 0;

  // Check departure demand factors (weekend or departing within 12 hours)
  const depDate = bus.departureTime ? new Date(bus.departureTime) : new Date();
  const dayOfWeek = depDate.getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;
  const hoursUntilDep = (depDate.getTime() - Date.now()) / (1000 * 60 * 60);
  const isLastMinute = hoursUntilDep >= 0 && hoursUntilDep <= 12;

  let multiplier = 1.0;
  let demandLevel = 'Moderate Demand';
  let pricingLabel = 'Standard Fare';

  if (occupancyPercent < 30) {
    multiplier = 0.9;
    demandLevel = 'Low Demand';
    pricingLabel = 'Early-Bird Saver (-10%)';
  } else if (occupancyPercent < 60) {
    multiplier = 1.0;
    demandLevel = 'Moderate Demand';
    pricingLabel = 'Standard Fare';
  } else if (occupancyPercent < 80) {
    multiplier = 1.15;
    demandLevel = 'High Demand';
    pricingLabel = 'High Demand (+15%)';
  } else {
    multiplier = 1.25;
    demandLevel = 'Peak Demand';
    pricingLabel = 'Peak Surge (+25%)';
  }

  const demandReasons = [`${occupancyPercent}% seats occupied`];

  if (occupancyPercent >= 30 && isWeekend) {
    multiplier += 0.05;
    demandReasons.push('Weekend peak');
  }
  if (occupancyPercent >= 30 && isLastMinute) {
    multiplier += 0.05;
    demandReasons.push('Last-minute demand');
  }

  const suggestedFare = Math.round((baseFare * multiplier) / 10) * 10;

  return {
    baseFare,
    suggestedFare,
    occupancyPercent,
    bookedCount,
    totalSeats,
    seatsAvailable,
    demandLevel,
    pricingLabel,
    multiplier: Number(multiplier.toFixed(2)),
    reason: demandReasons.join(' • '),
  };
}

module.exports = { calculateDynamicFare };
