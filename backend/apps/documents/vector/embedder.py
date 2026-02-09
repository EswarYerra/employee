# apps/documents/vector/embedder.py

from typing import List
from sentence_transformers import SentenceTransformer

# Load model once (important for performance)
_MODEL = SentenceTransformer("all-MiniLM-L6-v2")


def embed_texts(texts: List[str]) -> List[List[float]]:
    """
    Convert list of text chunks into embedding vectors.

    Returns:
        List of vectors (list of floats)
    """
    if not texts:
        return []

    embeddings = _MODEL.encode(
        texts,
        show_progress_bar=False,
        normalize_embeddings=True,
    )

    # Convert numpy arrays to Python lists
    return [embedding.tolist() for embedding in embeddings]
