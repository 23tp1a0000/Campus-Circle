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
    {
        "key": "buyer3",
        "full_name": "Ananya Iyer",
        "username": "demo_buyer3",
        "phone": "+919876500004",
        "email": "ananya.iyer@example.edu",
        "department": "Electrical and Electronics Engineering",
        "year_of_study": 1,
        "is_verified": True,
        "bio": "First-year EEE. Setting up a study desk from scratch, one deal at a time.",
    },
    {
        "key": "buyer4",
        "full_name": "Rohit Verma",
        "username": "demo_buyer4",
        "phone": "+919876500005",
        "email": "rohit.verma@example.edu",
        "department": "Information Technology",
        "year_of_study": 4,
        "is_verified": True,
        "bio": "Final-year IT. Selling off my hostel room before graduation.",
    },
    {
        "key": "buyer5",
        "full_name": "Sneha Nair",
        "username": "demo_buyer5",
        "phone": "+919876500006",
        "email": "sneha.nair@example.edu",
        "department": "Chemical Engineering",
        "year_of_study": 2,
        "is_verified": False,
        "bio": "Chem second-year. Lab reports all week, thrifting on weekends.",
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
    # ---------------------------------------------------- Academic Equipment
    {
        "slug": "wacom-drawing-tablet",
        "title": "Wacom Intuos Drawing Tablet — Pen Included",
        "category": "Academic Equipment",
        "price": 4200,
        "negotiable": True,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Design Studio, Block B",
        "photo": "tablet",
        "age_days": 3,
        "views": 187,
        "description": (
            "Intuos tablet with the pressure-sensitive pen and a spare nib kit. "
            "Bought for a UI/UX elective and used for about six weeks.\n\n"
            "Works out of the box on Windows, macOS and Linux. USB cable and the "
            "original pen holder are included; the surface has no scratches "
            "because I always used the pen, never a stylus substitute."
        ),
    },
    {
        "slug": "a2-drawing-board",
        "title": "A2 Drawing Board with T-Square — 6 Adjustable Angles",
        "category": "Academic Equipment",
        "price": 1600,
        "negotiable": False,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Mechanical Workshop",
        "photo": "drawing-board",
        "age_days": 12,
        "views": 96,
        "description": (
            "Solid wood A2 drawing board with a sliding T-square and six tilt "
            "positions — the exact board the first-year Graphics syllabus assumes "
            "you own.\n\n"
            "Used for two semesters. The board face is clean, the T-square edge is "
            "unmarked because I always taped my sheet. Hinges hold every angle "
            "firmly. Foldable, so it fits under a hostel bed."
        ),
    },
    # --------------------------------------------------------- Accessories
    {
        "slug": "laptop-backpack",
        "title": "Laptop Backpack — 15.6in Padded Sleeve, Water Resistant",
        "category": "Accessories",
        "price": 850,
        "negotiable": True,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "backpack",
        "age_days": 4,
        "views": 241,
        "description": (
            "Carries a 15.6in laptop in its own padded sleeve plus a full day of "
            "books. Water-resistant shell, padded shoulder straps and a hidden "
            "back pocket for a wallet.\n\n"
            "Bought at the start of the year and used for one month before I "
            "switched to a messenger bag. No tears, no broken zips, interior is "
            "clean. All buckles work."
        ),
    },
    {
        "slug": "rgb-mechanical-keyboard",
        "title": "Mechanical Keyboard — 87 Key, RGB, Blue Switches",
        "category": "Accessories",
        "price": 2750,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "keyboard",
        "age_days": 6,
        "views": 318,
        "description": (
            "Tenkeyless board with blue switches and per-key RGB. Great for coding "
            "if you like a tactile click — fair warning, your roommate will hear it.\n\n"
            "USB-C detachable cable included. All keys register cleanly, no "
            "chatter or double-presses. Keycaps show light shine on WASD, "
            "photographed. Fantastic for long lab sessions once you get used to it."
        ),
    },
    # ----------------------------------------------------------- Books (3)
    {
        "slug": "clrs-algorithms",
        "title": "Introduction to Algorithms (CLRS) — 4th Edition",
        "category": "Books",
        "price": 1450,
        "negotiable": False,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "book-clrs",
        "age_days": 5,
        "views": 356,
        "description": (
            "The 4th edition of CLRS — the reference for DSA and interviews. "
            "Hardcover, all 1300+ pages intact.\n\n"
            "Pencil notes in the graph algorithms chapter (Ch. 22-24), everything "
            "else unmarked. Spine is solid, no loose pages. Heavy book, so pickup "
            "only unless you cover shipping."
        ),
    },
    {
        "slug": "hc-verma-concepts",
        "title": "HC Verma Concepts of Physics — Volume 1 & 2",
        "category": "Books",
        "price": 520,
        "negotiable": True,
        "condition": "FAIR",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "book-verma",
        "age_days": 15,
        "views": 204,
        "description": (
            "Both volumes of the classic physics text — genuinely useful for "
            "first-year mechanics and the engineering entrance crowd.\n\n"
            "Honestly rated FAIR: covers are creased, Volume 1 has a coffee ring "
            "on the back. Every page is readable and no exercise pages are torn "
            "out. Solved examples are highlighted in pencil."
        ),
    },
    # ------------------------------------------------- Calculators (2 more)
    {
        "slug": "casio-fx-82ms-used",
        "title": "Casio FX-82MS Scientific Calculator — Spare Unit",
        "category": "Calculators",
        "price": 450,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "calculator-82ms",
        "age_days": 9,
        "views": 173,
        "description": (
            "The workhorse two-line scientific calculator. 240 functions, "
            "everything the first-year maths syllabus needs.\n\n"
            "Kept as a spare so it has barely any wear — display is crisp, all "
            "keys responsive, slide cover included. Battery replaced this month. "
            "Perfect cheap backup if yours just died before an exam."
        ),
    },
    # ---------------------------------------------------- Bicycles (2 more)
    {
        "slug": "btwin-rockrider-mtb",
        "title": "Btwin Rockrider 26T Mountain Bike — Serviced",
        "category": "Bicycles",
        "price": 7200,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Cycle Stand, Gate 2",
        "photo": "bicycle-orange",
        "age_days": 10,
        "views": 287,
        "description": (
            "Rockrider hardtail that has done two years of campus commuting and "
            "the occasional Sunday trail. Front suspension, 21 gears, rim brakes "
            "replaced this term.\n\n"
            "Fully serviced last week: new brake blocks, chain cleaned and oiled, "
            "gears re-indexed. Tyres have roughly 70% tread left. Light rust on a "
            "couple of bolt heads, structurally perfect."
        ),
    },
    # ------------------------------------------------- Sports Equipment
    {
        "slug": "yonex-badminton-racket",
        "title": "Yonex Astrox 88 Play Badminton Racket",
        "category": "Sports Equipment",
        "price": 2400,
        "negotiable": False,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Sports Ground Pavilion",
        "photo": "racket",
        "age_days": 2,
        "views": 165,
        "description": (
            "Astrox 88 Play, 4UG5, factory strung at 24lbs. Head-heavy balance, so "
            "it is forgiving for smashes if you are still learning.\n\n"
            "Played maybe eight games with it. No chips, no cracks, grip replaced "
            "with a fresh overgrip. Comes with the full-length cover. Selling "
            "because I moved to a lighter Nanoflare."
        ),
    },
    {
        "slug": "cricket-bat-kashmir-willow",
        "title": "Kashmir Willow Cricket Bat — Full Size, Oiled",
        "category": "Sports Equipment",
        "price": 950,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Sports Ground Pavilion",
        "photo": "cricket-bat",
        "age_days": 13,
        "views": 142,
        "description": (
            "Full-size Kashmir willow bat, already knocked in and oiled so it is "
            "match-ready rather than a project.\n\n"
            "Used for two inter-department tournaments. The edges have the usual "
            "seasoning marks and the toe has a protective facing. Handle grip is "
            "new. No cracks or splitting."
        ),
    },
    # ------------------------------------------------------- Lab Equipment
    {
        "slug": "vernier-calliper-set",
        "title": "Vernier Calliper & Micrometer Screw Gauge Set",
        "category": "Lab Equipment",
        "price": 780,
        "negotiable": False,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Science Block, Lab 3",
        "photo": "vernier",
        "age_days": 7,
        "views": 231,
        "description": (
            "Stainless steel vernier calliper (150mm, 0.02mm least count) and an "
            "outside micrometer (0-25mm, 0.01mm). Both in their own felt-lined "
            "cases.\n\n"
            "Required for the first-year physics lab record. Used for one set of "
            "experiments, so the jaws are unmarked and the thimbles turn smoothly. "
            "Zero error checked and nil on both."
        ),
    },
    # ------------------------------------------------------------ Furniture
    {
        "slug": "mesh-study-chair",
        "title": "Mesh Study Chair — Lumbar Support, Swivel Base",
        "category": "Furniture",
        "price": 2850,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "chair",
        "age_days": 8,
        "views": 264,
        "description": (
            "Breathable mesh back with lumbar support, height adjustment and a "
            "five-wheel swivel base. Made four-hour study blocks in a hostel room "
            "survivable.\n\n"
            "Two years old. Gas lift still holds height properly, all five wheels "
            "roll smoothly, no tears in the mesh. The armrest pads show light "
            "scuffing. Easy to carry down to the gate; no tools needed to split it."
        ),
    },
    # --------------------------------------------------------- Laptops
    {
        "slug": "lenovo-ideapad-slim",
        "title": "Lenovo IdeaPad Slim 3 — Ryzen 5, 8GB, 512GB",
        "category": "Laptops",
        "price": 26500,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block C, Room 108",
        "photo": "laptop-lenovo",
        "age_days": 14,
        "views": 402,
        "description": (
            "Ryzen 5 7520U, 8GB LPDDR5, 512GB SSD, 15.6in FHD. Light enough to "
            "carry to lectures all day and quick enough for VS Code, browsers and "
            "Zoom at once.\n\n"
            "Bought 18 months ago. Battery gives about 5 hours of mixed use. Small "
            "hairline scratch on the lid, screen is flawless. Original 65W charger "
            "included, Windows 11 freshly installed."
        ),
    },
    # ----------------------------------------------------- Mobile Phones
    {
        "slug": "oneplus-nord-phone",
        "title": "OnePlus Nord CE 3 Lite — 8GB/128GB, Pastel Lime",
        "category": "Mobile Phones",
        "price": 11800,
        "negotiable": True,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Hostel Block C, Room 108",
        "photo": "mobile-phones",
        "age_days": 5,
        "views": 445,
        "description": (
            "6.7in 120Hz display, 5000mAh battery and 67W fast charging — a full "
            "charge in about 45 minutes.\n\n"
            "Used as a secondary phone for about eight months, always in a case "
            "with a screen protector. No cracks, no dead pixels. Includes the 67W "
            "charger and a clear case. Factory reset before handover."
        ),
    },
    # -------------------------------------------------------- Electronics
    {
        "slug": "jbl-bluetooth-speaker",
        "title": "JBL Go 3 Portable Bluetooth Speaker",
        "category": "Electronics",
        "price": 1850,
        "negotiable": False,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "speaker",
        "age_days": 11,
        "views": 276,
        "description": (
            "Pocket-sized, water-resistant and genuinely loud for a hostel room. "
            "About 5 hours at moderate volume.\n\n"
            "Used through one year of hostel life, so the fabric mesh has a couple "
            "of light marks. Speaker driver is clean, no distortion, Bluetooth "
            "pairs instantly. USB-C cable included. Original box not available."
        ),
    },
    {
        "slug": "mi-power-bank-20000",
        "title": "Mi Power Bank 3i — 20000mAh, 18W Fast Charge",
        "category": "Electronics",
        "price": 950,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "powerbank",
        "age_days": 16,
        "views": 189,
        "description": (
            "20000mAh with dual output and 18W fast charging — about four full "
            "phone charges, which covers a long train journey home.\n\n"
            "Bought last year, cycles are low because I mostly charged at the "
            "hostel. Holds charge well; I tested it down to two full charges last "
            "week. Slight scuff on one corner, both USB-A ports work."
        ),
    },
    # -------------------------------------------------------- Hostel Items
    {
        "slug": "mini-fridge-hostel",
        "title": "Mini Refrigerator 45L — Single Door, Hostel Size",
        "category": "Hostel Items",
        "price": 5400,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "fridge",
        "age_days": 18,
        "views": 322,
        "description": (
            "45L single-door fridge with a small chiller compartment — keeps milk, "
            "fruit and leftovers cold without tripping the hostel supply.\n\n"
            "Runs quietly, cools properly and has never needed a gas refill. "
            "Interior cleaned and deodorised. Light dent on the side panel that is "
            "against the wall anyway. Needs a standard 16A socket."
        ),
    },
    {
        "slug": "led-study-lamp",
        "title": "LED Study Lamp — Dimmable, USB Charging Port",
        "category": "Hostel Items",
        "price": 640,
        "negotiable": False,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Hostel Block D, Room 214",
        "photo": "lamp",
        "age_days": 6,
        "views": 154,
        "description": (
            "Dimmable LED desk lamp with five brightness levels and a built-in USB "
            "port for charging your phone. Flicker-free, so it is comfortable for "
            "long reading sessions.\n\n"
            "Used for one semester. All modes work, base is unmarked, USB port "
            "charges at a normal rate. Foldable arm makes it easy to pack."
        ),
    },
    # -------------------------------------------------------- Stationery
    {
        "slug": "spiral-notebook-set",
        "title": "Spiral Notebook Set — 5 Books, 200 Pages Each",
        "category": "Stationery",
        "price": 320,
        "negotiable": False,
        "condition": "NEW",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "notebook",
        "age_days": 1,
        "views": 87,
        "description": (
            "Five A5 spiral notebooks, 200 ruled pages each, with a pen loop on "
            "the cover. Bought a bulk pack and only needed two.\n\n"
            "Brand new and unopened — still in the shrink wrap. Good paper weight "
            "so gel pens do not bleed through. Selling the set together at what I "
            "paid for the pack."
        ),
    },
    {
        "slug": "mini-drafter-set",
        "title": "Mini Drafter — Engineering Drawing Instrument",
        "category": "Drafters",
        "price": 690,
        "negotiable": False,
        "condition": "LIKE_NEW",
        "status": "ACTIVE",
        "location": "Mechanical Workshop",
        "photo": "mini-drafter",
        "age_days": 4,
        "views": 119,
        "description": (
            "Standard mini drafter with a locking protractor head and a clear "
            "scale. Saves you drawing every parallel line by hand.\n\n"
            "Used for one semester of Engineering Graphics and stored in its case "
            "since. The head locks at every angle, scales are unmarked and the "
            "clamp grips a board firmly. Comes with the original pouch."
        ),
    },
    {
        "slug": "gel-pen-highlighter-pack",
        "title": "Gel Pen & Highlighter Pack — 10 Pieces, No Bleed",
        "category": "Stationery",
        "price": 280,
        "negotiable": False,
        "condition": "NEW",
        "status": "ACTIVE",
        "location": "Central Library, Block C",
        "photo": "pens",
        "age_days": 2,
        "views": 73,
        "description": (
            "Ten-piece set: quick-dry black gel pens plus assorted-colour "
            "highlighters that do not bleed through thin notebook paper.\n\n"
            "Brand new, sealed pack. Bought two by mistake while stocking up for "
            "the semester. Great for colour-coding lab records and lecture notes."
        ),
    },
    # ------------------------------------------------------------- Other
    {
        "slug": "lab-coat-and-apron",
        "title": "Lab Coat + Safety Apron Set — Size M",
        "category": "Other",
        "price": 380,
        "negotiable": True,
        "condition": "GOOD",
        "status": "ACTIVE",
        "location": "Science Block, Lab 3",
        "photo": "labcoat",
        "age_days": 20,
        "views": 118,
        "description": (
            "White cotton lab coat in size M with two deep pockets, plus a "
            "chemical-resistant apron for the heavier workshops.\n\n"
            "Washed and ironed, ready to wear. There is one faint stain on the "
            "left cuff from a titration practical, photographed. All buttons "
            "intact. Compulsory kit for first-year chemistry and workshop labs."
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
    {
        "listing": "sony-wh-1000xm4-headphones",
        "buyer": "buyer3",
        "muted": False,
        "messages": [
            {
                "from": "buyer3",
                "text": "Do the headphones come with the carry case and the aux cable?",
                "minutes_ago": 70,
            },
            {
                "from": "seller",
                "text": (
                    "Both, plus the flight adapter. The earpads are the original "
                    "ones and still firm."
                ),
                "minutes_ago": 61,
            },
            {
                "from": "buyer3",
                "text": "Perfect. Could you hold them until Saturday morning?",
                "minutes_ago": 8,
            },
        ],
    },
    {
        "listing": "gate-cse-textbook-set",
        "buyer": "buyer4",
        "muted": False,
        "messages": [
            {
                "from": "buyer4",
                "text": (
                    "I only need the algorithms and the compilers volume — would you "
                    "split the set, or is it all-or-nothing?"
                ),
                "minutes_ago": 1500,
            },
            {
                "from": "seller",
                "text": "Splitting is fine. ₹700 for those two, the rest I will keep for the juniors.",
                "minutes_ago": 1465,
            },
            {
                "from": "buyer4",
                "text": "Works for me. I will confirm once my stipend lands.",
                "minutes_ago": 1440,
            },
        ],
    },
    {
        "listing": "chemistry-lab-glassware-kit",
        "buyer": "buyer5",
        "muted": True,
        "messages": [
            {
                "from": "buyer5",
                "text": "Is the burette graduated to 0.1 ml? Our lab manual is strict about it.",
                "minutes_ago": 4300,
            },
            {
                "from": "seller",
                "text": "It is — class A, 50 ml, and I still have the calibration slip.",
                "minutes_ago": 4270,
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
    {
        "type": "new_message",
        "conversation": 3,
        "message": "Ananya Iyer: Perfect. Could you hold them until Saturday morning?",
        "is_read": False,
        "minutes_ago": 8,
    },
    {
        "type": "new_message",
        "conversation": 4,
        "message": "Rohit Verma: Works for me. I will confirm once my stipend lands.",
        "is_read": True,
        "minutes_ago": 1440,
    },
]

# Saved items for the buyer, so Favorites and the saved counters are populated.
DEMO_FAVORITES: list[tuple[str, str]] = [
    ("buyer", "dell-inspiron-15-3520"),
    ("buyer3", "sony-wh-1000xm4-headphones"),
    ("buyer5", "chemistry-lab-glassware-kit"),
    ("buyer", "gate-cse-textbook-set"),
    ("buyer2", "hero-sprint-riot-26t"),
    ("buyer2", "chemistry-lab-glassware-kit"),
]
