"""Program SQL loads the public catalogue used by matching tools.

retrieval.py asks for brief program rows, ordered by pgvector distance when
it has a query embedding; the workflow asks for full details
after filtering. This file owns database access, not scoring decisions.
"""

from uuid import UUID
from typing import Any

from sqlalchemy import bindparam, text

from apps.api.database import SessionLocal
from apps.api.schemas.agent_tools import (
    MAX_CANDIDATES, GetProgramDetailsInput, GetProgramDetailsOutput,
    ProgramDetails,
)


_SUMMARY_COLUMNS = """id AS program_id, name, university, country, degree_type,
       department, description, research_areas, official_website"""


async def load_program_summaries(
    query_embedding: list[float] | None = None,
) -> list[dict[str, Any]]:
    """Read public search fields, nearest first when a query vector is given.

    Each row carries ``semantic_score`` (cosine similarity, or None when no
    vector was given or the program has no embedding yet).
    """

    params: dict[str, Any] = {"catalogue_limit": MAX_CANDIDATES}
    if query_embedding is None:
        statement = text(f"""
            SELECT {_SUMMARY_COLUMNS}, NULL AS semantic_score
            FROM programs ORDER BY university ASC, name ASC, id ASC
            LIMIT :catalogue_limit
        """)
    else:
        # pgvector's <=> is cosine distance, so 1 - distance is similarity.
        # The vector travels as text and is cast in SQL, because asyncpg has
        # no built-in encoder for the vector type.
        # ponytail: degree filtering runs in Python after this LIMIT; fine for
        # a catalogue under MAX_CANDIDATES, move it into WHERE once it grows.
        statement = text(f"""
            SELECT {_SUMMARY_COLUMNS},
                   1 - (embedding <=> CAST(CAST(:query_embedding AS text) AS vector))
                       AS semantic_score
            FROM programs
            ORDER BY embedding <=> CAST(CAST(:query_embedding AS text) AS vector)
                         ASC NULLS LAST,
                     id ASC
            LIMIT :catalogue_limit
        """)
        params["query_embedding"] = "[" + ",".join(map(str, query_embedding)) + "]"
    async with SessionLocal() as session:
        result = await session.execute(statement, params)
        return [dict(row) for row in result.mappings().all()]


async def get_program_details(
    payload: GetProgramDetailsInput,
) -> GetProgramDetailsOutput:
    """Load detailed evidence for candidate IDs and preserve requested order."""

    # Expanding bound parameters safely create one placeholder per UUID.
    statement = text("""
        SELECT id AS program_id, name, university, country, degree_type,
               department, description, research_areas, duration_months,
               annual_tuition_and_fees, annual_living_expenses, min_gpa,
               min_toefl, min_ielts, gre_required, climate, living_experience,
               job_placement_score, phd_pathway_detail, official_website
        FROM programs WHERE id IN :program_ids
    """).bindparams(bindparam("program_ids", expanding=True))
    async with SessionLocal() as session:
        result = await session.execute(
            statement, {"program_ids": payload.program_ids}
        )
        rows = result.mappings().all()

    by_id: dict[UUID, ProgramDetails] = {
        row["program_id"]: ProgramDetails.model_validate(dict(row)) for row in rows
    }
    return GetProgramDetailsOutput(
        programs=[by_id[key] for key in payload.program_ids if key in by_id],
        missing_program_ids=[key for key in payload.program_ids if key not in by_id],
    )
