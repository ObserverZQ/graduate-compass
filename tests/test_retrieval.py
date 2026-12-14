"""Hybrid retrieval: the semantic/lexical blend and the lexical fallback."""

import unittest
from unittest.mock import AsyncMock, patch
from uuid import UUID

from apps.api.schemas.agent_tools import SearchProgramsInput
from apps.api.services.matching import retrieval


def row(name: str, description: str, semantic: float | None) -> dict:
    return {
        "program_id": UUID(int=len(name)), "name": name, "university": "Uni",
        "country": "USA", "degree_type": "MS", "department": None,
        "description": description, "research_areas": None,
        "official_website": None, "semantic_score": semantic,
    }


class BlendTests(unittest.TestCase):
    def test_weights_and_bounds(self) -> None:
        self.assertAlmostEqual(retrieval.blend_relevance(0.5, 1.0), 0.65)
        self.assertEqual(retrieval.blend_relevance(None, 0.4), 0.4)
        self.assertLessEqual(retrieval.blend_relevance(1.0, 1.0), 1.0)
        self.assertEqual(retrieval.blend_relevance(-0.2, 0.0), 0.0)


class SearchTests(unittest.IsolatedAsyncioTestCase):
    async def test_meaning_beats_missing_keywords(self) -> None:
        """A same-meaning program with no shared words outranks a weak keyword hit."""
        rows = [
            row("Data", "vision course", 0.10),
            row("Imaging", "deep learning for image recognition", 0.90),
        ]
        with (
            patch.object(retrieval, "embed_query", AsyncMock(return_value=[0.1])),
            patch.object(retrieval, "load_program_summaries", AsyncMock(return_value=rows)),
        ):
            out = await retrieval.search_programs(
                SearchProgramsInput(query="computer vision", limit=5)
            )
        self.assertEqual(out.candidates[0].name, "Imaging")
        self.assertEqual(out.candidates[0].retrieval_evidence[0].source_field, "embedding")

    async def test_embedding_failure_falls_back_to_lexical(self) -> None:
        load = AsyncMock(return_value=[row("Vision", "computer vision", None)])
        with (
            patch.object(retrieval, "embed_query", AsyncMock(return_value=None)),
            patch.object(retrieval, "load_program_summaries", load),
        ):
            out = await retrieval.search_programs(
                SearchProgramsInput(query="computer vision", limit=5)
            )
        load.assert_awaited_once_with(None)
        self.assertEqual(out.candidates[0].retrieval_score, 1.0)


if __name__ == "__main__":
    unittest.main()
