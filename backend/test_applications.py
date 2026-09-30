import unittest
from fastapi.testclient import TestClient
from app.main import app

class TestApplications(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        # Assuming there is a student with id 1 for testing. We need a token or we can override the dependency.
        from app.routes.auth import get_current_student
        from app.models import Student
        
        def override_get_current_student():
            return Student(id=1, name="Test Student", email="test@example.com")
            
        app.dependency_overrides[get_current_student] = override_get_current_student

    def test_get_applications(self):
        response = self.client.get("/api/applications/")
        print("GET applications response:", response.status_code)
        self.assertEqual(response.status_code, 200)

if __name__ == "__main__":
    unittest.main()
