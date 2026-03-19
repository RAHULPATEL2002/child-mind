from datetime import date

from django.utils import timezone
from rest_framework.test import APITestCase, APIClient

from core.models import Child, ProfessionalProfile, User


class ForumArticlePermissionsTests(APITestCase):
    def setUp(self):
        self.client = APIClient()

        self.parent = User.objects.create_user(
            email="parent_perm@example.com",
            password="pass",
            first_name="Parent",
            last_name="User",
            role=User.Role.PARENT,
        )
        self.child_user = User.objects.create_user(
            email="child_perm@example.com",
            password="pass",
            first_name="Child",
            last_name="User",
            role=User.Role.CHILD,
        )
        Child.objects.create(
            user=self.child_user,
            parent=self.parent,
            date_of_birth=date(2016, 1, 1),
            parental_consent=True,
            consent_date=timezone.now(),
            consent_signed_by=self.parent,
        )

        self.professional = User.objects.create_user(
            email="professional_perm@example.com",
            password="pass",
            first_name="Professional",
            last_name="User",
            role=User.Role.PROFESSIONAL,
        )
        ProfessionalProfile.objects.create(
            user=self.professional,
            credential_type=ProfessionalProfile.CredentialType.THERAPIST,
            license_state="CA",
            specialization="Child Support",
            bio="Supportive professional guidance for families.",
            qualification="MSW",
            license_number="LIC-PERM-1",
            organization="ChildMind Care",
            years_of_experience=7,
            verification_status=ProfessionalProfile.VerificationStatus.APPROVED,
        )

        self.unverified_professional = User.objects.create_user(
            email="professional_unverified@example.com",
            password="pass",
            first_name="Unverified",
            last_name="Professional",
            role=User.Role.PROFESSIONAL,
        )

    def _create_published_article(self):
        self.client.force_authenticate(user=self.professional)
        response = self.client.post(
            "/api/articles/",
            {
                "title": "Helping children share feelings safely",
                "summary": "Practical support ideas for calm caregiver-child conversations.",
                "content": "This article focuses on listening, predictable routines, and short supportive check-ins that help children feel safe and understood over time.",
                "status": "published",
                "tags": ["support", "parenting"],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data.get("status"), "published")
        return str(response.data["id"])

    def _create_forum_post(self):
        self.client.force_authenticate(user=self.professional)
        response = self.client.post(
            "/api/forum/posts/",
            {
                "title": "Professional guidance thread",
                "body": "Professional guidance can support parents in creating predictable routines.",
                "category": "professional_advice",
                "is_guidance": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data.get("is_guidance"))
        return str(response.data["id"])

    def test_parent_can_create_forum_post_with_body_alias(self):
        self.client.force_authenticate(user=self.parent)
        body_text = "What routines help children transition calmly after school?"
        response = self.client.post(
            "/api/forum/posts/",
            {
                "title": "Parenting routines",
                "body": body_text,
                "category": "parenting",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data.get("content"), body_text)
        self.assertEqual(response.data.get("author_role"), User.Role.PARENT)

    def test_child_cannot_create_forum_post(self):
        self.client.force_authenticate(user=self.child_user)
        response = self.client.post(
            "/api/forum/posts/",
            {
                "title": "Child post attempt",
                "body": "This should be blocked for child role users.",
                "category": "emotions",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_forum_reply_depth_is_limited_to_one_level(self):
        post_id = self._create_forum_post()

        self.client.force_authenticate(user=self.parent)
        parent_reply = self.client.post(
            "/api/forum/comments/",
            {
                "post": post_id,
                "body": "Thanks, this is helpful for planning evening routines.",
            },
            format="json",
        )
        self.assertEqual(parent_reply.status_code, 201)
        parent_reply_id = str(parent_reply.data["id"])

        self.client.force_authenticate(user=self.professional)
        nested_reply = self.client.post(
            "/api/forum/comments/",
            {
                "post": post_id,
                "parent": parent_reply_id,
                "body": "Glad this helps. Keep routines short and repeatable.",
            },
            format="json",
        )
        self.assertEqual(nested_reply.status_code, 201)
        nested_reply_id = str(nested_reply.data["id"])

        self.client.force_authenticate(user=self.parent)
        second_level = self.client.post(
            "/api/forum/comments/",
            {
                "post": post_id,
                "parent": nested_reply_id,
                "body": "Second-level nesting should be blocked.",
            },
            format="json",
        )
        self.assertEqual(second_level.status_code, 400)
        self.assertIn("parent", second_level.data)

    def test_article_comment_permissions_and_moderation(self):
        article_id = self._create_published_article()

        self.client.force_authenticate(user=self.parent)
        parent_comment = self.client.post(
            f"/api/articles/{article_id}/comments/",
            {"content": "Thank you for this practical article."},
            format="json",
        )
        self.assertEqual(parent_comment.status_code, 201)
        self.assertEqual(parent_comment.data.get("approval_status"), "pending")

        self.client.force_authenticate(user=self.professional)
        pro_comment = self.client.post(
            f"/api/articles/{article_id}/comments/",
            {"content": "Professional guidance: keep check-ins short and regular."},
            format="json",
        )
        self.assertEqual(pro_comment.status_code, 201)
        self.assertEqual(pro_comment.data.get("approval_status"), "approved")

        self.client.force_authenticate(user=self.child_user)
        child_comment = self.client.post(
            f"/api/articles/{article_id}/comments/",
            {"content": "I should not be able to comment here."},
            format="json",
        )
        self.assertEqual(child_comment.status_code, 403)

    def test_bookmark_toggle_parent_only(self):
        article_id = self._create_published_article()

        self.client.force_authenticate(user=self.parent)
        response = self.client.post(
            "/api/bookmarks/toggle/",
            {"article_id": article_id},
            format="json",
        )
        self.assertIn(response.status_code, (200, 201))
        self.assertTrue(response.data.get("bookmarked"))

        self.client.force_authenticate(user=self.child_user)
        child_response = self.client.post(
            "/api/bookmarks/toggle/",
            {"article_id": article_id},
            format="json",
        )
        self.assertEqual(child_response.status_code, 403)

    def test_unverified_professional_cannot_publish_directly(self):
        self.client.force_authenticate(user=self.unverified_professional)
        response = self.client.post(
            "/api/articles/",
            {
                "title": "Unverified professional article",
                "summary": "Attempt to publish without verification should become draft.",
                "content": "This article includes educational guidance text that is long enough for validation and should be stored as draft.",
                "status": "published",
                "tags": ["guidance"],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data.get("status"), "pending_review")

    def test_unverified_professional_cannot_mark_forum_post_as_guidance(self):
        self.client.force_authenticate(user=self.unverified_professional)
        response = self.client.post(
            "/api/forum/posts/",
            {
                "title": "Unverified professional discussion",
                "body": "Sharing supportive ideas while waiting for verification approval.",
                "category": "professional_advice",
                "is_guidance": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data.get("is_guidance"))

    def test_unverified_professional_cannot_mark_forum_reply_as_guidance(self):
        self.client.force_authenticate(user=self.parent)
        post_response = self.client.post(
            "/api/forum/posts/",
            {
                "title": "Parent discussion",
                "body": "Looking for practical routines that help evenings feel calmer.",
                "category": "parenting",
            },
            format="json",
        )
        self.assertEqual(post_response.status_code, 201)
        post_id = str(post_response.data["id"])

        self.client.force_authenticate(user=self.unverified_professional)
        reply_response = self.client.post(
            "/api/forum/comments/",
            {
                "post": post_id,
                "body": "Thanks for raising this. Keep routines predictable and supportive.",
                "is_guidance": True,
            },
            format="json",
        )
        self.assertEqual(reply_response.status_code, 201)
        self.assertFalse(reply_response.data.get("is_guidance"))
