const Anthropic = require("@anthropic-ai/sdk");
const { flightTool } = require("./flightTool");
const { executeTool } = require("./toolDispatcher");

const client = new Anthropic();

async function main() {
  const messages = [
    {
      role: "user",
      content:
        "Find historical roundtrip flights from St. Petersburg " +
        "to Rockford, departing March 16, 2022, " +
        "and returning March 18, 2022."
    }
  ];

  const maxRounds = 5;
  const maxToolCalls = 8;
  let toolCallCount = 0;

  for (let round = 0; round < maxRounds; round++) {
    const response = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1000,

      system:
        "You help users search historical flight records. " +
        "Use searchFlights to find flight records. " +
        "If origin, destination, or date is missing, ask for it. " +
        "For roundtrip requests, search both directions. " +
        "Only describe flights supported by tool results. " +
        "Do not invent records or claim live availability.",

      tools: [
        {
          name: flightTool.name,
          description: flightTool.description,
          input_schema: flightTool.parameters
        }
      ],

      tool_choice: { type: "auto" },

      messages
    });

    if (response.stop_reason === "max_tokens") {
      throw new Error("Claude's response reached its output limit.");
    }

    const toolRequests = response.content.filter(
      block => block.type === "tool_use"
    );

    // Without tool requests, print the answer and finish.
    if (toolRequests.length === 0) {
      for (const block of response.content) {
        if (block.type === "text") {
          console.log(block.text);
        }
      }

      return;
    }

    // Keep Claude's complete response in the conversation.
    messages.push({
      role: "assistant",
      content: response.content
    });

    const toolResults = [];

    for (const request of toolRequests) {
      if (toolCallCount >= maxToolCalls) {
        throw new Error("The agent reached its tool-call limit.");
      }

      toolCallCount++;

      console.log("Requested tool:", request.name);
      console.log("Arguments:", request.input);

      try {
        const flights = executeTool(request.name, request.input);

        console.log("Search results:", flights);

        toolResults.push({
          type: "tool_result",
          tool_use_id: request.id,
          content: JSON.stringify(flights)
        });
      } catch (error) {
        toolResults.push({
          type: "tool_result",
          tool_use_id: request.id,
          is_error: true,
          content: error.message
        });
      }
    }

    messages.push({
      role: "user",
      content: toolResults
    });
  }

  throw new Error(
    "The agent reached its round limit without a final answer."
  );
}

main().catch(error => {
  console.error("Agent failed:", error.message);
  process.exitCode = 1;
});