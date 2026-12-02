export function calculateTotalExpenses(expenses) {
  return Object.values(expenses).reduce((total, amount) => total + amount, 0);
}

export function calculateCostPerTraveler(total, travelers) {
  if (!Number.isInteger(travelers) || travelers <= 0) {
    throw new Error("Number of travelers must be a positive integer.");
  }

  return total / travelers;
}

export function calculateDailyAverage(total, days) {
  if (!Number.isInteger(days) || days <= 0) {
    throw new Error("Trip duration must be at least one day.");
  }

  return total / days;
}
