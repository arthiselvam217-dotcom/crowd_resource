import re
from typing import Optional
from pydantic import BaseModel, Field, StrictInt, field_validator, model_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_URGENCIES = {"low", "medium", "high", "critical"}
VALID_RESOURCE_STATUSES = {"available", "out_of_stock", "maintenance"}


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: Optional[str] = "user"

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Name cannot be empty or whitespace.")
        if len(cleaned) > 120:
            raise ValueError("Name must be at most 120 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Please provide a valid email address.")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters long.")
        return v


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not cleaned:
            raise ValueError("Email and password are required.")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not v:
            raise ValueError("Email and password are required.")
        return v


class ResourceCreateRequest(BaseModel):
    name: str
    category: Optional[str] = "General"
    description: Optional[str] = ""
    total_quantity: StrictInt
    available_quantity: Optional[StrictInt] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Resource name cannot be empty.")
        return cleaned

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> str:
        if v is None:
            return "General"
        cleaned = v.strip()
        return cleaned if cleaned else "General"

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: Optional[str]) -> str:
        return v.strip() if v else ""

    @field_validator("total_quantity")
    @classmethod
    def validate_total(cls, v: int) -> int:
        if v < 0:
            raise ValueError("Total quantity must be 0 or greater.")
        return v

    @model_validator(mode="after")
    def validate_quantities(self):
        if self.available_quantity is None:
            self.available_quantity = self.total_quantity
        if self.available_quantity < 0 or self.available_quantity > self.total_quantity:
            raise ValueError("Available quantity cannot be negative or exceed total quantity.")
        return self


class ResourceUpdateRequest(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    total_quantity: Optional[StrictInt] = None
    available_quantity: Optional[StrictInt] = None
    status: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Resource name cannot be empty.")
        return cleaned

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned if cleaned else "General"

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return v.strip()

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip().lower()
        if cleaned not in VALID_RESOURCE_STATUSES:
            raise ValueError(f"Status must be one of: {', '.join(sorted(VALID_RESOURCE_STATUSES))}.")
        return cleaned


class ResourceDemandCreate(BaseModel):
    resource_id: StrictInt
    requested_quantity: StrictInt
    urgency: str
    reason: str
    description: Optional[str] = ""

    @field_validator("resource_id")
    @classmethod
    def validate_resource_id(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("Selected resource ID is invalid.")
        return v

    @field_validator("requested_quantity")
    @classmethod
    def validate_qty(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("Requested quantity must be a positive integer greater than 0.")
        return v

    @field_validator("urgency")
    @classmethod
    def validate_urgency(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if cleaned not in VALID_URGENCIES:
            raise ValueError("Urgency must be one of: low, medium, high, critical.")
        return cleaned

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Reason for requesting cannot be empty.")
        return cleaned

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: Optional[str]) -> str:
        return v.strip() if v else ""


class AllocationCreateRequest(BaseModel):
    notes: Optional[str] = Field(default="")

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, v: Optional[str]) -> str:
        return v.strip() if v else ""
