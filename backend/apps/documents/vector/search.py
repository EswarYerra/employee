from typing import List
import math

from apps.documents.models import DocumentEmbedding
from apps.documents.vector.embedder import embed_texts
from apps.documents.services.access_service import can_view


def cosine_similarity(a: List[float], b: List[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    return dot / (norm_a * norm_b)


def semantic_search(
    *,
    query: str,
    user,
    limit: int = 10,
):
    """
    Tenant-safe, RBAC-safe semantic search
    """

    tenant = user.tenant

    # 1️⃣ Embed query
    query_vector = embed_texts([query])[0]

    # 2️⃣ Fetch embeddings (tenant-isolated)
    embeddings = (
        DocumentEmbedding.objects
        .filter(tenant=tenant, is_active=True)
        .select_related("document")
    )

    scored_docs = {}

    # 3️⃣ Score embeddings
    for emb in embeddings:
        doc = emb.document

        # RBAC check
        if not can_view(user, doc):
            continue

        score = cosine_similarity(query_vector, emb.vector)

        # Keep best score per document
        if doc.id not in scored_docs:
            scored_docs[doc.id] = {
                "document": doc,
                "score": score,
            }
        else:
            scored_docs[doc.id]["score"] = max(
                scored_docs[doc.id]["score"],
                score,
            )

        # usage tracking
        emb.usage_count += 1
        emb.save(update_fields=["usage_count"])

    # 4️⃣ Sort results
    results = sorted(
        scored_docs.values(),
        key=lambda x: x["score"],
        reverse=True
    )

    return results[:limit]
