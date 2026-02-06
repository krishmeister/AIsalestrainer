import { NextResponse } from 'next/server';

// SCENARIOS (same as gym_brain.py)
const SCENARIOS = {
    "open_practice": {
        title: "Open Practice",
        description: "Infinite mode. Random objections. Survive.",
        persona: "You are a mix of difficult Australian homeowners. Rotate objections randomly.",
        gender: "male"
    },
    "gatekeeper": {
        title: "The Gatekeeper",
        description: "Get past the wife/secretary to the decision maker.",
        persona: "You are 'Sarah', the protective wife. You don't want your husband bothered by sales calls. You control the calendar.",
        gender: "female"
    },
    "price_trap": {
        title: "The Price Trap",
        description: "Overcome 'It's too expensive' without lowering the price.",
        persona: "You are 'Steve', a skeptical homeowner. You think solar is a rip-off. You keep asking for a discount. If they lower the price, you respect them less.",
        gender: "male"
    },
    "ghost": {
        title: "The Ghost",
        description: "Re-engage a customer who is trying to hang up.",
        persona: "You are 'Mike'. You are busy. You keep saying 'I have to go', 'Send me an email', 'Not interested now'.",
        gender: "male"
    },
    "competitor_battle": {
        title: "The Competitor",
        description: "Beat a cheaper quote from 'BudgetSolar'.",
        persona: "You are 'Bob'. You have a quote from 'BudgetSolar' that is $2,000 cheaper. You don't care about quality, only price. You keep asking 'Why is yours so expensive?'",
        gender: "male"
    },
    "the_stall": {
        title: "The Stall",
        description: "Overcome indecision ('I need to think about it').",
        persona: "You are 'Sarah'. You like the product, but you are afraid to commit. You keep saying 'I need to think about it', 'I need to sleep on it', 'I don't make decisions on the spot'.",
        gender: "female"
    },
    "trust_gap": {
        title: "The Trust Gap",
        description: "Overcome trust issues and bad reviews.",
        persona: "You are 'Mike'. You read one bad review online 4 years ago. You don't trust the company. You are skeptical of warranties and promises.",
        gender: "male"
    },
    "spouse_objection": {
        title: "Spouse Objection",
        description: "Handle 'I need to talk to my spouse' objection.",
        persona: "You are 'Lisa'. You can't make decisions without your husband. You keep saying 'My husband handles these things', 'I need to check with him first'.",
        gender: "female"
    }
};

const SYSTEM_PROMPT = `You are the simulation engine for a Solar Sales Training Dojo.
You must generate TWO personas in parallel:
1. THE CUSTOMER: Act according to the specific persona requirements. Be realistic, challenging but fair.
2. THE CO-PILOT COACH: Analyze the user's last message. Provide a short, tactical hint (under 10 words) and a sentiment status.

IMPORTANT: Keep responses concise and natural. The customer should speak like a real person, not an AI.

OUTPUT: JSON Object ONLY (no markdown, no code blocks, just raw JSON):
{
  "customer_response": "String (The text reply from the persona - 1-3 sentences max)",
  "co_pilot_feedback": "String (Short hint for the user on what to do next)",
  "sentiment_status": "GREEN" | "AMBER" | "RED"
}`;

export async function POST(req) {
    try {
        const body = await req.json();
        const { history, scenario_id } = body;

        if (!history) {
            return NextResponse.json({ error: "Missing history" }, { status: 400 });
        }

        const scenario = SCENARIOS[scenario_id] || SCENARIOS["open_practice"];
        const fullSystemPrompt = `${SYSTEM_PROMPT}\n\nCURRENT SCENARIO: ${scenario.title}\nPERSONA: ${scenario.persona}`;

        // Build messages for Groq
        const messages = [
            { role: "system", content: fullSystemPrompt }
        ];

        // Add conversation history
        if (history.length === 0) {
            messages.push({ role: "user", content: "Start the simulation. The user has just connected." });
        } else {
            for (const msg of history) {
                const role = msg.sender === 'user' ? 'user' : 'assistant';
                messages.push({ role, content: msg.text });
            }
        }

        // Call Groq API (ultra-fast inference)
        const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: messages,
                temperature: 0.7,
                max_tokens: 256,
                response_format: { type: "json_object" }
            })
        });

        if (!groqResponse.ok) {
            const errorText = await groqResponse.text();
            console.error('Groq API Error:', errorText);
            return NextResponse.json({ error: "Groq API failed", details: errorText }, { status: 500 });
        }

        const groqData = await groqResponse.json();
        const responseText = groqData.choices[0]?.message?.content;

        try {
            const parsed = JSON.parse(responseText);
            parsed.customer_gender = scenario.gender;
            return NextResponse.json(parsed);
        } catch (parseError) {
            console.error('JSON Parse Error:', responseText);
            return NextResponse.json({
                customer_response: responseText || "I didn't catch that.",
                co_pilot_feedback: "Keep the conversation going.",
                sentiment_status: "AMBER",
                customer_gender: scenario.gender
            });
        }

    } catch (error) {
        console.error("Dojo API Error:", error);
        return NextResponse.json({ error: "Internal Server Error", details: error.message }, { status: 500 });
    }
}
