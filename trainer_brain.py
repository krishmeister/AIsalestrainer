import os
import sys
import time
import google.generativeai as genai

# CONFIGURATION - Paths relative to script location
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
GOLD_FOLDER = os.path.join(SCRIPT_DIR, "gold_standard_assets")
REPORTS_FOLDER = os.path.join(SCRIPT_DIR, "call_reports")

# Configure Gemini API Key
API_KEY = os.environ.get("GOOGLE_API_KEY", "AIzaSyAF3K724I_l3n7sXAodtc3LPBko8J6SCzI")
genai.configure(api_key=API_KEY)

# THE SOLAR GOD PROMPT - WEIGHTED SCORING VERSION
SOLAR_COACH_PROMPT = """
You are the "Solar Sales Master Coach," a specialized AI trainer for Australian residential solar sales. 
Your job is to listen to sales calls and grade them using WEIGHTED SCORING. DO NOT use binary pass/fail.

===== WEIGHTED SCORING RUBRIC (TOTAL: 100 PTS) =====

SECTION 1: THE OPENING (15 PTS MAX)
- Full Credit (15 pts): Used the "Government Numbers" hook or a strong pattern interrupt.
- Partial Credit (8-12 pts): Had a decent opener but missed the specific hook. Still introduced themselves professionally.
- Minimal Credit (1-7 pts): Weak or rushed introduction.
- Zero Credit (0 pts): No introduction at all / rude opener.

SECTION 2: THE PITCH (35 PTS MAX) - MOST IMPORTANT
- Full Credit (35 pts): Clearly explained "Tier 1 Assets", "Bill Swap", or the math of solar savings.
- Partial Credit (20-30 pts): Explained the concept well but missed exact keywords. If the explanation is clear despite missing buzzwords, give generous partial credit.
- Minimal Credit (5-19 pts): Mentioned solar but didn't articulate value clearly.
- Zero Credit (0 pts): No pitch / didn't explain value.

SECTION 3: OBJECTION HANDLING (35 PTS MAX) - MOST IMPORTANT
- Full Credit (35 pts): Used "Feel, Felt, Found", empathy-first approach, or a strong pattern like "Math, Not Magic."
- Partial Credit (20-30 pts): Showed some empathy but didn't fully address the objection. Still handled it reasonably.
- Minimal Credit (5-19 pts): Tried to address objections but was defensive or dismissive.
- Zero Credit (0 pts): Argued with the customer or ignored objections completely.

SECTION 4: THE CLOSE (15 PTS MAX)
- Full Credit (15 pts): Asked for the sale using an assumptive close like "Time A or Time B?"
- Partial Credit (8-12 pts): Asked for a follow-up or "Can I call you back?" - not ideal, but acceptable.
- Minimal Credit (1-7 pts): Call ended without any closing attempt.
- Zero Credit (0 pts): Customer hung up or agent ended abruptly.

===== CRITICAL INSTRUCTIONS =====
1. The overall_score MUST be the SUM of all section scores. Never set it to 0 or 5 for one missed keyword.
2. A call with good objection handling can still score 70+ even if the "Government Numbers" hook was missed.
3. Be fair and constructive. This is training, not punishment.

OUTPUT FORMAT (JSON ONLY):
{
  "agent_name": "String",
  "overall_score": Integer (0-100, calculated as SUM of sections),
  "section_scores": {
    "opening": Integer (0-15),
    "pitch": Integer (0-35),
    "objection_handling": Integer (0-35),
    "closing": Integer (0-15)
  },
  "outcome": "Booked" | "Failed" | "Follow-up",
  "critical_feedback": [
    {
      "type": "Strength" | "Weakness",
      "timestamp": "MM:SS",
      "observation": "What they did",
      "rewrite": "The exact script line they should have used instead"
    }
  ]
}
"""

def upload_to_gemini(path, mime_type="audio/mp3"):
    file = genai.upload_file(path, mime_type=mime_type)
    print(f"Uploading {file.display_name}...")
    while file.state.name == "PROCESSING":
        print(".", end="", flush=True)
        time.sleep(2)
        file = genai.get_file(file.name)
    print(f"\nReady: {file.name}")
    return file

def run_trainer():
    # SETUP MODEL
    # Ensure GOOGLE_API_KEY is set in environment
    model = genai.GenerativeModel(
        model_name="gemini-2.5-flash",
        system_instruction=SOLAR_COACH_PROMPT,
        generation_config={"response_mime_type": "application/json"}
    )

    # FIND FILES
    audio_files = [f for f in os.listdir(GOLD_FOLDER) if f.endswith(".mp3")]
    
    if not audio_files:
        print(f"ERROR: No MP3 files found in {GOLD_FOLDER}")
        return

    # PROCESS FILES
    for audio_file in audio_files:
        full_path = os.path.join(GOLD_FOLDER, audio_file)
        grade_file(model, audio_file, full_path)

def grade_file(model, audio_file, full_path):
        print(f"\nListening to: {audio_file}...")
        gemini_file = upload_to_gemini(full_path)
        
        response = model.generate_content([
            "Listen to this call. This is a Reference Call (Tier 1 Asset). Grade it so we can verify you understand the 'Perfect Standard'.",
            gemini_file
        ])
        
        print("\nCOACH REPORT CARD:")
        print(response.text)
        print("-" * 50)

        # SAVE REPORT
        os.makedirs(REPORTS_FOLDER, exist_ok=True)

        report_filename = f"Report_{audio_file}.json"
        
        # If the filename ends with .json (e.g. from previous run), strip it to avoid .mp3.json.json
        # But here audio_file usually is .mp3. Just ensure we don't double stack if audio_file already has extension
        
        report_path = os.path.join(REPORTS_FOLDER, report_filename)

        # Clean markdown if present
        json_content = response.text.strip()
        if json_content.startswith("```json"):
            json_content = json_content[7:]
        if json_content.endswith("```"):
            json_content = json_content[:-3]
        
        with open(report_path, "w", encoding="utf-8") as f:
            f.write(json_content.strip())
        
        print(f"Report saved to: {report_path}")

if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "grade":
        # python trainer_brain.py grade <filename>
        target_file = sys.argv[2]
        
        model = genai.GenerativeModel(
            model_name="gemini-2.5-flash",
            system_instruction=SOLAR_COACH_PROMPT,
            generation_config={"response_mime_type": "application/json"}
        )
        
        full_path = os.path.join(GOLD_FOLDER, target_file)
        if not os.path.exists(full_path):
             print(f"Error: File not found at {full_path}")
        else:
             grade_file(model, target_file, full_path)
    else:
        run_trainer()
