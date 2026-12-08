import pytest
from sqlalchemy.exc import IntegrityError

from src.models.category import Category
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingCondition
from src.models.user import User


def test_duplicate_favorite_rejected(db):
    seller = User(full_name="Seller", username="seller1", phone="4444444444")
    buyer = User(full_name="Buyer", username="buyer1", phone="5555555555")
    category = Category(name="TestCat")
    db.add_all([seller, buyer, category])
    db.commit()

    listing = Listing(
        seller_id=seller.id,
        category_id=category.id,
        title="Calculator",
        price=500,
        condition=ListingCondition.GOOD,
    )
    db.add(listing)
    db.commit()

    db.add(Favorite(user_id=buyer.id, listing_id=listing.id))
    db.commit()
    db.add(Favorite(user_id=buyer.id, listing_id=listing.id))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
