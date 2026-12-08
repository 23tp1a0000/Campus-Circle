"""DEVELOPMENT / TEST ONLY — fictional institutions.

These records exist so the registration flow can be exercised on a developer
machine before real colleges are imported. They are never loaded by the default
seed and the runner refuses to load them when APP_ENV=production.
"""

DEV_COLLEGES = [
    {
        "name": "Example Engineering College",
        "short_name": "EEC",
        "city": "Hyderabad",
        "state": "Telangana",
        "country": "India",
    },
    {
        "name": "Example University",
        "short_name": "EU",
        "city": "Hyderabad",
        "state": "Telangana",
        "country": "India",
    },
]
