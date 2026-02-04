# apps/documents/vector/chunker.py

from typing import List


DEFAULT_CHUNK_SIZE = 400
DEFAULT_OVERLAP = 50


def chunk_text(
    text: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    overlap: int = DEFAULT_OVERLAP,
) -> List[str]:
    """
    Split text into overlapping word-based chunks.

    Returns:
        List[str]
    """

    if not text:
        return []

    words = text.split()
    chunks = []

    start = 0
    total_words = len(words)

    while start < total_words:
        end = start + chunk_size
        chunk_words = words[start:end]

        if chunk_words:
            chunks.append(" ".join(chunk_words))

        # move start forward with overlap
        start = end - overlap
        if start < 0:
            start = 0

    return chunks
