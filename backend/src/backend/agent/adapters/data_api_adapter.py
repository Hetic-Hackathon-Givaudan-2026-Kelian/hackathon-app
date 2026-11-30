from collections.abc import AsyncIterator

from pydantic import ValidationError

from backend.agent.events import (
    AgentEvent,
    AnswerSource,
    DoneEvent,
    ErrorEvent,
    Message,
    TextEvent,
    ToolCallEvent,
    ToolResultEvent,
)
from backend.services.data_client import AskResponse, DataApiError, ask_assistant


def events_from_answer(response: AskResponse, source: AnswerSource) -> list[AgentEvent]:
    """Traduit une réponse de l'API data en événements pour le front."""
    events: list[AgentEvent] = [TextEvent(content=response.answer, source=source)]

    if response.suggestions:
        events.append(
            ToolResultEvent(tool_name="suggestions", result=response.suggestions)
        )

    if response.status == "recommendations_ready" and response.sources:
        events.append(
            ToolResultEvent(
                tool_name="recommend_aromas",
                result=[source.model_dump() for source in response.sources],
            )
        )

    events.append(DoneEvent())
    return events


class DataApiAgent:
    """Agent qui délègue la conversation à l'assistant de l'API data (/ask)."""

    async def run(
        self, message: str, history: list[Message]
    ) -> AsyncIterator[AgentEvent]:
        yield ToolCallEvent(
            tool_name="search_catalogue",
            arguments={"question": message},
        )

        try:
            response = await ask_assistant(message, [m.model_dump() for m in history])
        except (DataApiError, ValidationError):
            yield ErrorEvent(
                message="L'assistant est momentanément indisponible. Réessayez dans un instant."
            )
            return

        source = AnswerSource(kind="direct", model=response.model)
        for event in events_from_answer(response, source):
            yield event
