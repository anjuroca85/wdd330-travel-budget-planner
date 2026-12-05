const STORAGE_KEY = "travelBudgetPlannerTrip";

export function saveTrip(trip) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
}

export function loadTrip() {
  const savedTrip = localStorage.getItem(STORAGE_KEY);

  if (!savedTrip) {
    return null;
  }

  try {
    return JSON.parse(savedTrip);
  } catch (error) {
    console.error("Could not load saved trip:", error);
    return null;
  }
}

export function deleteTrip() {
  localStorage.removeItem(STORAGE_KEY);
}
