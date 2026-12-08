const STORAGE_KEY = "december_meetup_poll_v1";

const DATE_OPTIONS = [
  "Sat, Dec 12",
  "Sun, Dec 13",
  "Sat, Dec 19",
  "Sun, Dec 20",
  "Sat, Dec 26",
  "Sun, Dec 27",
  "Unavailable in Dec"
];

const TIME_OPTIONS = [
  "Morning Coffee / Brunch (10 AM – 1 PM)",
  "Afternoon Hangout / Lunch (2 PM – 5 PM)",
  "Evening Dinner / Drinks (6 PM onwards)"
];

// Initial sample responses so the board isn't empty on first open
const DEFAULT_RESPONSES = [
  {
    name: "Brian K.",
    dates: ["Sat, Dec 12", "Sat, Dec 19"],
    timeSlot: "Afternoon Hangout / Lunch (2 PM – 5 PM)",
    venue: "Artcaffe / Java House (Central & accessible)",
    idea1: "Quick 2-minute intros so everyone knows what others work on",
    idea2: "Collaborating on a shared community project for Q1 2027",
    suggestions: "Splitting the bill individually keeps things simple. Let's pick a quiet outdoor seating area."
  },
  {
    name: "Mercy W.",
    dates: ["Sat, Dec 19", "Sun, Dec 20"],
    timeSlot: "Afternoon Hangout / Lunch (2 PM – 5 PM)",
    venue: "Karura / Arboretum picnic or garden café",
    idea1: "Peer accountability & skill-exchange group",
    idea2: "",
    suggestions: "Confirm the venue at least 5 days ahead since December gets busy."
  }
];

function loadResponses() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_RESPONSES));
    return [...DEFAULT_RESPONSES];
  }
  try {
    return JSON.parse(saved);
  } catch {
    return [...DEFAULT_RESPONSES];
  }
}

function saveResponses(responses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  setTimeout(() => {
    toast.textContent = "";
  }, 4000);
}

function renderBars(containerId, counts, total) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  Object.entries(counts).forEach(([label, count]) => {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const row = document.createElement("div");
    row.className = "bar-item";
    row.innerHTML = `
      <div class="bar-label-row">
        <span>${label}</span>
        <span>${count} vote${count === 1 ? "" : "s"} (${pct}%)</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(row);
  });
}

function renderDashboard() {
  const responses = loadResponses();
  const total = responses.length;

  document.getElementById("totalParticipants").textContent =
    `${total} Response${total === 1 ? "" : "s"}`;

  // Tally dates
  const dateCounts = {};
  DATE_OPTIONS.forEach((d) => (dateCounts[d] = 0));
  responses.forEach((r) => {
    r.dates.forEach((d) => {
      if (dateCounts[d] !== undefined) dateCounts[d]++;
    });
  });

  // Tally time slots
  const timeCounts = {};
  TIME_OPTIONS.forEach((t) => (timeCounts[t] = 0));
  responses.forEach((r) => {
    if (timeCounts[r.timeSlot] !== undefined) timeCounts[r.timeSlot]++;
  });

  renderBars("dateResults", dateCounts, total);
  renderBars("timeResults", timeCounts, total);

  // Determine leading date & time
  const activeDates = Object.entries(dateCounts).filter(([k]) => k !== "Unavailable in Dec");
  const topDate = activeDates.sort((a, b) => b[1] - a[1])[0];
  const topTime = Object.entries(timeCounts).sort((a, b) => b[1] - a[1])[0];

  const banner = document.getElementById("leadingSummary");
  if (total === 0 || !topDate || topDate[1] === 0) {
    banner.textContent = "No votes yet — be the first to submit your availability!";
  } else {
    banner.textContent = `Leading Choice: ${topDate[0]} (${topDate[1]} votes) • ${topTime[0]}`;
  }

  // Render suggested venues
  const venueList = document.getElementById("venueList");
  venueList.innerHTML = "";
  const venues = responses
    .map((r) => r.venue.trim())
    .filter((v) => v.length > 0);

  if (venues.length === 0) {
    venueList.innerHTML = "<li>No venues suggested yet.</li>";
  } else {
    venues.forEach((v) => {
      const li = document.createElement("li");
      li.textContent = v;
      venueList.appendChild(li);
    });
  }

  // Render ideas feed
  const feed = document.getElementById("ideasFeed");
  feed.innerHTML = "";
  if (responses.length === 0) {
    feed.innerHTML = "<p class='hint'>No ideas shared yet.</p>";
    return;
  }

  responses
    .slice()
    .reverse()
    .forEach((r) => {
      const card = document.createElement("div");
      card.className = "idea-card";

      const idea2Html = r.idea2 ? `<li>${escapeHtml(r.idea2)}</li>` : "";
      const noteHtml = r.suggestions
        ? `<div class="idea-note"><strong>Suggestion:</strong> ${escapeHtml(r.suggestions)}</div>`
        : "";

      card.innerHTML = `
        <div class="idea-card-top">
          <span class="idea-author">${escapeHtml(r.name)}</span>
          <span class="idea-meta">${escapeHtml(r.dates.join(", "))}</span>
        </div>
        <ul class="idea-bullets">
          <li>${escapeHtml(r.idea1)}</li>
          ${idea2Html}
        </ul>
        ${noteHtml}
      `;
      feed.appendChild(card);
    });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Prevent selecting dates alongside "Unavailable"
document.getElementById("dateOptions").addEventListener("change", (e) => {
  const unavailableBox = document.getElementById("unavailableCheck");
  const allBoxes = Array.from(document.querySelectorAll('input[name="dates"]'));

  if (e.target === unavailableBox && unavailableBox.checked) {
    allBoxes.forEach((cb) => {
      if (cb !== unavailableBox) cb.checked = false;
    });
  } else if (e.target !== unavailableBox && e.target.checked) {
    unavailableBox.checked = false;
  }
});

// Handle form submission
document.getElementById("pollForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("memberName").value.trim();
  const checkedDates = Array.from(
    document.querySelectorAll('input[name="dates"]:checked')
  ).map((cb) => cb.value);

  const selectedTime = document.querySelector('input[name="timeSlot"]:checked');
  const venue = document.getElementById("venueSuggestion").value.trim();
  const idea1 = document.getElementById("ideaOne").value.trim();
  const idea2 = document.getElementById("ideaTwo").value.trim();
  const suggestions = document.getElementById("extraSuggestions").value.trim();

  if (checkedDates.length === 0) {
    alert("Please select at least one December date (or 'Unavailable this December').");
    return;
  }

  const responses = loadResponses();
  responses.push({
    name,
    dates: checkedDates,
    timeSlot: selectedTime ? selectedTime.value : "",
    venue,
    idea1,
    idea2,
    suggestions
  });

  saveResponses(responses);
  e.target.reset();
  renderDashboard();
  showToast("Your vote and ideas have been added to the board!");
});

// Copy formatted summary for WhatsApp / Telegram
document.getElementById("exportBtn").addEventListener("click", async () => {
  const responses = loadResponses();
  if (responses.length === 0) {
    showToast("No responses to export yet.");
    return;
  }

  const dateCounts = {};
  DATE_OPTIONS.forEach((d) => (dateCounts[d] = 0));
  responses.forEach((r) => r.dates.forEach((d) => dateCounts[d]++));

  let summary = `*📅 DECEMBER PHYSICAL MEETUP POLL SUMMARY*\n`;
  summary += `Total Responses: ${responses.length}\n\n`;
  summary += `*🗓️ Date Standings:*\n`;
  Object.entries(dateCounts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .forEach(([date, count]) => {
      summary += `• ${date}: ${count} vote(s)\n`;
    });

  summary += `\n*📍 Suggested Venues:*\n`;
  responses.forEach((r) => {
    if (r.venue) summary += `• ${r.venue} (${r.name})\n`;
  });

  summary += `\n*💡 Ideas & Suggestions:*\n`;
  responses.forEach((r) => {
    summary += `• *${r.name}:* ${r.idea1}${r.idea2 ? " | " + r.idea2 : ""}\n`;
  });

  try {
    await navigator.clipboard.writeText(summary);
    showToast("Summary copied! Paste it directly into WhatsApp or Telegram.");
  } catch {
    alert(summary);
  }
});

// Reset demo data
document.getElementById("resetBtn").addEventListener("click", () => {
  if (confirm("Clear all saved votes in this browser and restore default examples?")) {
    localStorage.removeItem(STORAGE_KEY);
    renderDashboard();
    showToast("Poll data reset to default examples.");
  }
});

// Initial render
renderDashboard();