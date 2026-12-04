const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic();

async function main() {
    const response = await client.messages.create({
        model: "claude-haiku-5-5",
        max_tokens: 100,
        messages: [
            {
                role: "user",
                content: "Say hello in one short sentence to someone building Wayfinder."
            }
        ]
    });

    for (const block of response.content) {
        if (block.type === "text") {
            console.log(block.text);
        }
    }
}
main().catch(error => {
    console.error("Connection failed:", error.message);
});