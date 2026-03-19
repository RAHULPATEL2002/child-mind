import os
import sys
from datetime import date
from uuid import uuid4

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "childmind.settings")

import django

django.setup()

from django.conf import settings
from django.utils import timezone
from rest_framework.test import APIClient

from core.models import Child, ProfessionalProfile, User


def ensure_test_host() -> None:
    if "testserver" not in settings.ALLOWED_HOSTS:
        settings.ALLOWED_HOSTS.append("testserver")


def list_rows(data):
    if isinstance(data, dict):
        return data.get("results", [])
    return data


def run_smoke() -> tuple[list[str], list[str]]:
    ensure_test_host()
    suffix = uuid4().hex[:8]
    failures: list[str] = []
    created_emails: list[str] = []
    client = APIClient()

    def expect(status_code: int, expected: int, label: str) -> None:
        if status_code != expected:
            failures.append(f"{label}: expected {expected}, got {status_code}")

    try:
        parent = User.objects.create_user(
            email=f"parent.{suffix}@smoke.local",
            password="Pass1234!",
            first_name="Parent",
            last_name="User",
            role=User.Role.PARENT,
            is_verified=True,
        )
        created_emails.append(parent.email)

        child_user = User.objects.create_user(
            email=f"child.{suffix}@smoke.local",
            password="Pass1234!",
            first_name="Child",
            last_name="User",
            role=User.Role.CHILD,
            is_verified=True,
        )
        created_emails.append(child_user.email)

        child_no_consent_user = User.objects.create_user(
            email=f"childnoconsent.{suffix}@smoke.local",
            password="Pass1234!",
            first_name="ChildNo",
            last_name="Consent",
            role=User.Role.CHILD,
            is_verified=True,
        )
        created_emails.append(child_no_consent_user.email)

        professional = User.objects.create_user(
            email=f"pro.{suffix}@smoke.local",
            password="Pass1234!",
            first_name="Pro",
            last_name="User",
            role=User.Role.PROFESSIONAL,
            is_verified=True,
        )
        created_emails.append(professional.email)

        professional2 = User.objects.create_user(
            email=f"pro2.{suffix}@smoke.local",
            password="Pass1234!",
            first_name="ProTwo",
            last_name="User",
            role=User.Role.PROFESSIONAL,
            is_verified=True,
        )
        created_emails.append(professional2.email)

        admin = User.objects.create_user(
            email=f"admin.{suffix}@smoke.local",
            password="Pass1234!",
            first_name="Admin",
            last_name="User",
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=True,
            is_verified=True,
        )
        created_emails.append(admin.email)

        child_profile = Child.objects.create(
            user=child_user,
            parent=parent,
            date_of_birth=date(2016, 1, 1),
            parental_consent=True,
            consent_date=timezone.now(),
            consent_signed_by=parent,
        )
        Child.objects.create(
            user=child_no_consent_user,
            parent=parent,
            date_of_birth=date(2016, 6, 1),
            parental_consent=False,
        )

        ProfessionalProfile.objects.create(
            user=professional,
            credential_type=ProfessionalProfile.CredentialType.THERAPIST,
            license_state="CA",
            specialization="Child Support",
            bio="Supports families and children with evidence-based guidance.",
            qualification="MSW",
            license_number=f"LIC-{suffix}",
            organization="ChildMind Clinic",
            years_of_experience=7,
            verification_status=ProfessionalProfile.VerificationStatus.APPROVED,
        )

        client.force_authenticate(user=professional)
        response = client.post(
            "/api/articles/",
            {
                "title": f"Helping children talk about feelings {suffix}",
                "summary": "A practical article for caregivers on supportive conversation habits.",
                "content": "This guidance focuses on supportive daily conversations, active listening, and calm responses that help children feel heard over time.",
                "status": "published",
                "tags": ["support", "parenting"],
            },
            format="json",
        )
        expect(response.status_code, 201, "professional publish article")
        pro_article_id = response.data.get("id") if hasattr(response, "data") else None
        if hasattr(response, "data") and response.data.get("status") != "published":
            failures.append(
                f"professional article status expected published, got {response.data.get('status')}"
            )

        client.force_authenticate(user=parent)
        response = client.post(
            "/api/articles/",
            {
                "title": f"Parent reflection on routines {suffix}",
                "summary": "A parent perspective about routines and gentle family communication.",
                "content": "Daily routines can reduce stress for many children, and short check-ins can create predictable support moments at home each day.",
                "status": "published",
                "tags": ["routine"],
            },
            format="json",
        )
        expect(response.status_code, 201, "parent create article")
        if hasattr(response, "data") and response.data.get("status") != "pending_review":
            failures.append(
                f"parent article status expected pending_review, got {response.data.get('status')}"
            )

        client.force_authenticate(user=child_user)
        response = client.post(
            "/api/articles/",
            {
                "title": f"Child post should fail {suffix}",
                "summary": "This should not be allowed for child role users in the article workflow.",
                "content": "Children should not create articles in this platform and this request should be denied by permissions.",
            },
            format="json",
        )
        expect(response.status_code, 403, "child create article forbidden")

        response = client.get("/api/articles/")
        expect(response.status_code, 200, "child list articles")
        for row in list_rows(response.data):
            if row.get("status") != "published":
                failures.append("child article list included non-published article")
                break

        client.force_authenticate(user=parent)
        response = client.post(
            f"/api/articles/{pro_article_id}/comments/",
            {"content": "Thanks for sharing this. It is helpful and practical."},
            format="json",
        )
        expect(response.status_code, 201, "parent create article comment")
        if hasattr(response, "data") and response.data.get("approval_status") != "pending":
            failures.append(
                f"parent comment approval expected pending, got {response.data.get('approval_status')}"
            )

        client.force_authenticate(user=professional)
        response = client.post(
            f"/api/articles/{pro_article_id}/comments/",
            {"content": "Professional guidance: keep conversations brief and regular."},
            format="json",
        )
        expect(response.status_code, 201, "professional create article comment")
        if hasattr(response, "data") and response.data.get("approval_status") != "approved":
            failures.append(
                f"professional comment approval expected approved, got {response.data.get('approval_status')}"
            )

        client.force_authenticate(user=child_user)
        response = client.post(
            f"/api/articles/{pro_article_id}/comments/",
            {"content": "I should not be able to post here"},
            format="json",
        )
        expect(response.status_code, 403, "child create article comment forbidden")

        client.force_authenticate(user=parent)
        response = client.post(
            "/api/bookmarks/toggle/",
            {"article_id": pro_article_id},
            format="json",
        )
        if response.status_code not in (200, 201):
            failures.append(
                f"parent bookmark toggle on failed: got {response.status_code}"
            )
        if hasattr(response, "data") and response.data.get("bookmarked") is not True:
            failures.append("parent bookmark toggle on did not return bookmarked=true")

        response = client.get("/api/bookmarks/")
        expect(response.status_code, 200, "parent bookmarks list")
        if len(list_rows(response.data)) < 1:
            failures.append("parent bookmarks list is empty after bookmark create")

        response = client.post(
            "/api/bookmarks/toggle/",
            {"article_id": pro_article_id},
            format="json",
        )
        expect(response.status_code, 200, "parent bookmark toggle off")

        client.force_authenticate(user=child_user)
        response = client.post(
            "/api/bookmarks/toggle/",
            {"article_id": pro_article_id},
            format="json",
        )
        expect(response.status_code, 403, "child bookmark forbidden")

        client.force_authenticate(user=parent)
        response = client.post(
            "/api/forum/posts/",
            {
                "title": f"Parenting routine tips {suffix}",
                "body": "What routines help children settle after school and transition calmly into evening activities?",
                "category": "parenting",
            },
            format="json",
        )
        expect(response.status_code, 201, "parent forum post create")

        client.force_authenticate(user=child_user)
        response = client.post(
            "/api/forum/posts/",
            {
                "title": f"Child forum post {suffix}",
                "body": "This should be blocked for child role users.",
                "category": "emotions",
            },
            format="json",
        )
        expect(response.status_code, 403, "child forum post forbidden")

        client.force_authenticate(user=professional)
        response = client.post(
            "/api/forum/posts/",
            {
                "title": f"Professional support thread {suffix}",
                "body": "Professional guidance can support parents in creating predictable routines.",
                "category": "professional_advice",
                "is_guidance": True,
            },
            format="json",
        )
        expect(response.status_code, 201, "professional forum post create")
        pro_post_id = response.data.get("id") if hasattr(response, "data") else None
        if hasattr(response, "data") and response.data.get("is_guidance") is not True:
            failures.append("professional forum post expected is_guidance=true")

        client.force_authenticate(user=parent)
        response = client.post(
            "/api/forum/comments/",
            {
                "post": pro_post_id,
                "body": "Thank you, this guidance is useful for planning evenings.",
            },
            format="json",
        )
        expect(response.status_code, 201, "parent forum reply create")
        parent_reply_id = response.data.get("id") if hasattr(response, "data") else None

        client.force_authenticate(user=professional)
        response = client.post(
            "/api/forum/comments/",
            {
                "post": pro_post_id,
                "parent": parent_reply_id,
                "body": "Glad this helps. Keep the routine simple and repeatable.",
            },
            format="json",
        )
        expect(response.status_code, 201, "professional forum nested reply create")
        nested_reply_id = response.data.get("id") if hasattr(response, "data") else None

        client.force_authenticate(user=parent)
        response = client.post(
            "/api/forum/comments/",
            {
                "post": pro_post_id,
                "parent": nested_reply_id,
                "body": "This should fail because second-level nesting is not allowed.",
            },
            format="json",
        )
        expect(response.status_code, 400, "forum second-level reply blocked")

        client.force_authenticate(user=professional2)
        response = client.post(
            "/api/verification/",
            {
                "credential_type": "therapist",
                "license_state": "CA",
                "qualification": "PhD in Child Psychology",
                "license_number": f"P2-{suffix}",
                "organization": "Community Wellness Center",
                "years_of_experience": 5,
                "specialization": "Child anxiety support",
                "bio": "Experienced professional providing supportive, child-centered guidance.",
            },
            format="json",
        )
        expect(response.status_code, 201, "professional2 verification submit")
        profile2_id = response.data.get("id") if hasattr(response, "data") else None

        response = client.post(f"/api/verification/{profile2_id}/approve/", {}, format="json")
        expect(response.status_code, 403, "professional2 self-approve forbidden")

        client.force_authenticate(user=admin)
        response = client.post(f"/api/verification/{profile2_id}/approve/", {}, format="json")
        expect(response.status_code, 200, "admin approve professional2")
        if hasattr(response, "data") and response.data.get("verification_status") not in (
            "approved",
            "verified",
        ):
            failures.append(
                f"admin approve returned status {response.data.get('verification_status')}"
            )

        client.force_authenticate(user=professional2)
        response = client.post(
            "/api/articles/",
            {
                "title": f"Professional2 approved publish {suffix}",
                "summary": "Approved professionals should be able to publish educational guidance directly.",
                "content": "This article provides supportive communication patterns and practical routine ideas for caregivers and children.",
                "status": "published",
                "tags": ["guidance"],
            },
            format="json",
        )
        expect(response.status_code, 201, "professional2 publish article after approval")
        if hasattr(response, "data") and response.data.get("status") != "published":
            failures.append(
                f"professional2 article expected published, got {response.data.get('status')}"
            )

        client.force_authenticate(user=parent)
        new_name = f"ParentUpdated{suffix[:4]}"
        response = client.put(
            "/api/profile/update/",
            {
                "first_name": new_name,
                "last_name": "Guardian",
                "bio": "Parent profile updated through API smoke test.",
            },
            format="json",
        )
        expect(response.status_code, 200, "profile update endpoint")
        parent.refresh_from_db()
        if parent.first_name != new_name:
            failures.append("profile update did not persist first_name")

        client.force_authenticate(user=child_no_consent_user)
        response = client.post(
            "/api/emotion-entries/",
            {"emotion": "sad", "intensity": 5, "time_of_day": "morning"},
            format="json",
        )
        expect(response.status_code, 403, "coppa no-consent block")

        client.force_authenticate(user=child_user)
        response = client.post(
            "/api/emotion-entries/",
            {
                "child": str(child_profile.id),
                "emotion": "happy",
                "intensity": 5,
                "time_of_day": "morning",
            },
            format="json",
        )
        expect(response.status_code, 201, "child mood create with consent")

    finally:
        for email in created_emails:
            User.objects.filter(email=email).delete()

    return failures, created_emails


def main() -> int:
    failures, _ = run_smoke()
    if failures:
        print("SMOKE_RESULT=FAIL")
        for failure in failures:
            print(f"FAIL: {failure}")
        return 1
    print("SMOKE_RESULT=PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
