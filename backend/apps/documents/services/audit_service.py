import logging

logger = logging.getLogger("documents.audit")

def log_action(*, user, action, document):
    logger.info(
        f"[DOC-AUDIT] user={user.id} action={action} doc={document.id}"
    )
