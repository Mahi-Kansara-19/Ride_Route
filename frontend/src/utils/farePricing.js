export function getBusPricing(bus) {
  if (!bus) {
    return {
      baseFare: 850,
      suggestedFare: 850,
      occupancyPercent: 25,
      bookedCount: 7,
      totalSeats: 28,
      seatsAvailable: 21,
      demandLevel: 'Moderate Demand',
      pricingLabel: 'Standard Fare',
      multiplier: 1,
      reason: 'Standard demand',
    };
  }

  if (bus.pricing && typeof bus.pricing.suggestedFare === 'number') {
    return bus.pricing;
  }

  const baseFare = Number(bus.baseFare || bus.fare) || 850;
  const totalSeats = Number(bus.totalSeats) || 28;
  const seatsAvailable = Array.isArray(bus.availableSeats)
    ? bus.availableSeats.length
    : Number(bus.seatsAvailable ?? 21);

  const bookedCount = Math.max(0, totalSeats - seatsAvailable);
  const occupancyPercent = totalSeats > 0 ? Math.round((bookedCount / totalSeats) * 100) : 0;

  const depDate = bus.departureTime ? new Date(bus.departureTime) : new Date();
  const dayOfWeek = depDate.getDay();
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

  const reasons = [`${occupancyPercent}% seats occupied`];
  if (occupancyPercent >= 30 && isWeekend) {
    multiplier += 0.05;
    reasons.push('Weekend peak');
  }
  if (occupancyPercent >= 30 && isLastMinute) {
    multiplier += 0.05;
    reasons.push('Last-minute demand');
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
    reason: reasons.join(' • '),
  };
}
