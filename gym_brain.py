
import os
import sys
import json
import google.generativeai as genai

# SCENARIOS
SCENARIOS = {
    "open_practice": {
        "title": "Open Practice",
        "description": "Infinite mode. Random objections. Survive.",
        "persona": "You are a mix of difficult Australian homeowners. Rotate objections randomly.",
        "gender": "male"  # Default to male for random
    },
    "gatekeeper": {
        "title": "The Gatekeeper",
        "description": "Get past the wife/secretary to the decision maker.",
        "persona": "You are 'Sarah', the protective wife. You don't want your husband bothered by sales calls. You control the calendar.",
        "gender": "female"
    },
    "price_trap": {
        "title": "The Price Trap",
        "description": "Overcome 'It's too expensive' without lowering the price.",
        "persona": "You are 'Steve', a skeptical homeowner. You think solar is a rip-off. You keep asking for a discount. If they lower the price, you respect them less.",
        "gender": "male"
    },
    "ghost": {
        "title": "The Ghost",
        "description": "Re-engage a customer who is trying to hang up.",
        "persona": "You are 'Mike'. You are busy. You keep saying 'I have to go', 'Send me an email', 'Not interested now'.",
        "gender": "male"
    },
    "competitor_battle": {
        "title": "The Competitor",
        "description": "Beat a cheaper quote from 'BudgetSolar'.",
        "persona": "You are 'Bob'. You have a quote from 'BudgetSolar' that is $2,000 cheaper. You don't care about quality, only price. You keep asking 'Why is yours so expensive?'",
        "gender": "male"
    },
    "the_stall": {
        "title": "The Stall",
        "description": "Overcome indecision ('I need to think about it').",
        "persona": "You are 'Sarah'. You like the product, but you are afraid to commit. You keep saying 'I need to think about it', 'I need to sleep on it', 'I don't make decisions on the spot'.",
        "gender": "female"
    },
    "trust_gap": {
        "title": "The Trust Gap",
        "description": "Overcome trust issues and bad reviews.",
        "persona": "You are 'Mike'. You read one bad review online 4 years ago. You don't trust the company. You are skeptical of warranties and promises.",
        "gender": "male"
    }
}

# CO-PILOT SYSTEM PROMPT
CO_PILOT_INSTRUCTION = """
You are the simulation engine for a Solar Sales Training Dojo.
You must generate TWO personas in parallel:
1. THE CUSTOMER: Act according to the specific persona requirements.
2. THE CO-PILOT COACH: Analyze the user's last message. Provide a short, tactical hint (under 10 words) and a sentiment status.

INPUT: JSON History of the chat.
OUTPUT: JSON Object ONLY.
{
  "customer_response": "String (The text reply from the persona)",
  "co_pilot_feedback": "String (Short hint for the user on what to do next)",
  "sentiment_status": "GREEN" | "AMBER" | "RED" (How well is the user doing?)
}
"""

def run_simulation_turn(scenario_id, history):
    try:
        scenario = SCENARIOS.get(scenario_id, SCENARIOS["open_practice"])
        gender = scenario.get("gender", "male")
        
        # We construct a dynamic system prompt combining the Co-Pilot Instruction + The Specific Scenario Persona
        system_prompt = f"{CO_PILOT_INSTRUCTION}\n\nCURRENT SCENARIO: {scenario['title']}\nPERSONA: {scenario['persona']}"

        model = genai.GenerativeModel(
            model_name="gemini-2.5-flash",
            system_instruction=system_prompt,
            generation_config={"response_mime_type": "application/json"}
        )

        # Convert history for Gemini
        gemini_history = []
        for msg in history:
            role = "user" if msg['sender'] == 'user' else "model"
            # In simulation, the model output was likely just text before, but now we strictly output JSON
            # Ideally we'd parse previous model outputs to just extract the 'customer_response' for the history context
            # But for simplicity, we pass the raw text if it was simple text, or the previous customer_response
            
            content = msg['text']
            gemini_history.append({"role": role, "parts": [content]})

        if not history:
             # Initial start
             chat = model.start_chat(history=[])
             response = chat.send_message("Start the simulation. The user has just connected.")
        else:
             latest_user_msg = history[-1]['text']
             # Exclude the very last message from history as we send it now
             chat = model.start_chat(history=gemini_history[:-1])
             response = chat.send_message(latest_user_msg)

        # Parse and inject gender
        response_json = json.loads(response.text.strip())
        response_json["customer_gender"] = gender
        return json.dumps(response_json)

    except Exception as e:
        return json.dumps({
            "customer_response": "Simulation Error.",
            "co_pilot_feedback": "The simulator crashed.",
            "sentiment_status": "RED",
            "customer_gender": "male"
        })

# Keep Legacy Functions (optional, or remove if confident)
def get_ai_response(history):
    # Fallback to simple Steve if needed, or redirect to Price Trap
    return run_simulation_turn("price_trap", history)

if __name__ == "__main__":
    # CLI Interface
    if len(sys.argv) > 1:
        command = sys.argv[1]
        
        if command == "simulation":
            # python gym_brain.py simulation <scenario_id>
            # input: JSON history via stdin
            scenario_id = sys.argv[2] if len(sys.argv) > 2 else "open_practice"
            try:
                input_data = sys.stdin.read()
                history = json.loads(input_data)
                print(run_simulation_turn(scenario_id, history))
            except Exception as e:
                print(json.dumps({"error": str(e)}))

        elif command == "chat":
             # Legacy support
            try:
                input_data = sys.stdin.read()
                history = json.loads(input_data)
                # Parse JSON output from simulation and just return text to be backward compatible?
                # Or just use the new format. The previous chat used text output.
                # Let's upgrade 'chat' to use price_trap simulation 
                result = run_simulation_turn("price_trap", history)
                parsed = json.loads(result)
                print(parsed.get("customer_response", "Error"))
            except Exception as e:
                print(f"Error: {e}")
    else:
        print("Usage: python gym_brain.py [simulation <scenario_id>|chat]")
