"""Model-level constraint tests: unique, check, and self-reference guards."""
import pytest
from sqlalchemy.exc import IntegrityError

from src.models.category import Category
from src.models.college import College
from src.models.user import User
from src.models.user_follow import UserFollow


def test_duplicate_email_rejected(db):
    db.add(User(full_name="A", username="user_a", email="dup@example.com", phone="1111111111"))
    db.commit()
    db.add(User(full_name="B", username="user_b", email="dup@example.com", phone="2222222222"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_self_follow_rejected(db):
    user = User(full_name="A", username="user_c", phone="3333333333")
    db.add(user)
    db.commit()
    db.add(UserFollow(follower_id=user.id, following_id=user.id))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_category_unique_name(db):
    db.add(Category(name="UniqueCat"))
    db.commit()
    db.add(Category(name="UniqueCat"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
