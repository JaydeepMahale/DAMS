from pydantic import BaseModel, ConfigDict


class DoctorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    specialty: str
    qualification: str | None
    license_number: str | None
    bio: str | None
    consultation_fee: float
    hospital: str | None
    avatar_url: str | None
    full_name: str | None = None
    email: str | None = None
