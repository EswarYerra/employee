# apps/documents/vector/service.py

from typing import List

from django.db import transaction

from apps.documents.models import DocumentEmbedding
from apps.documents.vector.extractor import extract_text_from_file
from apps.documents.vector.chunker import chunk_text
from apps.documents.vector.embedder import embed_texts


@transaction.atomic
def vectorize_document_version(
    *,
    document_version,
    user,
):
    """
    Vectorize a single DocumentVersion and store embeddings.

    Safe to run multiple times (idempotent per version).
    """

    document = document_version.document
    tenant = document.tenant

    # 1️⃣ Extract text
    text = extract_text_from_file(document_version.file)
    if not text:
        return 0

    # 2️⃣ Chunk text
    chunks = chunk_text(text)
    if not chunks:
        return 0

    # 3️⃣ Generate embeddings
    vectors = embed_texts(chunks)

    created_count = 0

    # 4️⃣ Store embeddings
    for idx, (chunk_text_value, vector) in enumerate(
        zip(chunks, vectors)
    ):
        # Prevent duplicate embeddings for same version
        exists = DocumentEmbedding.objects.filter(
            tenant=tenant,
            document=document,
            document_version=document_version,
            chunk_index=idx,
        ).exists()

        if exists:
            continue

        DocumentEmbedding.objects.create(
            tenant=tenant,
            document=document,
            document_version=document_version,
            chunk_index=idx,
            text=chunk_text_value,
            vector=vector,
            created_by=user,
        )
        created_count += 1

    return created_count
