"""Reference data that is safe to load in every environment (including production).

Colleges are deliberately NOT here: real institutions are loaded with
`python -m src.seed.import_colleges <file.csv>`, and fictional development
colleges live in dev_seed_data.py.
"""

DEPARTMENTS = [
    "Computer Science and Engineering",
    "Information Technology",
    "Electronics and Communication Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Electrical and Electronics Engineering",
]

CATEGORIES = [
    "Academic Equipment",
    "Calculators",
    "Drafters",
    "Books",
    "Lab Equipment",
    "Electronics",
    "Laptops",
    "Mobile Phones",
    "Furniture",
    "Bicycles",
    "Sports Equipment",
    "Accessories",
    "Hostel Items",
    "Stationery",
    "Other",
]
