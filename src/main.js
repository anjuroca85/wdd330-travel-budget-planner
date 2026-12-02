import "./style.css";
import { destinations } from "./destinations.mjs";

import {
  calculateTotalExpenses,
  calculateCostPerTraveler,
  calculateDailyAverage,
} from "./BudgetCalculator.mjs";

const destinationOptions = destinations
  .map(
    (city) => `
      <option value="${city.id}">
        ${city.name}, ${city.country}
      </option>
    `,
  )
  .join("");

document.querySelector("#app").innerHTML = `
  <header class="site-header">
    <h1>International Travel Budget Planner</h1>
  </header>

  <main>
    <section class="saved-trip">
      <p>Have a previous plan?</p>
      <button type="button" id="load-trip">
        Load Saved Trip
      </button>
    </section>

    
<section class="trip-details">
  <h2>Trip Details</h2>
  <p>Choose your destination and travel dates.</p>

  <label for="destination">Destination</label>
  <select id="destination" name="destination">
    <option value="">Select a destination</option>
    ${destinationOptions}
  </select>

<p>
  Destination currency:
  <strong id="destination-currency">Not selected</strong>
</p>


<div class="trip-inputs">
  <div class="form-field">
    <label for="departure-date">Departure Date</label>
    <input
      type="date"
      id="departure-date"
      name="departure-date"
      required
    />
  </div>

  <div class="form-field">
    <label for="return-date">Return Date</label>
    <input
      type="date"
      id="return-date"
      name="return-date"
      required
    />
  </div>

  <div class="form-field">
    <label for="travelers">Number of Travelers</label>
    <input
      type="number"
      id="travelers"
      name="travelers"
      min="1"
      step="1"
      value="1"
      required
    />
  </div>
</div>

<p id="trip-duration" aria-live="polite">
  Select your travel dates to see the trip duration.
</p>

</section>

<section class="estimated-expenses">
  <h2>Estimated Expenses</h2>
  <p>
    Enter the total estimated expenses for your entire group
    in the destination currency.
  </p>

  <div class="expense-inputs">
    <div class="form-field">
      <label for="accommodation">Accommodation</label>
      <input
        type="number"
        id="accommodation"
        min="0"
        step="0.01"
        placeholder="0.00"
      />
    </div>

    <div class="form-field">
      <label for="transportation">Transportation</label>
      <input
        type="number"
        id="transportation"
        min="0"
        step="0.01"
        placeholder="0.00"
      />
    </div>

    <div class="form-field">
      <label for="food">Food</label>
      <input
        type="number"
        id="food"
        min="0"
        step="0.01"
        placeholder="0.00"
      />
    </div>

    <div class="form-field">
      <label for="activities">Activities</label>
      <input
        type="number"
        id="activities"
        min="0"
        step="0.01"
        placeholder="0.00"
      />
    </div>
  </div>
</section>


<section class="budget-actions">
  <button type="button" id="calculate-budget">
    Calculate Budget
  </button>
</section>

<section class="budget-results" id="budget-results" hidden>
  <h2>Trip Budget Summary</h2>

  <p>
    Total Expenses:
    <strong id="total-expenses"></strong>
  </p>

  <p>
    Cost per Traveler:
    <strong id="cost-per-traveler"></strong>
  </p>

  <p>
    Daily Average:
    <strong id="daily-average"></strong>
  </p>
</section>

  </main>
`;

const destinationSelect = document.querySelector("#destination");
const currencyDisplay = document.querySelector("#destination-currency");

destinationSelect.addEventListener("change", () => {
  const selectedCity = destinations.find(
    (city) => city.id === destinationSelect.value,
  );

  currencyDisplay.textContent = selectedCity
    ? selectedCity.currency
    : "Not selected";
});

const departureInput = document.querySelector("#departure-date");
const returnInput = document.querySelector("#return-date");
const durationDisplay = document.querySelector("#trip-duration");

function updateTripDuration() {
  const departure = departureInput.value;
  const returnDate = returnInput.value;

  if (!departure || !returnDate) {
    durationDisplay.textContent =
      "Select your travel dates to see the trip duration.";
    return;
  }

  const start = new Date(`${departure}T00:00:00Z`);
  const end = new Date(`${returnDate}T00:00:00Z`);

  const nights = Math.round((end - start) / 86400000);

  if (nights < 0) {
    durationDisplay.textContent =
      "Return date cannot be before departure date.";
    return;
  }

  const days = nights + 1;

  durationDisplay.textContent = `${days} day(s), ${nights} night(s)`;
}

departureInput.addEventListener("change", updateTripDuration);
returnInput.addEventListener("change", updateTripDuration);

const calculateButton = document.querySelector("#calculate-budget");
const budgetResults = document.querySelector("#budget-results");

calculateButton.addEventListener("click", () => {
  const selectedCity = destinations.find(
    (city) => city.id === destinationSelect.value,
  );

  const travelers = Number(document.querySelector("#travelers").value);
  const departure = departureInput.value;
  const returnDate = returnInput.value;

  if (!selectedCity || !departure || !returnDate) {
    alert("Please select a destination and travel dates.");
    return;
  }

  const start = new Date(`${departure}T00:00:00Z`);
  const end = new Date(`${returnDate}T00:00:00Z`);
  const days = Math.round((end - start) / 86400000) + 1;

  if (days <= 0 || !Number.isInteger(travelers) || travelers <= 0) {
    alert("Please enter valid travel dates and a valid number of travelers.");
    return;
  }

  const expenseIds = ["accommodation", "transportation", "food", "activities"];

  const expenses = {};

  for (const id of expenseIds) {
    const input = document.querySelector(`#${id}`);
    const amount = input.value.trim() === "" ? 0 : Number(input.value);

    if (!Number.isFinite(amount) || amount < 0 || !input.validity.valid) {
      alert(`Please enter a valid amount for ${id}.`);
      return;
    }

    expenses[id] = amount;
  }

  const total = calculateTotalExpenses(expenses);
  const perTraveler = calculateCostPerTraveler(total, travelers);
  const dailyAverage = calculateDailyAverage(total, days);

  const currency = selectedCity.currency;

  document.querySelector("#total-expenses").textContent =
    `${total.toFixed(2)} ${currency}`;

  document.querySelector("#cost-per-traveler").textContent =
    `${perTraveler.toFixed(2)} ${currency}`;

  document.querySelector("#daily-average").textContent =
    `${dailyAverage.toFixed(2)} ${currency}`;

  budgetResults.hidden = false;
});
