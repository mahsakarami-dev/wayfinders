const Anthropic = require('@anthropic-ai/sdk');
const validate = require('../validation/validate');
const {
  calculateTotals,
  flightCost,
  mealCost,
  nightCost,
  selfDrivingCost,
  taxiCost,
  roundToCents,
} = require('../utils/costs');

const MODEL = 'claude-haiku-5-5';
const DOLLARS_PER_MILLION_TOKENS = { input: 0.1, output: 0.5 };
const MAX_ROUNDS = 25;
const MAX_REPAIRS = 3;
const MAX_TURNS_WITHOUT_TOOLS = 3;

const ROOM_TYPES = ['entire room', 'private room', 'shared room', 'not shared room'];
const HOUSE_RULES = ['parties', 'smoking', 'children under 10', 'pets', 'visitors'];

const SEARCH_TOOLS = [
  {
    name: 'searchFlights',
    description:
      'Search flights on one date between two cities, cheapest first. ' +
      'Each result has price (per person) and groupCost (total for the whole group).',
    input_schema: {
      type: 'object',
      properties: {
        origin: { type: 'string', description: 'Exact city name, e.g. "St. Petersburg"' },
        destination: { type: 'string', description: 'Exact city name' },
        date: { type: 'string', description: 'YYYY-MM-DD' },
        maxPrice: { type: 'number', description: 'Optional max price per person' },
      },
      required: ['origin', 'destination', 'date'],
    },
  },
  {
    name: 'searchAccommodations',
    description:
      'Search places to stay in a city, cheapest first. price is per night for one listing; ' +
      'groupCostPerNight is the total per night for the whole group.',
    input_schema: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'Exact city name' },
        roomType: { type: 'string', enum: ROOM_TYPES },
        houseRule: { type: 'string', enum: HOUSE_RULES, description: 'Something the guests must be allowed to do' },
        maxPrice: { type: 'number' },
        minOccupancy: { type: 'number' },
        nights: { type: 'number', description: 'Nights in this city, so the minimum stay fits' },
      },
      required: ['city'],
    },
  },
  {
    name: 'searchRestaurants',
    description:
      'Search restaurants in a city, cheapest first. avgCost is per person; groupCost is for the whole group.',
    input_schema: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'Exact city name' },
        cuisine: { type: 'string', description: 'e.g. Chinese, American, Italian, Mexican, Indian, Mediterranean, French' },
        maxCost: { type: 'number' },
      },
      required: ['city'],
    },
  },
  {
    name: 'searchAttractions',
    description: 'List attractions in a city.',
    input_schema: {
      type: 'object',
      properties: { city: { type: 'string', description: 'Exact city name' } },
      required: ['city'],
    },
  },
  {
    name: 'getDistance',
    description:
      'Driving distance and time between two cities, with selfDrivingCost and taxiCost for the whole group. ' +
      'Returns null if there is no data for that pair.',
    input_schema: {
      type: 'object',
      properties: {
        origin: { type: 'string' },
        destination: { type: 'string' },
      },
      required: ['origin', 'destination'],
    },
  },
  {
    name: 'isCity',
    description: 'True if the name is a city in our data. Use it to tell a city from a state.',
    input_schema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
  },
  {
    name: 'citiesInState',
    description: 'List the cities we have in a US state, for trips that visit several cities.',
    input_schema: {
      type: 'object',
      properties: { state: { type: 'string' } },
      required: ['state'],
    },
  },
];

function costItemSchema() {
  return {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string' },
      city: { type: 'string' },
      cost: { type: 'number', description: 'Total for the whole group' },
    },
    required: ['name', 'city', 'cost'],
  };
}

const SUBMIT_PLAN_TOOL = {
  name: 'submitPlan',
  description:
    'Hand in the final day-by-day plan. The server checks it; if it breaks a rule you get the problems back and must fix them.',
  input_schema: {
    type: 'object',
    properties: {
      days: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            day: { type: 'integer' },
            currentCity: { type: 'string', description: '"from A to B" on travel days, otherwise the city name' },
            transportation: {
              type: ['object', 'null'],
              properties: {
                mode: { type: 'string', enum: ['flight', 'self-driving', 'taxi'] },
                from: { type: 'string' },
                to: { type: 'string' },
                flightNumber: { type: 'string' },
                depTime: { type: 'string' },
                arrTime: { type: 'string' },
                duration: { type: 'string' },
                distance: { type: 'string' },
                cost: { type: 'number', description: 'Total for the whole group' },
              },
              required: ['mode', 'cost'],
            },
            breakfast: costItemSchema(),
            lunch: costItemSchema(),
            dinner: costItemSchema(),
            attractions: {
              type: 'array',
              items: {
                type: 'object',
                properties: { name: { type: 'string' }, city: { type: 'string' } },
                required: ['name', 'city'],
              },
            },
            accommodation: costItemSchema(),
          },
          required: ['day', 'currentCity'],
        },
      },
      notes: { type: 'array', items: { type: 'string' } },
    },
    required: ['days'],
  },
};

const SYSTEM_PROMPT = [
  'You are the trip planner for Wayfinders. Build a day-by-day travel plan using ONLY places and flights returned by the search tools.',
  'Never invent a flight, hotel, restaurant or attraction. City names must match the data exactly.',
  'The trip starts at the origin and must end back at the origin on the last day.',
  'A 3-day trip visits 1 city, a 5-day trip visits 2 cities and a 7-day trip visits 3 cities. If the destination is a state, use citiesInState and pick cities in that state.',
  'Day 1 starts with travel from the origin. Use the same place to stay every night in a city. There is no accommodation on the last day.',
  'Every day without travel needs breakfast, lunch, dinner and at least one attraction.',
  'Do not use the same restaurant twice. Use groupCost / groupCostPerNight / selfDrivingCost / taxiCost from the tools as the cost, so every cost is the total for the whole group.',
  'Keep the total cost within the budget and follow every rule in the request (room type, house rule, transportation, cuisines).',
  'When the budget is tight, compare flight, self-driving and taxi with getDistance, and look for cheaper restaurants and places to stay.',
  'When the plan is ready, call submitPlan. If submitPlan returns problems, fix them and call submitPlan again.',
  'The traveller cannot answer questions. If you cannot meet every rule, still submit your best plan and say in notes which rule it breaks.',
].join('\n');

const BASELINE_NOTE =
  'In this run you have no search tools. Plan from your own knowledge and call submitPlan once.';

function tripMessage(request) {
  const lines = [
    'Plan this trip:',
    JSON.stringify(
      {
        origin: request.origin,
        destination: request.destination,
        startDate: request.startDate,
        days: request.days,
        people: request.people,
        budget: request.budget,
        constraints: request.constraints || {},
      },
      null,
      2
    ),
  ];
  if (request.query) lines.push('The traveller wrote: ' + request.query);
  return lines.join('\n');
}

function checkToolInput(name, input) {
  const definition = SEARCH_TOOLS.find((tool) => tool.name === name);
  if (!definition) throw new Error('Unknown tool: ' + name);
  for (const field of definition.input_schema.required) {
    if (typeof input[field] !== 'string' || input[field].trim() === '') {
      throw new Error(`${field} is required and must be text`);
    }
  }
}

async function runTool(tools, name, input, people) {
  checkToolInput(name, input);
  const raw = await tools[name](input);
  const result = raw === null || raw === undefined ? null : JSON.parse(JSON.stringify(raw));

  if (name === 'searchFlights') {
    return result.map((f) => ({ ...f, groupCost: flightCost(f.price, people) }));
  }
  if (name === 'searchAccommodations') {
    return result
      .filter((a) => a.houseRules)
      .map((a) => ({ ...a, groupCostPerNight: nightCost(a.price, people, a.maxOccupancy) }));
  }
  if (name === 'searchRestaurants') {
    return result.map((r) => ({ ...r, groupCost: mealCost(r.avgCost, people) }));
  }
  if (name === 'getDistance' && result) {
    return {
      ...result,
      selfDrivingCost: selfDrivingCost(result.distanceKm, people),
      taxiCost: taxiCost(result.distanceKm, people),
    };
  }
  return result;
}

function checkPlan(plan, request) {
  const formatProblems = validate('agentPlan', plan);
  if (formatProblems) return formatProblems;

  const problems = [];
  if (plan.days.length !== request.days) {
    problems.push(`The trip is ${request.days} days but the plan has ${plan.days.length} days.`);
  }

  const total = calculateTotals(plan.days).total;
  if (total > request.budget) {
    problems.push(
      `The total cost is $${total}, which is $${roundToCents(total - request.budget)} over the $${request.budget} budget. ` +
        'To save money, check getDistance for self-driving or taxi instead of flights, and look for cheaper restaurants and places to stay.'
    );
  }

  const rule = (request.constraints || {}).transportation;
  const modes = plan.days.map((d) => d.transportation && d.transportation.mode).filter(Boolean);
  if (rule === 'no flight' && modes.includes('flight')) {
    problems.push('The traveller asked for no flights, but the plan uses a flight.');
  }
  if (rule === 'no self-driving' && modes.includes('self-driving')) {
    problems.push('The traveller asked for no self-driving, but the plan uses self-driving.');
  }

  for (const day of plan.days) {
    if (day.currentCity.startsWith('from ')) continue;
    if (!(day.breakfast && day.lunch && day.dinner)) {
      problems.push(`Day ${day.day} has no travel, so it needs breakfast, lunch and dinner.`);
    }
    if (!day.attractions || day.attractions.length === 0) {
      problems.push(`Day ${day.day} has no travel, so it needs at least one attraction.`);
    }
  }

  const meals = [];
  for (const day of plan.days) {
    for (const meal of [day.breakfast, day.lunch, day.dinner]) {
      if (meal) meals.push(meal.name);
    }
  }
  const repeated = meals.filter((name, i) => meals.indexOf(name) !== i);
  if (repeated.length > 0) {
    problems.push('These restaurants are used more than once: ' + [...new Set(repeated)].join(', '));
  }

  return problems;
}

function costInDollars(log) {
  const dollars =
    (log.tokensIn * DOLLARS_PER_MILLION_TOKENS.input + log.tokensOut * DOLLARS_PER_MILLION_TOKENS.output) / 1000000;
  return Math.round(dollars * 1000000) / 1000000;
}

async function planTrip(request, tools) {
  const client = new Anthropic();
  const startTime = Date.now();
  const mode = request.mode === 'baseline' ? 'baseline' : 'agent';
  const toolList = mode === 'baseline' ? [SUBMIT_PLAN_TOOL] : [...SEARCH_TOOLS, SUBMIT_PLAN_TOOL];
  const system = mode === 'baseline' ? SYSTEM_PROMPT + '\n' + BASELINE_NOTE : SYSTEM_PROMPT;
  const maxRepairs = mode === 'baseline' ? 0 : MAX_REPAIRS;
  const messages = [{ role: 'user', content: tripMessage(request) }];
  const log = { mode: mode, model: MODEL, toolCalls: [], tokensIn: 0, tokensOut: 0, repairRounds: 0 };
  let turnsWithoutTools = 0;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: system,
      tools: toolList,
      messages: messages,
    });

    log.tokensIn += response.usage.input_tokens;
    log.tokensOut += response.usage.output_tokens;

    if (response.stop_reason === 'max_tokens' || response.stop_reason === 'refusal') {
      throw new Error('Claude stopped early: ' + response.stop_reason);
    }

    messages.push({ role: 'assistant', content: response.content });

    const toolUses = response.content.filter((block) => block.type === 'tool_use');
    if (toolUses.length === 0) {
      turnsWithoutTools++;
      if (turnsWithoutTools >= MAX_TURNS_WITHOUT_TOOLS) {
        throw new Error('Claude stopped without submitting a plan.');
      }
      messages.push({
        role: 'user',
        content: 'The traveller cannot reply. Call submitPlan now with your best plan and list any broken rule in notes.',
      });
      continue;
    }
    turnsWithoutTools = 0;

    const results = [];
    let finalPlan = null;
    let problemsLeft = [];

    for (const use of toolUses) {
      log.toolCalls.push(use.name);

      if (use.name === 'submitPlan') {
        const problems = checkPlan(use.input, request);
        if (problems.length === 0 || log.repairRounds >= maxRepairs) {
          finalPlan = use.input;
          problemsLeft = problems;
          results.push({ type: 'tool_result', tool_use_id: use.id, content: 'Plan received.' });
        } else {
          log.repairRounds++;
          results.push({
            type: 'tool_result',
            tool_use_id: use.id,
            is_error: true,
            content: 'The plan breaks these rules. Fix them and call submitPlan again:\n- ' + problems.join('\n- '),
          });
        }
        continue;
      }

      try {
        const output = await runTool(tools, use.name, use.input, request.people);
        results.push({ type: 'tool_result', tool_use_id: use.id, content: JSON.stringify(output) });
      } catch (error) {
        results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: error.message });
      }
    }

    if (finalPlan) {
      log.durationMs = Date.now() - startTime;
      log.costUsd = costInDollars(log);
      return {
        days: finalPlan.days,
        status: problemsLeft.length === 0 ? 'complete' : 'partial',
        notes: [...(finalPlan.notes || []), ...problemsLeft],
        planner: { name: mode === 'baseline' ? 'llm-baseline' : 'llm-agent', model: MODEL },
        log: log,
      };
    }

    messages.push({ role: 'user', content: results });
  }

  throw new Error('The agent reached its round limit without a final plan.');
}

module.exports = { planTrip, checkPlan, SEARCH_TOOLS };
