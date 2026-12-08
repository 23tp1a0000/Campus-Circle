"""
Import every model here so Alembic's autogenerate can discover the full
metadata via `from src.models import Base` / `Base.metadata`.
"""

from src.core.database import Base
from src.models.audit_log import AuditLog
from src.models.category import Category
from src.models.college import College
from src.models.comment import Comment
from src.models.conversation import Conversation
from src.models.conversation_participant import ConversationParticipant
from src.models.department import Department
from src.models.favorite import Favorite
from src.models.listing import Listing
from src.models.listing_media import ListingMedia
from src.models.login_attempt import LoginAttempt
from src.models.login_session import LoginSession
from src.models.message import Message
from src.models.message_user_deletion import MessageUserDeletion
from src.models.notification import Notification
from src.models.notification_preference import NotificationPreference
from src.models.offer import Offer
from src.models.otp_verification import OTPVerification
from src.models.registration_session import RegistrationSession
from src.models.report import Report
from src.models.review import Review
from src.models.user import User
from src.models.user_activity import UserActivity
from src.models.user_block import UserBlock
from src.models.user_follow import UserFollow

__all__ = [
    "Base",
    "User",
    "College",
    "Department",
    "Category",
    "Listing",
    "ListingMedia",
    "Favorite",
    "Comment",
    "UserFollow",
    "Conversation",
    "ConversationParticipant",
    "Message",
    "MessageUserDeletion",
    "Offer",
    "Notification",
    "NotificationPreference",
    "Report",
    "UserBlock",
    "AuditLog",
    "LoginSession",
    "UserActivity",
    "Review",
    "OTPVerification",
    "RegistrationSession",
    "LoginAttempt",
]
