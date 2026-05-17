"""IRDAI / OECD / NAIC regulatory data integration layer."""

from typing import Any

import httpx

from app.config import settings

# Curated reference datasets (offline fallbacks when external APIs are unavailable)
IRDAI_INSURER_REGISTRY = [
    {"code": "LIC", "name": "Life Insurance Corporation of India", "type": "life"},
    {"code": "NIC", "name": "New India Assurance", "type": "general"},
    {"code": "STAR", "name": "Star Health and Allied Insurance", "type": "health"},
]

OECD_HEALTH_INDICATORS = [
    {"indicator": "HEALTH_SPENDING_PC", "country": "IND", "value": 75.0, "unit": "USD PPP"},
    {"indicator": "LIFE_EXPECT", "country": "IND", "value": 70.8, "unit": "years"},
    {"indicator": "HOSP_BEDS", "country": "IND", "value": 0.5, "unit": "per 1000"},
]

NAIC_INSURANCE_GUIDELINES = [
    {"id": "NAIC-H-01", "title": "Health Insurance Reserves", "jurisdiction": "US"},
    {"id": "NAIC-H-02", "title": "Claims Filing Standards", "jurisdiction": "US"},
    {"id": "NAIC-H-03", "title": "Consumer Complaint Handling", "jurisdiction": "US"},
]


async def fetch_irdai_insurers() -> list[dict[str, Any]]:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{settings.IRDAI_API_BASE}/insurers")
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list):
                    return data
    except (httpx.HTTPError, ValueError):
        pass
    return IRDAI_INSURER_REGISTRY


async def fetch_oecd_health_stats(country: str = "IND") -> list[dict[str, Any]]:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            url = f"{settings.OECD_HEALTH_BASE}/HEALTH_STAT/{country}"
            resp = await client.get(url)
            if resp.status_code == 200:
                return resp.json().get("data", [])
    except (httpx.HTTPError, ValueError):
        pass
    return [i for i in OECD_HEALTH_INDICATORS if i.get("country") == country]


async def fetch_naic_guidelines() -> list[dict[str, Any]]:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{settings.NAIC_API_BASE}/guidelines/health")
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list):
                    return data
    except (httpx.HTTPError, ValueError):
        pass
    return NAIC_INSURANCE_GUIDELINES


def validate_claim_against_regulatory(amount: float, insurer_code: str | None) -> dict[str, Any]:
    """Apply basic regulatory checks for claim submission."""
    warnings: list[str] = []
    if amount > 500_000:
        warnings.append("High-value claim requires additional IRDAI documentation.")
    if insurer_code and insurer_code not in {i["code"] for i in IRDAI_INSURER_REGISTRY}:
        warnings.append("Insurer not found in IRDAI registry; manual review required.")
    return {
        "valid": len(warnings) == 0 or amount <= 500_000,
        "warnings": warnings,
        "regulatory_framework": ["IRDAI", "OECD-Health", "NAIC"],
    }
