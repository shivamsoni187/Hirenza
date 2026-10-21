import re
from typing import Tuple, Optional
from app.modules.interviews.models import InterviewQuestion

def evaluate_answer_rubric(question: InterviewQuestion, answer_text: str) -> Tuple[float, str]:
    """Heuristic rubric evaluator based on domain concepts and depth.
    
    Returns:
        (score: float, feedback: str)
    """
    clean_text = answer_text.strip()
    words = clean_text.split()
    word_count = len(words)

    rubric = question.rubric or {}
    key_concepts = rubric.get("keyConcepts", [])

    detected_concepts = []
    missing_concepts = []

    for concept in key_concepts:
        # Match case-insensitively using concept name or individual words
        pattern = re.escape(concept.split("/")[0].split("(")[0].strip())
        if re.search(pattern, clean_text, re.IGNORECASE):
            detected_concepts.append(concept)
        else:
            missing_concepts.append(concept)

    # Base calculation
    concept_ratio = (len(detected_concepts) / len(key_concepts)) if key_concepts else 0.5
    concept_points = int(concept_ratio * 40)

    length_bonus = 0
    if word_count >= 60:
        length_bonus = 15
    elif word_count >= 30:
        length_bonus = 10
    elif word_count >= 15:
        length_bonus = 5

    base_score = min(95.0, max(50.0, 45.0 + concept_points + length_bonus))

    # Construct explainable feedback
    strengths_hint = rubric.get("strengthsHint", "Addressed key aspects of the question.")
    missing_suggestions = rubric.get("missingSuggestions", [])

    feedback_parts = [
        f"Evaluated score: {int(base_score)}/100 (Heuristic Rubric Analysis).",
        f"Strengths: {strengths_hint}",
    ]
    if detected_concepts:
        feedback_parts.append(f"Demonstrated concepts: {', '.join(detected_concepts)}.")
    if missing_concepts:
        feedback_parts.append(f"Opportunities for improvement: Consider elaborating on {', '.join(missing_concepts)}.")
    if missing_suggestions:
        feedback_parts.append(f"Rubric suggestions: {missing_suggestions[0]}")

    return float(base_score), " ".join(feedback_parts)


class InterviewService:
    """Service class for interview rubric evaluation."""

    @staticmethod
    def evaluate_answer_rubric(question: InterviewQuestion, answer_text: str) -> Tuple[float, str]:
        return evaluate_answer_rubric(question=question, answer_text=answer_text)


