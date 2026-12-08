"""
SMS delivery abstraction for OTP codes.

- DevelopmentOTPProvider: local development only. It prints the code to the
  server console (nothing is sent) and refuses to run when APP_ENV=production.
- TwilioOTPProvider: real SMS through Twilio's REST API, configured purely from
  environment variables. New gateways (MSG91, ...) implement OTPProvider and are
  registered in `_PROVIDERS`.

Delivery is never faked: if a provider is unavailable or misconfigured the send
raises OTPDeliveryError and the API reports that SMS could not be sent.
"""

import base64
import json
import urllib.error
import urllib.parse
import urllib.request
from abc import ABC, abstractmethod

from src.core.config import settings
from src.core.logging import get_logger
from src.utils.validation import mask_phone

logger = get_logger("otp.provider")


class OTPDeliveryError(Exception):
    """The OTP could not be delivered (misconfiguration or gateway failure)."""


class OTPProvider(ABC):
    @abstractmethod
    def send(self, phone: str, code: str) -> None:
        raise NotImplementedError


class DevelopmentOTPProvider(OTPProvider):
    """Development-only. The code is written to the API server's console so a
    developer can complete the flow locally; it is never returned to the browser."""

    def send(self, phone: str, code: str) -> None:
        if settings.is_production:
            raise OTPDeliveryError(
                "OTP_PROVIDER=development is not allowed when APP_ENV=production."
            )
        logger.warning("[DEV ONLY - no SMS sent] OTP for %s is %s", mask_phone(phone), code)


class TwilioOTPProvider(OTPProvider):
    def _validate_config(self) -> None:
        missing = [
            name
            for name, value in (
                ("TWILIO_ACCOUNT_SID", settings.TWILIO_ACCOUNT_SID),
                ("TWILIO_AUTH_TOKEN", settings.TWILIO_AUTH_TOKEN),
            )
            if not value
        ]
        if not (settings.TWILIO_FROM_NUMBER or settings.TWILIO_MESSAGING_SERVICE_SID):
            missing.append("TWILIO_FROM_NUMBER or TWILIO_MESSAGING_SERVICE_SID")
        if missing:
            raise OTPDeliveryError("SMS provider is not configured: missing " + ", ".join(missing))

    def send(self, phone: str, code: str) -> None:
        self._validate_config()
        minutes = max(1, settings.OTP_EXPIRY_SECONDS // 60)
        body = (
            f"{code} is your CampusCircle verification code. "
            f"It expires in {minutes} minutes. Do not share it with anyone."
        )
        fields = {"To": phone, "Body": body}
        if settings.TWILIO_MESSAGING_SERVICE_SID:
            fields["MessagingServiceSid"] = settings.TWILIO_MESSAGING_SERVICE_SID
        else:
            fields["From"] = settings.TWILIO_FROM_NUMBER

        url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
        credentials = f"{settings.TWILIO_ACCOUNT_SID}:{settings.TWILIO_AUTH_TOKEN}".encode()
        request = urllib.request.Request(
            url,
            data=urllib.parse.urlencode(fields).encode(),
            method="POST",
            headers={
                "Authorization": "Basic " + base64.b64encode(credentials).decode(),
                "Content-Type": "application/x-www-form-urlencoded",
            },
        )
        try:
            with urllib.request.urlopen(
                request, timeout=10
            ) as response:  # noqa: S310 (fixed https URL)
                json.loads(response.read() or b"{}")
        except urllib.error.HTTPError as exc:
            # Log only the status — the response/request may echo the message body.
            logger.error("Twilio rejected an OTP message (HTTP %s).", exc.code)
            raise OTPDeliveryError("The SMS gateway rejected the message.") from exc
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            logger.error("Could not reach the SMS gateway: %s", type(exc).__name__)
            raise OTPDeliveryError("The SMS gateway is unreachable.") from exc


_PROVIDERS: dict[str, type[OTPProvider]] = {
    "development": DevelopmentOTPProvider,
    "twilio": TwilioOTPProvider,
}


def get_otp_provider() -> OTPProvider:
    provider_cls = _PROVIDERS.get(settings.OTP_PROVIDER.lower())
    if provider_cls is None:
        raise OTPDeliveryError(f"Unknown OTP_PROVIDER '{settings.OTP_PROVIDER}'.")
    return provider_cls()
