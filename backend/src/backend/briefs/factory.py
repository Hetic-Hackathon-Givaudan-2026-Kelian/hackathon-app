from backend.briefs.port import BriefRepository
from backend.config import settings


def build_brief_repository() -> BriefRepository:
    from backend.briefs.adapters.file_store import FileBriefStore

    return FileBriefStore(settings.briefs_dir)
