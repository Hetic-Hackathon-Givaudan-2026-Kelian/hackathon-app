from backend.briefs.port import BriefRepository


def build_brief_repository() -> BriefRepository:
    from backend.briefs.adapters.postgres_store import PostgresBriefStore

    return PostgresBriefStore()
