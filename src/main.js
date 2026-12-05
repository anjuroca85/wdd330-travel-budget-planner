import "./style.css";
import { destinations } from "./destinations.mjs";
import {
  calculateTotalExpenses,
  calculateCostPerTraveler,
  calculateDailyAverage,
} from "./BudgetCalculator.mjs";
import { getExchangeRate } from "./CurrencyService.mjs";
import {
  getCurrentWeather,
  getWeatherDescription,
  getWeatherIcon,
} from "./WeatherService.mjs";
import { saveTrip, loadTrip, deleteTrip } from "./TripStorage.mjs";

function formatMoney(amount, currency) {
  const formattedAmount = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return `${formattedAmount} ${currency}`;
}

function parseMoney(value) {
  const cleanedValue = value.trim().replaceAll(",", "");

  if (cleanedValue === "") {
    return 0;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleanedValue)) {
    return NaN;
  }

  const amount = Number(cleanedValue);

  return Number.isFinite(amount) ? amount : NaN;
}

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

      <button id="delete-trip" type="button">
        Delete Saved Trip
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

<div class="form-field">
  <label for="home-currency">Home Currency</label>
  <select id="home-currency" name="home-currency">
    <option value="NOK">NOK — Norwegian Krone</option>
    <option value="EUR">EUR — Euro</option>
    <option value="USD">USD — US Dollar</option>
    <option value="GBP">GBP — British Pound</option>
    <option value="COP">COP — Colombian Peso</option>
    <option value="JPY">JPY — Japanese Yen</option>
  </select>
</div>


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


<section class="card weather-card">
  <h2>Destination Weather</h2>
  <p>Current weather conditions for your selected destination.</p>

  <div id="weather-info">
    <p>Select a destination to see the weather.</p>
  </div>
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
        type="text"
        id="accommodation"
        inputmode="decimal"
        placeholder="0.00"
      />
    </div>

    <div class="form-field">
      <label for="transportation">Transportation</label>
      <input
        type="text"
        id="transportation"
        inputmode="decimal"
        placeholder="0.00"
      />
    </div>

    <div class="form-field">
      <label for="food">Food</label>
      <input
        type="text"
        id="food"
        inputmode="decimal"
        placeholder="0.00"
      />
    </div>

    <div class="form-field">
      <label for="activities">Activities</label>
      <input
        type="text"
        id="activities"
        inputmode="decimal"
        placeholder="0.00"
      />
    </div>
  </div>
</section>


<section class="budget-actions">
  <button type="button" id="calculate-budget">
    Calculate Budget
  </button>

<button id="save-trip" type="button">
  Save Trip
</button>


</section>

<section class="budget-results" id="budget-results" hidden>
  <h2>Trip Budget Summary</h2>

  <p>
    Total Expenses:
    <strong id="total-expenses"></strong>
  </p>

<p>
  Total in Home Currency:
  <strong id="converted-total"></strong>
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

async function updateDestinationWeather() {
  const weatherInfo = document.querySelector("#weather-info");
  const selectedDestination = destinations.find(
    (destination) => destination.id === destinationSelect.value,
  );

  if (!selectedDestination) {
    weatherInfo.textContent = "Select a destination to see the weather.";
    return;
  }

  weatherInfo.textContent = "Loading weather...";

  try {
    const weather = await getCurrentWeather(
      selectedDestination.latitude,
      selectedDestination.longitude,
    );

    const weatherDescription = getWeatherDescription(weather.weather_code);
    const weatherIcon = getWeatherIcon(weather.weather_code);

    weatherInfo.replaceChildren();

    const weatherDetails = document.createElement("div");
    weatherDetails.className = "weather-details";

    const temperature = document.createElement("p");
    temperature.textContent = `${weatherIcon} ${weather.temperature_2m} °C`;

    const conditions = document.createElement("p");
    conditions.textContent = `Conditions: ${weatherDescription}`;

    const wind = document.createElement("p");
    wind.textContent = `🌬️ Wind: ${weather.wind_speed_10m} km/h`;

    weatherDetails.append(temperature, conditions, wind);
    weatherInfo.append(weatherDetails);
  } catch (error) {
    console.error("Weather API error:", error);
    weatherInfo.textContent = "Weather information is currently unavailable.";
  }
}

const currencyDisplay = document.querySelector("#destination-currency");

destinationSelect.addEventListener("change", () => {
  const selectedCity = destinations.find(
    (city) => city.id === destinationSelect.value,
  );

  currencyDisplay.textContent = selectedCity
    ? selectedCity.currency
    : "Not selected";
  updateDestinationWeather();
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

calculateButton.addEventListener("click", async () => {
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
    const amount = parseMoney(input.value);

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

  document.querySelector("#total-expenses").textContent = formatMoney(
    total,
    currency,
  );

  document.querySelector("#cost-per-traveler").textContent = formatMoney(
    perTraveler,
    currency,
  );

  document.querySelector("#daily-average").textContent = formatMoney(
    dailyAverage,
    currency,
  );

  const homeCurrency = document.querySelector("#home-currency").value;
  const convertedDisplay = document.querySelector("#converted-total");

  convertedDisplay.textContent = "Loading exchange rate...";

  try {
    const rate = await getExchangeRate(currency, homeCurrency);
    const convertedTotal = total * rate;

    convertedDisplay.textContent = formatMoney(convertedTotal, homeCurrency);
  } catch (error) {
    console.error("Currency conversion error:", error);

    convertedDisplay.textContent =
      "Exchange rate unavailable. Please try again later.";
  }

  budgetResults.hidden = false;
});

const expenseInputs = document.querySelectorAll(".expense-inputs input");

expenseInputs.forEach((input) => {
  input.addEventListener("blur", () => {
    const amount = parseMoney(input.value);
    if (Number.isFinite(amount)) {
      input.value = amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  });
});

document.querySelector("#save-trip").addEventListener("click", () => {
  const trip = {
    destination: destinationSelect.value,
    homeCurrency: document.querySelector("#home-currency").value,
    departureDate: document.querySelector("#departure-date").value,
    returnDate: document.querySelector("#return-date").value,
    travelers: Number(document.querySelector("#travelers").value),
    expenses: {
      accommodation: parseMoney(document.querySelector("#accommodation").value),
      transportation: parseMoney(
        document.querySelector("#transportation").value,
      ),
      food: parseMoney(document.querySelector("#food").value),
      activities: parseMoney(document.querySelector("#activities").value),
    },
  };

  if (!trip.destination) {
    alert("Please select a destination.");
    return;
  }

  if (!trip.homeCurrency) {
    alert("Please select your home currency.");
    return;
  }

  if (!trip.departureDate) {
    alert("Please select a departure date.");
    return;
  }

  if (!trip.returnDate) {
    alert("Please select a return date.");
    return;
  }

  if (trip.returnDate <= trip.departureDate) {
    alert("Return date must be after departure date.");
    return;
  }

  if (!Number.isInteger(trip.travelers) || trip.travelers < 1) {
    alert("Please enter a valid number of travelers (at least 1).");
    return;
  }

  const expenseLabels = {
    accommodation: "Accommodation",
    transportation: "Transportation",
    food: "Food",
    activities: "Activities",
  };

  for (const [category, amount] of Object.entries(trip.expenses)) {
    if (!Number.isFinite(amount) || amount < 0) {
      alert(`Please enter a valid amount for ${expenseLabels[category]}.`);
      return;
    }
  }

  saveTrip(trip);
  alert("Trip saved successfully!");
});

document.querySelector("#load-trip").addEventListener("click", () => {
  const trip = loadTrip();

  if (!trip) {
    alert("No saved trip found.");
    return;
  }

  destinationSelect.value = trip.destination;
  destinationSelect.dispatchEvent(new Event("change"));

  document.querySelector("#home-currency").value = trip.homeCurrency;
  document.querySelector("#departure-date").value = trip.departureDate;
  document.querySelector("#return-date").value = trip.returnDate;
  document.querySelector("#travelers").value = trip.travelers;

  for (const [category, amount] of Object.entries(trip.expenses)) {
    const input = document.querySelector(`#${category}`);

    if (input) {
      input.value = amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  }

  alert("Saved trip loaded successfully!");
});

document.querySelector("#delete-trip").addEventListener("click", () => {
  const trip = loadTrip();

  if (!trip) {
    alert("There is no saved trip to delete.");
    return;
  }

  const confirmed = confirm("Are you sure you want to delete your saved trip?");

  if (!confirmed) {
    return;
  }

  deleteTrip();
  alert("Saved trip deleted successfully!");
});
