import os
import uuid

BASE_STORAGE_PATH = "storage/tenants"

def generate_document_path(tenant_id, owner_type, owner_id, filename):
    ext = filename.split(".")[-1]
    unique_name = f"{uuid.uuid4()}.{ext}"

    if owner_type == "EMPLOYEE":
        return f"{BASE_STORAGE_PATH}/tenant_{tenant_id}/employees/{owner_id}/{unique_name}"

    if owner_type == "DEPARTMENT":
        return f"{BASE_STORAGE_PATH}/tenant_{tenant_id}/departments/{owner_id}/{unique_name}"

    return f"{BASE_STORAGE_PATH}/tenant_{tenant_id}/system/{unique_name}"
