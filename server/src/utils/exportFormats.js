// Turning a saved plan into other formats:
//  - toEvaluationRecord: the official TravelPlanner format, for their scoring script
//  - toCsv: a spreadsheet version of the itinerary

// "Golden Dragon, Denver", or "-" when there's nothing.
function placeText(item) {
  if (!item) return '-';
  return item.name + ', ' + item.city;
}

function transportText(t) {
  if (!t) return '-';
  if (t.mode === 'flight') {
    return `Flight Number: ${t.flightNumber}, from ${t.from} to ${t.to}, Departure Time: ${t.depTime}, Arrival Time: ${t.arrTime}`;
  }
  const label = t.mode === 'taxi' ? 'Taxi' : 'Self-driving';
  return `${label}, from ${t.from} to ${t.to}, duration: ${t.duration}, distance: ${t.distance}, cost: ${t.cost}`;
}

function attractionsText(attractions) {
  if (!attractions || attractions.length === 0) return '-';
  let text = '';
  for (const a of attractions) {
    text += a.name + ', ' + a.city + ';';
  }
  return text;
}

function queryText(request) {
  if (request.query) return request.query;
  return `Please plan a ${request.days}-day trip from ${request.origin} to ${request.destination} ` +
    `starting ${request.startDate} for ${request.people} people with a budget of $${request.budget}.`;
}

// One line of the official evaluation file.
function toEvaluationRecord(plan, number) {
  const days = plan.days.map((day) => ({
    days: day.day,
    current_city: day.currentCity,
    transportation: transportText(day.transportation),
    breakfast: placeText(day.breakfast),
    attraction: attractionsText(day.attractions),
    lunch: placeText(day.lunch),
    dinner: placeText(day.dinner),
    accommodation: placeText(day.accommodation),
  }));

  return {
    idx: plan.request.evalIdx || number,
    query: queryText(plan.request),
    plan: days,
  };
}

// Makes one CSV cell safe:
//  - CSV injection: a cell starting with = + - @ runs as a formula in Excel, so we put a ' in front of it.
//  - Cells with commas, quotes or new lines go inside "double quotes".
function csvCell(value) {
  let text = value === undefined || value === null ? '' : String(value);
  if (text !== '-' && /^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  if (/[",\n]/.test(text)) {
    text = '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

function toCsv(plan) {
  const rows = [['day', 'current_city', 'transportation', 'breakfast', 'lunch', 'dinner', 'attractions', 'accommodation']];

  for (const day of plan.days) {
    const attractionNames = (day.attractions || []).map((a) => a.name).join('; ');
    rows.push([
      day.day,
      day.currentCity,
      transportText(day.transportation),
      placeText(day.breakfast),
      placeText(day.lunch),
      placeText(day.dinner),
      attractionNames || '-',
      placeText(day.accommodation),
    ]);
  }
  rows.push(['', '', '', '', '', '', 'TOTAL COST', plan.totals.total]);

  return rows.map((row) => row.map(csvCell).join(',')).join('\n') + '\n';
}

module.exports = { toEvaluationRecord, toCsv };
