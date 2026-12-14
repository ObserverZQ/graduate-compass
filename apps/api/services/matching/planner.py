"""The planner is the one model decision in matching: what to search for.

It reads the reviewed profile and either writes a focused search query or
stops the run to ask the applicant for a missing field of study. It never
filters, scores, or ranks; deterministic tools own those. The workflow treats
a None result as "planner unavailable" and searches with profile text instead,
so matching never depends on the model being up.
"""

import json
import logging

from openai import OpenAIError
from pydantic import ValidationError

from apps.api.clients import deepseek
from apps.api.prompts.search_planning import PLANNING_PROMPT
from apps.api.schemas.agent_tools import SearchPlan
from apps.api.schemas.profile import ApplicantProfile


logger = logging.getLogger(__name__)

# Least data: direction-bearing fields only. Name, GPA, and test scores never
# reach the planner because they cannot change what to search for.
_PLANNER_FIELDS = {
    "target_degrees", "research_interests", "work_experiences",
    "research_experiences", "preferences",
}


async def plan_search(profile: ApplicantProfile) -> SearchPlan | None:
    """Return the model's validated plan, or None so the caller falls back."""

    facts = profile.model_dump(mode="json", include=_PLANNER_FIELDS)
    try:
        response = await deepseek.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "system", "content": PLANNING_PROMPT},
                {"role": "user", "content": json.dumps(facts, ensure_ascii=False)},
            ],
            response_format={"type": "json_object"},
            temperature=0,
            timeout=20,
        )
        return SearchPlan.model_validate_json(response.choices[0].message.content or "")
    except (OpenAIError, ValidationError):
        logger.warning("Search planning failed; using profile text", exc_info=True)
        return None
