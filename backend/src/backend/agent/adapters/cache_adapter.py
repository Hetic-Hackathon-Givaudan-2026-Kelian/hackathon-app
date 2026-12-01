from collections.abc import AsyncIterator

from backend.agent.adapters.data_api_adapter import events_from_answer
from backend.agent.events import (
    AgentEvent,
    AnswerSource,
    DoneEvent,
    Message,
    TextEvent,
    ToolCallEvent,
    ToolResultEvent,
)
from backend.services.answer_cache import AnswerCache, record_missed_question

OUT_OF_DEMO = (
    "Cette réponse ne fait pas partie de la démonstration. "
    "En production, Umi y répondrait en direct. Choisissez une des réponses proposées."
)


class CacheAgent:
    """Agent qui sert les réponses pré-calculées de l'API data (production, sans IA en direct)."""

    def __init__(self) -> None:
        self._cache = AnswerCache()

    def starters(self) -> list[str]:
        return self._cache.next_messages([])

    async def run(
        self, message: str, history: list[Message]
    ) -> AsyncIterator[AgentEvent]:
        yield ToolCallEvent(
            tool_name="search_catalogue",
            arguments={"question": message},
        )

        conversation = [m.content for m in history if m.role == "user"] + [message]
        entry = self._cache.get(conversation)

        if entry is None:
            record_missed_question(conversation)
            yield TextEvent(
                content=OUT_OF_DEMO, source=AnswerSource(kind="unavailable")
            )
            options = self._cache.next_messages(conversation[:-1]) or self.starters()
            if options:
                yield ToolResultEvent(tool_name="suggestions", result=options)
            yield DoneEvent()
            return

        source = AnswerSource(
            kind="cache",
            model=entry.response.model,
            generated_at=entry.generated_at,
        )
        # Les suggestions viennent des parcours de démo : le client reste dans le cache.
        entry.response.suggestions = self._cache.next_messages(conversation)
        for event in events_from_answer(entry.response, source):
            yield event
