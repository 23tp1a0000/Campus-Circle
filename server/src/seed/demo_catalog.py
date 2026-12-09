"""Fictional campus marketplace catalogue for demos and local verification.

DEVELOPMENT / TEST ONLY. The runner refuses to load this when
``APP_ENV=production`` because these accounts have known passwords and the
listings are invented.

Everything here is deterministic: slugs are stable, so re-running the seeder
updates the same rows instead of piling up duplicates. Each listing declares
which bundled photo it uses (see ``demo_media/``) so a fresh clone renders a
fully populated marketplace with real product imagery and no external
requests.
"""

from __future__ import annotations

from typing import TypedDict


class UserSpec(TypedDict):
    key: str
    full_name: str
    username: str
    phone: str
    email: str
    department: str
    year_of_study: int
    is_verified: bool
    bio: str


class ListingSpec(TypedDict):
    slug: str
    title: str
    category: str
    price: int
    negotiable: bool
    condition: str
    status: str
    location: str
    photo: str
    age_days: int
    views: int
    description: str


class ConversationSpec(TypedDict):
    listing: str
    buyer: str
    muted: bool
    messages: list[dict[str, object]]


class NotificationSpec(TypedDict, total=False):
    type: str
    message: str
    is_read: bool
    minutes_ago: int
    conversation: int
    listing: str
    actor: str


# --------------------------------------------------------------------- people
# The demo seller owns the catalogue; the buyer is used for conversations,
# saved items and offers so every screen has plausible activity.
DEMO_SELLER: UserSpec = {
    "key": "seller",
    "full_name": "Aarav Menon",
    "username": "demo_seller",
    "phone": "+919876500001",
    "email": "aarav.menon@example.edu",
    "department": "Electronics and Communication Engineering",
    "year_of_study": 4,
    "is_verified": True,
    "bio": (
        "Final-year ECE student. Selling gear I no longer use — everything is "
        "kept clean and I reply within the hour between classes."
    ),
}

DEMO_BUYERS: list[UserSpec] = [
    {
        "key": "buyer",
        "full_name": "Diya Sharma",
        "username": "demo_buyer",
        "phone": "+919876500002",
        "email": "diya.sharma@example.edu",
        "department": "Computer Science and Engineering",
        "year_of_study": 2,
        "is_verified": True,
        "bio": "Second-year CSE. Always hunting for good second-hand lab gear.",
    },
    {
        "key": "buyer2",
        "full_name": "Kabir Reddy",
        "username": "demo_buyer2",
        "phone": "+919876500003",
        "email": "kabir.reddy@example.edu",
        "department": "Mechanical Engineering",
        "year_of_study": 3,
        "is_verified": False,
        "bio": "Mech third-year. Cycling to class every day.",
    },
]

DEMO_PASSWORD = "Str0ng!Passw0rd"

# ------------------------------------------------------------------- listings
# price is in rupees. ``photo`` maps to src/seed/demo_media/<photo>.jpg, which
# is uploaded into object storage on first run and attached as the primary
# image. ``age_days`` backdates created_at so the feed looks lived-in.
DEMO_LISTINGS: list[ListingSpec] = [
    {
        "slug": "casio-fx-991cw-classwiz",
        "title": "Casio FX-991CW ClassWiz Scientific Calculator",
        "category": "Calculators",
        "price": 1150,
        "negotiable": True,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "calculators",
        "age_days": 2,
        "views": 214,
        "description": (
            "Bought last semester for Engineering Mathematics and barely used it — "
            "the screen still has its factory film on. 540+ functions, natural "
            "textbook display, and the ClassWiz spreadsheet view that makes "
            "statistics labs painless.\n\n"
            "Comes with the hard slide cover, the original quick-start guide and a "
            "fresh CR2032 cell. Every key works, no scratches on the display. "
            "Perfect for first-years who do not want to pay full price."
        ),
    },
    {
        "slug": "dell-inspiron-15-3520",
        "title": "Dell Inspiron 15 3520 — i5 12th Gen, 16GB RAM",
        "category": "Laptops",
        "price": 34500,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "laptops",
        "age_days": 4,
        "views": 486,
        "description": (
            "My daily driver for two years — runs VS Code, Docker, Android Studio "
            "and a dozen Chrome tabs without complaint. Specs: Core i5-1235U, 16GB "
            'DDR4, 512GB NVMe SSD, 15.6" FHD panel, backlit keyboard.\n\n'
            "Battery holds about 4 hours of coursework use. There is a small scuff "
            "on the lid corner (photographed), the hinge is tight and the screen is "
            "flawless. Ships with the original 65W charger and a fresh Windows 11 "
            "install; I will set up your college account before you leave."
        ),
    },
    {
        "slug": "engineering-drawing-kit",
        "title": "Engineering Drawing Kit — Compass, Divider, Set Squares",
        "category": "Drafters",
        "price": 380,
        "negotiable": False,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Mechanical Workshop",
        "photo": "stationery",
        "age_days": 1,
        "views": 132,
        "description": (
            "Complete first-year drawing set: bow compass, divider, two set squares "
            "(45° and 30-60°), protractor, French curve and a 15cm scale ruler in a "
            "zip case.\n\n"
            "Used for exactly one semester of Engineering Graphics. The compass "
            "needle is sharp and the joints hold their angle perfectly. Case zip "
            "works smoothly. Nothing missing — I checked against the box list."
        ),
    },
    {
        "slug": "hero-sprint-riot-26t",
        "title": "Hero Sprint Riot 26T — 21 Speed, Dual Disc Brakes",
        "category": "Bicycles",
        "price": 8900,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Cycle Stand, Gate 2",
        "photo": "bicycles",
        "age_days": 6,
        "views": 371,
        "description": (
            "Bought in second year to commute from the hostel to the main block — "
            "about 8km a day. 26T frame with 21 Shimano gears, front suspension and "
            "dual disc brakes. Both tyres were replaced three months ago and still "
            "have deep tread.\n\n"
            "Recently serviced: new chain, gear indexing tuned, brake pads adjusted. "
            "There is some paint chipping near the rear dropout from the lock, "
            "otherwise straight and rust-free. Includes the cable lock and a saddle "
            "cover. Selling because I am graduating."
        ),
    },
    {
        "slug": "gate-cse-textbook-set",
        "title": "GATE CSE 2025 Prep Set — 6 Books, Barely Marked",
        "category": "Books",
        "price": 1650,
        "negotiable": True,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "books",
        "age_days": 3,
        "views": 298,
        "description": (
            "Full self-study set that got me through GATE CSE: Engineering "
            "Mathematics, Discrete Maths, Data Structures, Operating Systems, DBMS "
            "and Computer Networks.\n\n"
            "Only pencil annotations in the first two chapters of Maths — everything "
            "else is clean. No torn pages, no water damage, bindings all tight. "
            "Selling the set together; I would rather it goes to someone who will "
            "actually finish it than sit on my shelf."
        ),
    },
    {
        "slug": "chemistry-lab-glassware-kit",
        "title": "Chemistry Lab Glassware Kit — 18 Pieces",
        "category": "Lab Equipment",
        "price": 1250,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Science Block, Lab 3",
        "photo": "lab-equipment",
        "age_days": 8,
        "views": 176,
        "description": (
            "Borosilicate glassware set: 250ml and 500ml beakers, conical flasks, "
            "graduated cylinders, a burette and six test tubes with a rack.\n\n"
            "All pieces are heat-resistant 3.3 borosilicate — no chips, no cracks, "
            "and the graduations are still legible. I cleaned everything with "
            "distilled water and it is ready to use. Ideal for first-year chemistry "
            "practicals or a home titration setup."
        ),
    },
    {
        "slug": "study-table-solid-wood",
        "title": "Solid Wood Study Table — 4ft, Two Drawers",
        "category": "Furniture",
        "price": 3200,
        "negotiable": True,
        "condition": "GOOD",
        "status": "RESERVED",
        "location": "Hostel Block D, Room 214",
        "photo": "furniture",
        "age_days": 11,
        "views": 244,
        "description": (
            "Sturdy sheesham study table, 4ft by 2ft, with a wide drawer and a "
            "smaller side drawer. Survived three years of hostel life including two "
            "moves — the joints are still rock solid.\n\n"
            "Some surface marks on the top from a hot mug, photographed honestly. "
            "Sanded and re-oiled last month so it looks much better than the marks "
            "suggest. You will need two people and a staircase-friendly van; I can "
            "help carry it down to the gate."
        ),
    },
    {
        "slug": "sony-wh-1000xm4-headphones",
        "title": "Sony WH-1000XM4 Noise Cancelling Headphones",
        "category": "Electronics",
        "price": 12900,
        "negotiable": False,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "electronics",
        "age_days": 5,
        "views": 612,
        "description": (
            "The best study investment I made — ANC is good enough to delete a "
            "canteen at lunch hour. About 30 hours of battery per charge, USB-C, "
            "multipoint pairing so it holds my laptop and phone at once.\n\n"
            "Ear pads were replaced in July (genuine Sony cushions), so no flaking. "
            "Original carry case, 3.5mm cable and USB-C cable included. No dents or "
            "scuffs. Firm on price — I already dropped it from what I paid."
        ),
    },
    {
        "slug": "smartphone-128gb-blue",
        "title": "Redmi Note 12 5G — 8GB/128GB, Blue",
        "category": "Mobile Phones",
        "price": 10500,
        "negotiable": True,
        "condition": "GOOD",
        "status": "SOLD",
        "location": "Hostel Block D, Room 214",
        "photo": "mobile-phones",
        "age_days": 21,
        "views": 833,
        "description": (
            "Used for a year as a second phone for lab work — 8GB RAM, 128GB "
            "storage, AMOLED 120Hz display and a 5000mAh battery that still lasts a "
            "full day of lectures.\n\n"
            "Screen is clean, no dead pixels or scratches (tempered glass applied "
            "from day one). Back panel has light scuffs. Includes the 33W charger "
            "and a case. Factory reset and signed out of everything before handover."
        ),
    },
    {
        "slug": "cosco-cricket-kit",
        "title": "Cosco Cricket Kit — English Willow Bat, Pads, Gloves",
        "category": "Sports Equipment",
        "price": 2100,
        "negotiable": True,
        "condition": "FAIR",
        "status": "ACTIVE",
        "location": "Sports Ground Pavilion",
        "photo": "sports-equipment",
        "age_days": 9,
        "views": 189,
        "description": (
            "Full weekend-cricket kit from two inter-college tournaments: full-size "
            "English willow bat (with a proper oiled finish), batting pads, batting "
            "gloves, a thigh guard and the kit bag.\n\n"
            "Honestly rated FAIR — the bat has a well-used edges and the pads show "
            "the usual scuffs, but nothing is broken and the gloves are still soft. "
            "Great for first-years who want to play without buying new. Bat has "
            "plenty of innings left in it."
        ),
    },
    {
        "slug": "electric-kettle-hostel",
        "title": "Stainless Steel Electric Kettle — 1.5L",
        "category": "Hostel Items",
        "price": 620,
        "negotiable": False,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "hostel-items",
        "age_days": 7,
        "views": 158,
        "description": (
            "1.5L stainless steel kettle with auto shut-off and boil-dry protection "
            "— the one thing every hostel room needs for Maggi at 1am.\n\n"
            "Boils a full litre in about five minutes on the standard 16A socket. "
            "Used for one academic year; the element is descaled with citric acid and "
            "the base is clean. Small dent on the lower body, photographed, does not "
            "affect anything. Cord included."
        ),
    },
    {
        "slug": "casio-fx-82ms-second",
        "title": "Casio FX-82MS Scientific Calculator",
        "category": "Calculators",
        "price": 420,
        "negotiable": True,
        "condition": "FAIR",
        "status": "SOLD",
        "location": "Central Library, Block C",
        "photo": "calculators",
        "age_days": 34,
        "views": 402,
        "description": (
            "The classic first-year calculator — two-line display, 240 functions, "
            "everything the Engineering Maths syllabus needs.\n\n"
            "Well used: the S-V.P.A.M. label has worn off and the cover is "
            "scratched, but every key registers and the display is crisp. Battery "
            "replaced last month. Was my backup unit; sold within a day."
        ),
    },
]

# ------------------------------------------------------------------- activity
# Conversations run against a listing owned by the seller so the demo buyer
# sees a realistic thread. `messages` alternate seller/buyer by `from`.
DEMO_CONVERSATIONS: list[ConversationSpec] = [
    {
        "listing": "casio-fx-991cw-classwiz",
        "buyer": "buyer",
        "muted": False,
        "messages": [
            {"from": "buyer", "text": "Hi! Is the ClassWiz still available?", "minutes_ago": 180},
            {
                "from": "seller",
                "text": "Hey Diya — yes it is. Barely used, screen film is still on.",
                "minutes_ago": 174,
            },
            {"from": "buyer", "text": "Nice. Would you take ₹1000 for it?", "minutes_ago": 168},
            {
                "from": "seller",
                "text": "₹1100 and I will throw in the quick-start guide? It is already in the box.",
                "minutes_ago": 160,
            },
            {
                "from": "buyer",
                "text": "Deal. Can I pick it up near the library tomorrow around 4?",
                "minutes_ago": 42,
            },
        ],
    },
    {
        "listing": "dell-inspiron-15-3520",
        "buyer": "buyer2",
        "muted": False,
        "messages": [
            {
                "from": "buyer2",
                "text": "Does the Inspiron have the backlit keyboard?",
                "minutes_ago": 900,
            },
            {
                "from": "seller",
                "text": "It does — the 3520 variant with the i5 comes with it.",
                "minutes_ago": 880,
            },
            {
                "from": "buyer2",
                "text": "And how old is the SSD? Wondering if I should budget a replacement.",
                "minutes_ago": 120,
            },
        ],
    },
    {
        "listing": "hero-sprint-riot-26t",
        "buyer": "buyer",
        "muted": True,
        "messages": [
            {
                "from": "buyer",
                "text": "Is the cycle good for a 5ft 6in rider?",
                "minutes_ago": 3000,
            },
            {
                "from": "seller",
                "text": "Yes — I am 5ft 8in and the seat has plenty of range either way.",
                "minutes_ago": 2940,
            },
        ],
    },
]

# Notifications land on the demo seller so the Notifications screen is full.
DEMO_NOTIFICATIONS: list[NotificationSpec] = [
    {
        "type": "new_message",
        "conversation": 0,
        "message": "Diya Sharma: Deal. Can I pick it up near the library tomorrow around 4?",
        "is_read": False,
        "minutes_ago": 42,
    },
    {
        "type": "listing_favorited",
        "listing": "dell-inspiron-15-3520",
        "actor": "buyer",
        "message": "Diya Sharma saved your Dell Inspiron 15 3520",
        "is_read": False,
        "minutes_ago": 95,
    },
    {
        "type": "new_message",
        "conversation": 1,
        "message": "Kabir Reddy: And how old is the SSD? Wondering if I should budget a replacement.",
        "is_read": False,
        "minutes_ago": 120,
    },
    {
        "type": "listing_favorited",
        "listing": "sony-wh-1000xm4-headphones",
        "actor": "buyer2",
        "message": "Kabir Reddy saved your Sony WH-1000XM4",
        "is_read": True,
        "minutes_ago": 260,
    },
    {
        "type": "report_update",
        "listing": "cosco-cricket-kit",
        "message": "Your report on a duplicate listing was reviewed — no action needed.",
        "is_read": True,
        "minutes_ago": 1500,
    },
    {
        "type": "new_message",
        "conversation": 2,
        "message": "Diya Sharma: Is the cycle good for a 5ft 6in rider?",
        "is_read": True,
        "minutes_ago": 3000,
    },
]

# Saved items for the buyer, so Favorites and the saved counters are populated.
DEMO_FAVORITES: list[tuple[str, str]] = [
    ("buyer", "dell-inspiron-15-3520"),
    ("buyer", "sony-wh-1000xm4-headphones"),
    ("buyer", "gate-cse-textbook-set"),
    ("buyer2", "hero-sprint-riot-26t"),
    ("buyer2", "chemistry-lab-glassware-kit"),
]
