# apps/documents/vector/extractor.py

import os
from typing import Optional

from pypdf import PdfReader
from docx import Document as DocxDocument


SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt"}


class TextExtractionError(Exception):
    pass


def extract_text_from_file(file_field) -> Optional[str]:
    """
    Extract plain text from a Django FileField.

    Returns:
        str | None
    """
    file_path = file_field.path
    _, ext = os.path.splitext(file_path)
    ext = ext.lower()

    if ext not in SUPPORTED_EXTENSIONS:
        return None

    try:
        if ext == ".pdf":
            return _extract_pdf(file_path)

        if ext == ".docx":
            return _extract_docx(file_path)

        if ext == ".txt":
            return _extract_txt(file_path)

    except Exception as e:
        # Never crash the system for vectorization
        raise TextExtractionError(str(e))

    return None


def _extract_pdf(path: str) -> str:
    reader = PdfReader(path)
    text_parts = []

    for page in reader.pages:
        text = page.extract_text()
        if text:
            text_parts.append(text)

    return "\n".join(text_parts).strip()


def _extract_docx(path: str) -> str:
    doc = DocxDocument(path)
    return "\n".join(
        para.text for para in doc.paragraphs if para.text.strip()
    ).strip()


def _extract_txt(path: str) -> str:
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read().strip()
