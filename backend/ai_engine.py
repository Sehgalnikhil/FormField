"""Formfield AI Engine: LLM-backed (Groq/Gemini/OpenAI when configured) + Smart Structured Fallback.

Provides:
1. generate_form_spec(prompt) -> {title, description, theme, questions, mode}
2. chat_with_workspace(conn, message) -> {reply, createdFormSpec?, mode}
3. copilot_edit_form(command, questions, theme) -> {summary, questions, theme, mode}
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
import uuid
from typing import Any, Dict, List, Optional, Tuple


def _new_qid() -> str:
    return f"q-{uuid.uuid4().hex[:8]}"


def _call_llm_json(system_prompt: str, user_prompt: str) -> Optional[Tuple[Dict[str, Any], str]]:
    """Call Groq, OpenAI, or Gemini if an API key is configured on the server."""
    groq_key = os.environ.get("GROQ_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()

    if groq_key or openai_key:
        url = (
            "https://api.groq.com/openai/v1/chat/completions"
            if groq_key
            else "https://api.openai.com/v1/chat/completions"
        )
        key = groq_key or openai_key
        model = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile") if groq_key else os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
        body = json.dumps(
            {
                "model": model,
                "temperature": 0.3,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {key}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                content = data["choices"][0]["message"]["content"]
                return json.loads(content), "llm"
        except Exception:
            return None

    if gemini_key:
        model = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={gemini_key}"
        body = json.dumps(
            {
                "contents": [{"parts": [{"text": f"{system_prompt}\n\nUser request:\n{user_prompt}"}]}],
                "generationConfig": {"responseMimeType": "application/json"},
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url, data=body, headers={"Content-Type": "application/json"}, method="POST"
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text), "llm"
        except Exception:
            return None

    return None


def _normalize_question(raw: Dict[str, Any], idx: int) -> Dict[str, Any]:
    allowed_types = {
        "short_text", "long_text", "multiple_choice", "email", "number", "rating", "yes_no", "date"
    }
    qtype = str(raw.get("type") or "short_text")
    if qtype not in allowed_types:
        qtype = "short_text"
    opts = raw.get("options") or []
    if qtype == "yes_no" and not opts:
        opts = ["Yes", "No"]
    if qtype == "rating" and not opts:
        opts = ["1", "2", "3", "4", "5"]
    return {
        "id": str(raw.get("id") or f"q{idx + 1}"),
        "type": qtype,
        "title": str(raw.get("title") or f"Question {idx + 1}"),
        "description": str(raw.get("description") or ""),
        "required": bool(raw.get("required", True)),
        "options": [str(o) for o in opts],
        "variant": str(raw.get("variant") or ""),
        "multipleSelection": bool(raw.get("multipleSelection", False)),
    }


def generate_form_spec(prompt_text: str) -> Dict[str, Any]:
    system_prompt = (
        "You are Formfield AI, an expert conversational form designer. "
        "Return strict JSON with keys: title (string), description (string), "
        "questions (array of 3-6 objects with id, type in [short_text,long_text,multiple_choice,email,number,rating,yes_no,date], "
        "title, description, required, options (array of strings), variant (optional))."
    )
    llm_res = _call_llm_json(system_prompt, prompt_text)
    if llm_res:
        spec, mode = llm_res
        raw_qs = spec.get("questions") or []
        if raw_qs:
            return {
                "title": str(spec.get("title") or "AI Generated Form"),
                "description": str(spec.get("description") or f"Generated from: {prompt_text}"),
                "questions": [_normalize_question(q, i) for i, q in enumerate(raw_qs)],
                "mode": mode,
            }

    lower = prompt_text.lower()

    if any(k in lower for k in ("hire", "job", "recruit", "candidate", "resume", "apply", "interview")):
        qs = [
            {"id": "q1", "type": "short_text", "title": "What is your full name?", "required": True, "options": []},
            {"id": "q2", "type": "email", "title": "What is your email address?", "required": True, "options": []},
            {"id": "q3", "type": "multiple_choice", "title": "Which role are you applying for?", "required": True, "options": ["Frontend Engineer", "Backend Engineer", "Product Designer", "Growth Lead"]},
            {"id": "q4", "type": "short_text", "variant": "website", "title": "Share your LinkedIn or portfolio URL", "required": False, "options": []},
            {"id": "q5", "type": "long_text", "title": "Why would you be a great fit for this team?", "required": True, "options": []},
        ]
        return {"title": "Candidate Application Form", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    if any(k in lower for k in ("event", "rsvp", "webinar", "workshop", "conference", "register")):
        qs = [
            {"id": "q1", "type": "short_text", "title": "Who is attending?", "description": "Enter your full name.", "required": True, "options": []},
            {"id": "q2", "type": "email", "title": "Where should we send your ticket?", "required": True, "options": []},
            {"id": "q3", "type": "multiple_choice", "title": "Which session tracks are you excited about?", "multipleSelection": True, "required": True, "options": ["Keynote", "Hands-on Workshop", "Networking Mixer", "Live Q&A"]},
            {"id": "q4", "type": "yes_no", "title": "Do you have any dietary or accessibility needs?", "required": True, "options": ["Yes", "No"]},
        ]
        return {"title": "Event Registration & RSVP", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    if any(k in lower for k in ("quiz", "recommend", "personality", "match", "assessment")):
        qs = [
            {"id": "q1", "type": "multiple_choice", "title": "What is your primary goal right now?", "required": True, "options": ["Save time", "Grow faster", "Improve quality", "Explore options"]},
            {"id": "q2", "type": "multiple_choice", "title": "What best describes your team size?", "required": True, "options": ["Just me", "2–10 people", "11–50 people", "50+ people"]},
            {"id": "q3", "type": "rating", "title": "How urgent is this for you?", "description": "1 = Exploring, 5 = Top priority", "required": True, "options": ["1", "2", "3", "4", "5"]},
            {"id": "q4", "type": "email", "title": "Where should we send your personalized results?", "required": True, "options": []},
        ]
        return {"title": "Interactive Recommendation Quiz", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    if any(k in lower for k in ("bug", "support", "ticket", "issue", "help", "incident")):
        qs = [
            {"id": "q1", "type": "email", "title": "Your account email", "required": True, "options": []},
            {"id": "q2", "type": "multiple_choice", "title": "How severe is this issue?", "required": True, "options": ["Blocker", "High priority", "Minor glitch", "Feature request"]},
            {"id": "q3", "type": "long_text", "title": "Describe what happened and steps to reproduce", "required": True, "options": []},
            {"id": "q4", "type": "short_text", "variant": "website", "title": "Page URL where you saw the issue (optional)", "required": False, "options": []},
        ]
        return {"title": "Support & Bug Report", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    if any(k in lower for k in ("onboard", "intake", "kickoff", "client", "project")):
        qs = [
            {"id": "q1", "type": "short_text", "title": "What is your company or project name?", "required": True, "options": []},
            {"id": "q2", "type": "email", "title": "Primary contact email", "required": True, "options": []},
            {"id": "q3", "type": "date", "title": "Target launch date", "required": False, "options": []},
            {"id": "q4", "type": "long_text", "title": "What are your top 3 goals for this kickoff?", "required": True, "options": []},
        ]
        return {"title": "Client Onboarding & Kickoff", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    if any(k in lower for k in ("fitco", "fitness", "hiit", "lead", "sales", "demo", "waitlist")):
        qs = [
            {"id": "q1", "type": "multiple_choice", "title": "Which option best matches what you're looking for?", "required": True, "options": ["Starter Plan", "Growth Team", "Enterprise", "Just Exploring"]},
            {"id": "q2", "type": "short_text", "title": "What is your full name?", "required": True, "options": []},
            {"id": "q3", "type": "email", "title": "What is your work or personal email?", "required": True, "options": []},
            {"id": "q4", "type": "short_text", "variant": "phone", "title": "Best phone number to reach you (optional)", "required": False, "options": []},
        ]
        return {"title": "Lead Capture Form", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    if any(k in lower for k in ("feedback", "survey", "nps", "csat", "review", "research")):
        qs = [
            {"id": "q1", "type": "rating", "title": "How satisfied are you with your experience so far?", "description": "1 = Needs improvement, 5 = Outstanding", "required": True, "options": ["1", "2", "3", "4", "5"]},
            {"id": "q2", "type": "yes_no", "title": "Would you recommend us to a friend or colleague?", "required": True, "options": ["Yes", "No"]},
            {"id": "q3", "type": "long_text", "title": "What is one thing we could improve?", "required": False, "options": []},
        ]
        return {"title": "Customer Feedback Survey", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}

    # Clean custom title from prompt
    clean_title = prompt_text.strip().rstrip(".")
    if len(clean_title) > 52:
        clean_title = clean_title[:49].rstrip() + "..."
    qs = [
        {"id": "q1", "type": "short_text", "title": "What is your name?", "required": True, "options": []},
        {"id": "q2", "type": "email", "title": "What is your email address?", "required": True, "options": []},
        {"id": "q3", "type": "multiple_choice", "title": "Which topic relates most to your request?", "required": True, "options": ["General Inquiry", "Partnership", "Feedback", "Other"]},
        {"id": "q4", "type": "long_text", "title": f"Tell us more about: {clean_title}", "required": True, "options": []},
    ]
    return {"title": clean_title or "Custom Form", "description": f"Generated from: {prompt_text}", "questions": [_normalize_question(q, i) for i, q in enumerate(qs)], "mode": "smart_template"}


def copilot_edit_form(
    command: str,
    questions: List[Dict[str, Any]],
    theme: Dict[str, Any],
) -> Dict[str, Any]:
    cmd = command.strip()
    lower = cmd.lower()
    next_qs = [dict(q) for q in questions]
    next_theme = dict(theme)

    if any(k in lower for k in ("dark", "night", "plum")):
        next_theme.update({"background": "#2A222B", "textColor": "#FAF9FB", "accentColor": "#9B51E0", "buttonTextColor": "#FAF9FB"})
        return {"summary": "Applied dark plum theme to your form.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if any(k in lower for k in ("light", "minimal", "white", "clean")):
        next_theme.update({"background": "#FFFFFF", "textColor": "#29252B", "accentColor": "#3C323F", "buttonTextColor": "#FFFFFF"})
        return {"summary": "Applied clean light theme to your form.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "classic mode" in lower:
        next_theme["layoutMode"] = "classic"
        return {"summary": "Switched form layout to Classic mode (all questions on one page).", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "card mode" in lower:
        next_theme["layoutMode"] = "card"
        return {"summary": "Switched form layout to Card mode.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "universal mode" in lower:
        next_theme["layoutMode"] = "universal"
        return {"summary": "Switched form layout to Universal mode (one question at a time).", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "welcome" in lower:
        ws = dict(next_theme.get("welcomeScreen") or {})
        ws.update({"enabled": True, "title": ws.get("title") or "Welcome!", "description": ws.get("description") or "Takes about 1 minute.", "buttonText": ws.get("buttonText") or "Start"})
        next_theme["welcomeScreen"] = ws
        return {"summary": "Enabled the Welcome Screen.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "all required" in lower or "make required" in lower or "everything required" in lower:
        next_qs = [{**q, "required": True} for q in next_qs]
        return {"summary": f"Marked all {len(next_qs)} questions as required.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "optional" in lower and "all" in lower:
        next_qs = [{**q, "required": False} for q in next_qs]
        return {"summary": f"Marked all {len(next_qs)} questions as optional.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "remove last" in lower or "delete last" in lower:
        if len(next_qs) > 1:
            removed = next_qs.pop()
            return {"summary": f"Removed question \"{removed.get('title') or 'Untitled'}\".", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "expand" in lower or "8 questions" in lower or "more questions" in lower:
        extras = [
            {"type": "short_text", "title": "What is your full name?", "required": True, "options": []},
            {"type": "email", "title": "What is your best email address?", "required": True, "options": []},
            {"type": "multiple_choice", "title": "How did you hear about us?", "required": False, "options": ["Search", "Social media", "Friend / Colleague", "Event"]},
            {"type": "rating", "title": "How satisfied are you with our onboarding?", "required": True, "options": ["1", "2", "3", "4", "5"]},
            {"type": "yes_no", "title": "Would you like a follow-up call?", "required": False, "options": ["Yes", "No"]},
            {"type": "number", "title": "How many people are on your team?", "required": False, "options": []},
            {"type": "date", "title": "When are you hoping to launch?", "required": False, "options": []},
            {"type": "long_text", "title": "Anything else we should know?", "required": False, "options": []},
        ]
        target_count = 8
        idx = 0
        while len(next_qs) < target_count and idx < len(extras):
            item = dict(extras[idx])
            item["id"] = _new_qid()
            next_qs.append(item)
            idx += 1
        return {"summary": f"Expanded form to {len(next_qs)} questions.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "contact" in lower:
        contact_group = {
            "id": _new_qid(),
            "type": "short_text",
            "variant": "contact_info",
            "title": "Contact Information",
            "description": "Please share your details below.",
            "required": False,
            "options": [],
            "children": [
                {"id": _new_qid(), "type": "short_text", "title": "First name", "placeholder": "Jane", "contactProperty": "first_name", "required": True, "options": []},
                {"id": _new_qid(), "type": "short_text", "title": "Last name", "placeholder": "Smith", "contactProperty": "last_name", "required": True, "options": []},
                {"id": _new_qid(), "type": "email", "title": "Email", "placeholder": "name@example.com", "contactProperty": "email", "required": True, "options": []},
            ],
        }
        next_qs.append(contact_group)
        return {"summary": "Added a Contact Information group (First name, Last name, Email).", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "nps" in lower:
        next_qs.append({"id": _new_qid(), "type": "rating", "variant": "nps", "title": "How likely are you to recommend us to a friend or colleague?", "required": True, "scaleMin": 0, "scaleMax": 10, "options": [str(i) for i in range(11)]})
        return {"summary": "Added a 0–10 Net Promoter Score question.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "rating" in lower or "star" in lower:
        next_qs.append({"id": _new_qid(), "type": "rating", "title": "How would you rate your experience?", "required": True, "options": ["1", "2", "3", "4", "5"]})
        return {"summary": "Added a 5-star Rating question.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "email" in lower:
        next_qs.append({"id": _new_qid(), "type": "email", "title": "What is your email address?", "required": True, "options": []})
        return {"summary": "Added a validated Email question.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "file" in lower or "upload" in lower or "resume" in lower or "cv" in lower or "document" in lower:
        next_qs.append({
            "id": _new_qid(),
            "type": "short_text",
            "variant": "file_upload",
            "title": "Upload your supporting document (PDF, DOC, or CSV)",
            "description": "Drag and drop or browse a file up to 10 MB.",
            "required": False,
            "options": [],
        })
        return {"summary": "Added a File Upload question (supports CSV, PDF, DOC, DOCX).", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "yes/no" in lower or "yes or no" in lower:
        next_qs.append({"id": _new_qid(), "type": "yes_no", "title": "Would you like to proceed?", "required": True, "options": ["Yes", "No"]})
        return {"summary": "Added a Yes/No question.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "dropdown" in lower:
        next_qs.append({"id": _new_qid(), "type": "multiple_choice", "variant": "dropdown", "title": "Select an option from the dropdown", "required": True, "options": ["Option 1", "Option 2", "Option 3"]})
        return {"summary": "Added a Dropdown question.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "description" in lower or "help text" in lower or "polish" in lower or "rewrite" in lower:
        updated_count = 0
        for q in next_qs:
            if not (q.get("description") or "").strip():
                q["description"] = "Please provide an accurate response so we can tailor your experience."
                updated_count += 1
        return {"summary": f"Added helpful descriptions to {updated_count} question(s).", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    if "randomize" in lower:
        cnt = 0
        for q in next_qs:
            if q.get("type") == "multiple_choice" and q.get("options"):
                q["randomize"] = True
                cnt += 1
        return {"summary": f"Enabled option randomization on {cnt} choice question(s).", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
    for lang in ("Spanish", "French", "German", "Portuguese", "Hindi", "Japanese"):
        if lang.lower() in lower:
            next_theme["language"] = lang
            return {"summary": f"Switched form respondent language to {lang}.", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}

    # Fallback: add a new question with the user's prompt as title
    next_qs.append({"id": _new_qid(), "type": "short_text", "title": cmd, "required": True, "options": []})
    return {"summary": f"Added question: \"{cmd}\"", "questions": next_qs, "theme": next_theme, "mode": "smart_copilot"}
